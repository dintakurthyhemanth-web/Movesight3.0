import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  Camera,
  FileText,
  History,
  Home,
  Info,
  Languages,
  LayoutDashboard,
  Menu,
  Mic,
  Pause,
  Play,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { TransitBackdrop } from './components/TransitBackdrop';
import { AboutView } from './components/AboutView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { ImageUploadView } from './components/ImageUploadView';
import { LanguageCentreView } from './components/LanguageCentreView';
import { NoticeReaderView } from './components/NoticeReaderView';
import { ResultsView } from './components/ResultsView';
import { SarvamVoiceDock } from './components/SarvamVoiceDock';
import { ScanCameraView } from './components/ScanCameraView';
import { SettingsView } from './components/SettingsView';
import { VoiceAssistantView } from './components/VoiceAssistantView';
import { SAMPLE_NOTICE_ASSET, type SampleTransitAsset } from './data/sampleAssets';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from './lib/firebase';
import { speechController } from './lib/speech';
import {
  clampSpeechRate,
  formatProviderSummary,
  getLanguageOption,
  isSupportedLanguageCode,
  isSupportedSpeaker,
  nextLanguage,
  sanitizeStringList,
  truncateForFirestore,
} from './utils/movesightLogic';
import { applyDocumentLanguageAndFont } from './utils/fontLoader';
import type {
  AppSection,
  BackendCapabilities,
  BulbulSpeaker,
  FeedbackCategory,
  LanguageCode,
  NoticeAnalysisResponse,
  SavedScanRecord,
  ScanAnalysisResponse,
  ScanSourceType,
  SpeechPhase,
  UserPreferences,
  VoiceChatMessage,
  VoiceCommandAction,
} from './types/movesight';

const LOCAL_PREFS_KEY = 'movesight_preferences_v1';

const DEFAULT_PREFERENCES: UserPreferences = {
  displayName: '',
  language: 'en-IN',
  preferredSpeaker: 'ishita',
  speechRate: 1.0,
  autoSpeak: true,
  highContrast: false,
  largeText: false,
  saveHistoryConsent: false,
};

function loadGuestPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName.slice(0, 100) : '',
      language:
        typeof parsed.language === 'string' && isSupportedLanguageCode(parsed.language)
          ? parsed.language
          : 'en-IN',
      preferredSpeaker:
        typeof parsed.preferredSpeaker === 'string' && isSupportedSpeaker(parsed.preferredSpeaker)
          ? parsed.preferredSpeaker
          : 'ishita',
      speechRate: clampSpeechRate(Number(parsed.speechRate ?? 1.0)),
      autoSpeak: typeof parsed.autoSpeak === 'boolean' ? parsed.autoSpeak : true,
      highContrast: typeof parsed.highContrast === 'boolean' ? parsed.highContrast : false,
      largeText: typeof parsed.largeText === 'boolean' ? parsed.largeText : false,
      saveHistoryConsent: false,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcerText, setAnnouncerText] = useState('');
  const [animationsPaused, setAnimationsPaused] = useState<boolean>(() => {
    try {
      return localStorage.getItem('movesight_animations_paused_v1') === '1';
    } catch {
      return false;
    }
  });

  const [capabilities, setCapabilities] = useState<BackendCapabilities | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(loadGuestPreferences);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [scanResult, setScanResult] = useState<ScanAnalysisResponse | null>(null);
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);
  const [scanSourceType, setScanSourceType] = useState<ScanSourceType>('camera');
  const [lastScanPayload, setLastScanPayload] = useState<{
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    previewUrl: string;
    sourceType: ScanSourceType;
    preprocessingNote?: string;
  } | null>(null);
  const [isAnalyzingScan, setIsAnalyzingScan] = useState(false);
  const [busySampleId, setBusySampleId] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isExplaining, setIsExplaining] = useState(false);
  const [savedScanToHistory, setSavedScanToHistory] = useState(false);
  const [isSavingScan, setIsSavingScan] = useState(false);

  const [noticeResult, setNoticeResult] = useState<NoticeAnalysisResponse | null>(null);
  const [isAnalyzingNotice, setIsAnalyzingNotice] = useState(false);
  const [noticeError, setNoticeError] = useState<string | null>(null);
  const [savedNoticeToHistory, setSavedNoticeToHistory] = useState(false);
  const [isSavingNotice, setIsSavingNotice] = useState(false);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechPhase, setSpeechPhase] = useState<SpeechPhase>('idle');
  const [activeSpeechProvider, setActiveSpeechProvider] = useState('');
  const [speechPreview, setSpeechPreview] = useState('');
  const [lastSpoken, setLastSpoken] = useState<{ text: string; lang: LanguageCode } | null>(null);
  const [chatMessages, setChatMessages] = useState<VoiceChatMessage[]>([]);
  const [isVoiceThinking, setIsVoiceThinking] = useState(false);

  const [scans, setScans] = useState<SavedScanRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const announce = useCallback((message: string) => {
    setAnnouncerText('');
    setTimeout(() => setAnnouncerText(message), 40);
  }, []);

  // Apply high-contrast boost, large text scale, script font/lang/dir, and preference storage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', preferences.highContrast);
    document.documentElement.classList.toggle('ms-large-text', preferences.largeText);
    applyDocumentLanguageAndFont(preferences.language);
    try {
      localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage quota failures
    }
  }, [preferences]);

  useEffect(() => {
    document.documentElement.classList.toggle('ms-paused', animationsPaused);
    try {
      localStorage.setItem('movesight_animations_paused_v1', animationsPaused ? '1' : '0');
    } catch {
      // Ignore storage quota failures
    }
  }, [animationsPaused]);

  // Listen to speech playback state (idle / synthesizing / speaking + live preview)
  useEffect(() => {
    speechController.setListener((state) => {
      setIsSpeaking(state.speaking);
      setSpeechPhase(state.phase);
      setActiveSpeechProvider(state.provider);
      setSpeechPreview(state.textPreview);
    });
    return () => {
      speechController.stop();
      speechController.setListener(null);
    };
  }, []);

  // Fetch server capability booleans and validate Firestore connection
  useEffect(() => {
    testConnection();
    fetch('/api/capabilities')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BackendCapabilities | null) => {
        if (data) setCapabilities(data);
      })
      .catch(() => undefined);
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const snap = await getDoc(doc(db, 'users', nextUser.uid));
          if (snap.exists()) {
            const data = snap.data() as Partial<UserPreferences>;
            setPreferences((prev) => ({
              displayName: typeof data.displayName === 'string' ? data.displayName : nextUser.displayName || '',
              language:
                typeof data.language === 'string' && isSupportedLanguageCode(data.language)
                  ? data.language
                  : prev.language,
              preferredSpeaker: prev.preferredSpeaker,
              speechRate: clampSpeechRate(Number(data.speechRate ?? prev.speechRate)),
              autoSpeak: typeof data.autoSpeak === 'boolean' ? data.autoSpeak : prev.autoSpeak,
              highContrast: typeof data.highContrast === 'boolean' ? data.highContrast : prev.highContrast,
              largeText: typeof data.largeText === 'boolean' ? data.largeText : prev.largeText,
              saveHistoryConsent: Boolean(data.saveHistoryConsent),
            }));
          }
        } catch (err) {
          console.error('Could not load user preferences:', err);
        }
      }
    });
    return unsub;
  }, []);

  const loadUserScans = useCallback(async (uid: string) => {
    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const q = query(collection(db, 'scans'), where('userId', '==', uid), limit(40));
      const snapshot = await getDocs(q);
      const loaded: SavedScanRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const createdAtObj = data.createdAt as { toMillis?: () => number } | undefined;
        return {
          id: d.id,
          userId: String(data.userId ?? uid),
          sourceType: data.sourceType,
          category: data.category,
          confidence: data.confidence,
          originalText: String(data.originalText ?? ''),
          instructionEn: String(data.instructionEn ?? ''),
          instructionTranslated: String(data.instructionTranslated ?? ''),
          targetLanguage: data.targetLanguage,
          arrows: Array.isArray(data.arrows) ? data.arrows.map(String) : [],
          symbols: Array.isArray(data.symbols) ? data.symbols.map(String) : [],
          providerSummary: String(data.providerSummary ?? ''),
          createdAtMs: createdAtObj?.toMillis ? createdAtObj.toMillis() : Date.now(),
        };
      });
      loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
      setScans(loaded);
    } catch (err) {
      setHistoryError('Could not load your saved scan history right now.');
      try {
        handleFirestoreError(err, OperationType.LIST, 'scans');
      } catch {
        // Logged structured context
      }
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && user) {
      loadUserScans(user.uid);
    } else if (authReady && !user) {
      setScans([]);
    }
  }, [authReady, user, loadUserScans]);

  const speakText = useCallback(
    async (text: string, lang?: LanguageCode, speakerOverride?: BulbulSpeaker) => {
      if (!text.trim()) return;
      const targetLang = lang ?? preferences.language;
      setLastSpoken({ text, lang: targetLang });
      await speechController.speak({
        text,
        languageCode: targetLang,
        speechRate: preferences.speechRate,
        preferSarvam: Boolean(capabilities?.sarvamServices.ttsBulbul),
        speaker: speakerOverride ?? preferences.preferredSpeaker,
      });
    },
    [capabilities, preferences.language, preferences.preferredSpeaker, preferences.speechRate]
  );

  const handleAskSarvam = useCallback(
    async (question: string) => {
      const cleanQuestion = question.trim();
      if (!cleanQuestion) return;

      const userMsg: VoiceChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: cleanQuestion,
        language: preferences.language,
        provider: 'Commuter',
        timestampMs: Date.now(),
      };
      setChatMessages((prev) => [...prev.slice(-14), userMsg]);
      setIsVoiceThinking(true);

      const activeContext = scanResult
        ? `Sign category: ${scanResult.extraction.category}. Confidence: ${scanResult.extraction.confidence}. Original text: ${scanResult.extraction.originalText}. Arrows: ${scanResult.extraction.arrows.join(', ')}. Interpretation: ${scanResult.instructionEn}. Safety note: ${scanResult.safetyNote}`
        : noticeResult
        ? `Station notice title: ${noticeResult.title}. Summary: ${noticeResult.summaryEn}. Key points: ${noticeResult.keyPoints.join(' | ')}. Raw text snippet: ${noticeResult.rawText.slice(0, 600)}`
        : undefined;

      try {
        const res = await fetch('/api/voice/converse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: cleanQuestion,
            targetLanguage: preferences.language,
            activeContext,
          }),
        });
        const data = (await res.json()) as {
          replyEn?: string;
          replyTranslated?: string;
          targetLanguage?: LanguageCode;
          provider?: string;
          error?: string;
        };

        if (!res.ok || (!data.replyTranslated && !data.replyEn)) {
          const fallbackText =
            data.error ||
            'I could not reach the Sarvam voice assistant right now. Please try again in a moment.';
          setChatMessages((prev) => [
            ...prev.slice(-14),
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              text: fallbackText,
              language: preferences.language,
              provider: 'Error notice',
              timestampMs: Date.now(),
            },
          ]);
          return;
        }

        const spoken =
          (data.targetLanguage ?? preferences.language) === 'en-IN'
            ? data.replyEn || data.replyTranslated || ''
            : data.replyTranslated || data.replyEn || '';

        const assistantMsg: VoiceChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: spoken,
          language: data.targetLanguage ?? preferences.language,
          provider: data.provider || 'Sarvam 105B',
          timestampMs: Date.now(),
        };
        setChatMessages((prev) => [...prev.slice(-14), assistantMsg]);
        announce(spoken);
        speakText(spoken, assistantMsg.language);
      } catch {
        setChatMessages((prev) => [
          ...prev.slice(-14),
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: 'Network error contacting Sarvam Voice Assistant. Please try again.',
            language: preferences.language,
            provider: 'Network error',
            timestampMs: Date.now(),
          },
        ]);
      } finally {
        setIsVoiceThinking(false);
      }
    },
    [announce, noticeResult, preferences.language, scanResult, speakText]
  );

  const navigate = (section: AppSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    requestAnimationFrame(() => {
      document.getElementById('main-content')?.focus({ preventScroll: true });
    });
  };

  const persistPreferencesToCloud = async (uid: string, next: UserPreferences, displayNameFallback: string) => {
    try {
      await setDoc(doc(db, 'users', uid), {
        uid,
        displayName: truncateForFirestore(next.displayName || displayNameFallback || 'Commuter', 100),
        language: next.language,
        speechRate: clampSpeechRate(next.speechRate),
        autoSpeak: next.autoSpeak,
        highContrast: next.highContrast,
        largeText: next.largeText,
        saveHistoryConsent: next.saveHistoryConsent,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      } catch {
        // Logged structured context
      }
    }
  };

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      if (user) {
        persistPreferencesToCloud(user.uid, next, user.displayName || '');
      }
      return next;
    });
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      announce('Signed in to MoveSight.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in could not be completed.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setScans([]);
      announce('Signed out of MoveSight.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed.');
    }
  };

  const saveScanRecordToFirestore = async (params: {
    sourceType: ScanSourceType;
    category: ScanAnalysisResponse['extraction']['category'];
    confidence: ScanAnalysisResponse['extraction']['confidence'];
    originalText: string;
    instructionEn: string;
    instructionTranslated: string;
    targetLanguage: LanguageCode;
    arrows: string[];
    symbols: string[];
    providerSummary: string;
  }) => {
    if (!user) return;
    await addDoc(collection(db, 'scans'), {
      userId: user.uid,
      sourceType: params.sourceType,
      category: params.category,
      confidence: params.confidence,
      originalText: truncateForFirestore(params.originalText, 2000),
      instructionEn: truncateForFirestore(params.instructionEn, 2000),
      instructionTranslated: truncateForFirestore(params.instructionTranslated, 2000),
      targetLanguage: params.targetLanguage,
      arrows: sanitizeStringList(params.arrows, 10, 80),
      symbols: sanitizeStringList(params.symbols, 10, 80),
      providerSummary: truncateForFirestore(params.providerSummary, 200),
      createdAt: serverTimestamp(),
    });
    await loadUserScans(user.uid);
  };

  const handleAnalyzeImage = async (payload: {
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    previewUrl: string;
    sourceType: ScanSourceType;
    preprocessingNote?: string;
  }) => {
    setScanError(null);
    setLastScanPayload(payload);
    setIsAnalyzingScan(true);
    setSavedScanToHistory(false);
    announce('Analyzing station sign image. Please wait.');
    try {
      const res = await fetch('/api/scan/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: payload.imageBase64,
          mimeType: payload.mimeType,
          targetLanguage: preferences.language,
        }),
      });
      const data = (await res.json()) as ScanAnalysisResponse & { error?: string };
      if (!res.ok) {
        setScanError(data.error || 'Could not analyze this image right now. Please retry.');
        announce('Image analysis failed. Select Retry to try again.');
        return;
      }
      setScanResult({
        ...data,
        ...(payload.preprocessingNote ? { preprocessingNote: payload.preprocessingNote } : {}),
      });
      setScanPreviewUrl(payload.previewUrl);
      setScanSourceType(payload.sourceType);
      navigate('results');

      const spoken =
        data.targetLanguage === 'en-IN' ? data.instructionEn : data.instructionTranslated;
      announce(spoken);
      if (preferences.autoSpeak) {
        speakText(spoken, data.targetLanguage);
      }

      if (user && preferences.saveHistoryConsent) {
        try {
          await saveScanRecordToFirestore({
            sourceType: payload.sourceType,
            category: data.extraction.category,
            confidence: data.extraction.confidence,
            originalText: data.extraction.originalText,
            instructionEn: data.instructionEn,
            instructionTranslated: data.instructionTranslated,
            targetLanguage: data.targetLanguage,
            arrows: data.extraction.arrows,
            symbols: data.extraction.symbols,
            providerSummary: formatProviderSummary(data.providers),
          });
          setSavedScanToHistory(true);
        } catch (err) {
          console.error('Auto-save to history failed:', err);
        }
      }
    } catch {
      setScanError('Network error while analyzing the image. Please check your connection and retry.');
      announce('Network error while analyzing the image.');
    } finally {
      setIsAnalyzingScan(false);
      setBusySampleId(null);
    }
  };

  const handleRetryLastScan = async () => {
    if (!lastScanPayload || isAnalyzingScan) return;
    await handleAnalyzeImage(lastScanPayload);
  };

  const handleRunSampleSign = async (sample: SampleTransitAsset) => {
    setBusySampleId(sample.id);
    setScanError(null);
    try {
      const imgRes = await fetch(sample.imagePath);
      if (!imgRes.ok) throw new Error('Could not load sample image.');
      const blob = await imgRes.blob();
      const base64DataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to encode sample image.'));
        reader.readAsDataURL(blob);
      });
      await handleAnalyzeImage({
        imageBase64: base64DataUrl,
        mimeType: 'image/jpeg',
        previewUrl: sample.imagePath,
        sourceType: 'sample',
      });
    } catch {
      setScanError('Could not load the sample photograph. Please try uploading an image.');
      setBusySampleId(null);
    }
  };

  const handleTranslateResult = async (targetLanguage: LanguageCode) => {
    if (!scanResult) return;
    updatePreferences({ language: targetLanguage });
    if (targetLanguage === 'en-IN') {
      setScanResult({
        ...scanResult,
        targetLanguage: 'en-IN',
        instructionTranslated: scanResult.instructionEn,
      });
      return;
    }

    setIsTranslating(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: scanResult.instructionEn,
          sourceLanguage: 'en-IN',
          targetLanguage,
        }),
      });
      const data = (await res.json()) as {
        translatedText?: string;
        provider?: string;
        warnings?: string[];
        error?: string;
      };
      if (!res.ok || !data.translatedText) {
        setScanError(data.error || 'Could not translate this instruction right now.');
        return;
      }
      setScanResult({
        ...scanResult,
        targetLanguage,
        instructionTranslated: data.translatedText,
        providers: {
          ...scanResult.providers,
          translation: data.provider || scanResult.providers.translation,
        },
        warnings: [...scanResult.warnings, ...(data.warnings || [])],
      });
      announce(data.translatedText);
    } catch {
      setScanError('Network error during translation.');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleExplainAgain = async () => {
    if (!scanResult || scanResult.isUnclear) return;
    setIsExplaining(true);
    try {
      const res = await fetch('/api/scan/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          extraction: scanResult.extraction,
          targetLanguage: scanResult.targetLanguage,
        }),
      });
      const data = (await res.json()) as {
        instructionEn?: string;
        instructionTranslated?: string;
        providers?: { interpretation: string; translation: string };
        warnings?: string[];
      };
      if (!res.ok || !data.instructionEn) return;
      const updated: ScanAnalysisResponse = {
        ...scanResult,
        instructionEn: data.instructionEn,
        instructionTranslated: data.instructionTranslated || data.instructionEn,
        providers: {
          ...scanResult.providers,
          interpretation: data.providers?.interpretation || scanResult.providers.interpretation,
          translation: data.providers?.translation || scanResult.providers.translation,
        },
      };
      setScanResult(updated);
      const spoken =
        updated.targetLanguage === 'en-IN' ? updated.instructionEn : updated.instructionTranslated;
      announce(spoken);
      speakText(spoken, updated.targetLanguage);
    } finally {
      setIsExplaining(false);
    }
  };

  const handleAnalyzeNoticeFile = async (file: File) => {
    setNoticeError(null);
    setIsAnalyzingNotice(true);
    setSavedNoticeToHistory(false);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('targetLanguage', preferences.language);
      const res = await fetch('/api/notice/analyze', { method: 'POST', body: form });
      const data = (await res.json()) as NoticeAnalysisResponse & { error?: string };
      if (!res.ok) {
        setNoticeError(data.error || 'Could not read this station notice.');
        return;
      }
      setNoticeResult(data);
      const spoken =
        data.targetLanguage === 'en-IN' ? data.summaryEn : data.summaryTranslated;
      announce(spoken);
      if (preferences.autoSpeak) {
        speakText(spoken, data.targetLanguage);
      }
    } catch {
      setNoticeError('Network error while reading the station notice.');
    } finally {
      setIsAnalyzingNotice(false);
    }
  };

  const handleRunSampleNotice = async () => {
    navigate('notice');
    setNoticeError(null);
    setIsAnalyzingNotice(true);
    try {
      const imgRes = await fetch(SAMPLE_NOTICE_ASSET.imagePath);
      const blob = await imgRes.blob();
      const file = new File([blob], 'station-notice-sample.jpg', { type: 'image/jpeg' });
      await handleAnalyzeNoticeFile(file);
    } catch {
      setNoticeError('Could not load the sample notice image.');
      setIsAnalyzingNotice(false);
    }
  };

  const handleSaveCurrentScan = async () => {
    if (!scanResult || !user) return;
    setIsSavingScan(true);
    try {
      await saveScanRecordToFirestore({
        sourceType: scanSourceType,
        category: scanResult.extraction.category,
        confidence: scanResult.extraction.confidence,
        originalText: scanResult.extraction.originalText,
        instructionEn: scanResult.instructionEn,
        instructionTranslated: scanResult.instructionTranslated,
        targetLanguage: scanResult.targetLanguage,
        arrows: scanResult.extraction.arrows,
        symbols: scanResult.extraction.symbols,
        providerSummary: formatProviderSummary(scanResult.providers),
      });
      setSavedScanToHistory(true);
      announce('Scan summary saved to history.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'scans');
      } catch {
        setScanError('Could not save scan to history. Please try again.');
      }
    } finally {
      setIsSavingScan(false);
    }
  };

  const handleSaveNotice = async () => {
    if (!noticeResult || !user) return;
    setIsSavingNotice(true);
    try {
      await saveScanRecordToFirestore({
        sourceType: 'notice',
        category: noticeResult.readable ? 'notice' : 'unclear',
        confidence: noticeResult.confidence,
        originalText: noticeResult.rawText,
        instructionEn: noticeResult.summaryEn,
        instructionTranslated: noticeResult.summaryTranslated,
        targetLanguage: noticeResult.targetLanguage,
        arrows: [],
        symbols: [],
        providerSummary: formatProviderSummary(noticeResult.providers),
      });
      setSavedNoticeToHistory(true);
      announce('Station notice summary saved to history.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'scans');
      } catch {
        setNoticeError('Could not save notice to history.');
      }
    } finally {
      setIsSavingNotice(false);
    }
  };

  const handleDeleteScan = async (scanId: string) => {
    try {
      await deleteDoc(doc(db, 'scans', scanId));
      setScans((prev) => prev.filter((item) => item.id !== scanId));
      announce('Saved scan deleted.');
    } catch (err) {
      setHistoryError('Could not delete this saved scan.');
      try {
        handleFirestoreError(err, OperationType.DELETE, `scans/${scanId}`);
      } catch {
        // Logged structured context
      }
    }
  };

  const handleSubmitFeedback = async (category: FeedbackCategory, message: string) => {
    if (!user) throw new Error('Please sign in with Google before sending feedback.');
    await addDoc(collection(db, 'feedback'), {
      userId: user.uid,
      category,
      message: truncateForFirestore(message, 1000),
      createdAt: serverTimestamp(),
    });
  };

  const handleVoiceCommand = (action: VoiceCommandAction) => {
    switch (action.intent) {
      case 'stop_audio':
        speechController.stop();
        announce('Audio stopped.');
        break;
      case 'repeat':
        if (lastSpoken) {
          speakText(lastSpoken.text, lastSpoken.lang);
        } else if (scanResult) {
          const text =
            scanResult.targetLanguage === 'en-IN'
              ? scanResult.instructionEn
              : scanResult.instructionTranslated;
          speakText(text, scanResult.targetLanguage);
        } else {
          speakText('There is no previous result to repeat yet. Please scan a station sign first.', preferences.language);
        }
        break;
      case 'read_result':
        if (scanResult) {
          const text =
            scanResult.targetLanguage === 'en-IN'
              ? scanResult.instructionEn
              : scanResult.instructionTranslated;
          navigate('results');
          speakText(text, scanResult.targetLanguage);
        } else if (noticeResult) {
          const text =
            noticeResult.targetLanguage === 'en-IN'
              ? noticeResult.summaryEn
              : noticeResult.summaryTranslated;
          navigate('notice');
          speakText(text, noticeResult.targetLanguage);
        } else {
          speakText('No scan result is available yet. Select Scan Environment to start.', preferences.language);
        }
        break;
      case 'explain':
        if (scanResult && !scanResult.isUnclear) {
          navigate('results');
          handleExplainAgain();
        } else {
          speakText('Scan a clear station sign first to ask for a fuller explanation.', preferences.language);
        }
        break;
      case 'change_language': {
        const nextLang = action.language ?? nextLanguage(preferences.language);
        const label = getLanguageOption(nextLang).label;
        updatePreferences({ language: nextLang });
        if (scanResult) {
          handleTranslateResult(nextLang);
        }
        announce(`Language switched to ${label}.`);
        speakText(`Language switched to ${label}.`, nextLang);
        break;
      }
      case 'navigate_dashboard':
        navigate('dashboard');
        break;
      case 'navigate_languages':
        navigate('languages');
        break;
      case 'navigate_about':
        navigate('about');
        break;
      case 'navigate_scan':
        navigate('scan');
        break;
      case 'navigate_upload':
        navigate('upload');
        break;
      case 'navigate_notice':
        navigate('notice');
        break;
      case 'navigate_history':
        navigate('history');
        break;
      case 'navigate_settings':
        navigate('settings');
        break;
      default:
        speakText('Sorry, I did not recognise that command. Try Repeat, Explain again, Change language, or Read the result.', preferences.language);
        break;
    }
  };

  const navLinks: Array<{ id: AppSection; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'scan', label: 'Scan' },
    { id: 'languages', label: 'Languages' },
    { id: 'notice', label: 'Notice' },
    { id: 'voice', label: 'Voice' },
  ];

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen bg-[var(--ms-canvas)] text-[var(--ms-ink)]">
        <TransitBackdrop />
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        {/* Screen-reader live region */}
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {announcerText}
        </div>

        {/* Strict 3-zone Desktop Top Bar / Compact Mobile Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#8A6420]/25 bg-[#FBF7F0]/94 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-3 sm:h-16 sm:gap-5 sm:px-6">
            {/* Zone 1: Single-line Wordmark in Marcellus */}
            <button
              type="button"
              onClick={() => navigate('home')}
              className="ms-brand-wordmark min-h-[48px] px-1 text-[1.375rem] text-[var(--ms-ink)] whitespace-nowrap shrink-0"
            >
              MoveSight
            </button>

            {/* Zone 2: 5 concise single-line text nav links */}
            <nav aria-label="Primary navigation" className="hidden items-center md:flex md:gap-4 lg:gap-7">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigate(link.id)}
                  aria-current={activeSection === link.id ? 'page' : undefined}
                  className={`min-h-[48px] border-b-2 text-[0.9375rem] lg:text-[1rem] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeSection === link.id
                      ? 'border-[#8A6420] text-[var(--ms-accent)]'
                      : 'border-transparent text-[var(--ms-ink-muted)] hover:border-[#8A6420]/40 hover:text-[var(--ms-ink)]'
                  }`}
                >
                  {link.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: Single Primary Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => navigate('upload')}
                className="ms-btn-press inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--ms-accent)] px-4 py-2 text-[1rem] font-semibold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)] sm:px-5 whitespace-nowrap shrink-0"
              >
                Upload
              </button>
            </div>
          </div>
        </header>

        {/* Main View Area */}
        <main
          id="main-content"
          tabIndex={-1}
          className="relative z-10 mx-auto max-w-6xl px-4 pt-3 pb-32 sm:px-6 sm:pt-5 md:pb-24 focus:outline-none"
        >
          {/* Quiet Editorial Accessibility Strip (non-sticky, slim hairline footerless bar) */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#8A6420]/20 pb-2.5 text-[1rem] text-[var(--ms-ink-muted)] sm:mb-5 sm:gap-3">
            <span className="min-w-0 font-normal">
              <span className="hidden sm:inline">Turning signs into sound · </span>
              <span className="font-semibold text-[var(--ms-accent)]">
                <span className="sm:hidden">8 languages</span>
                <span className="hidden sm:inline">8 Indian languages</span>
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setAnimationsPaused((prev) => {
                  const next = !prev;
                  announce(next ? 'Animations paused.' : 'Animations resumed.');
                  return next;
                });
              }}
              aria-pressed={animationsPaused}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#8A6420]/30 bg-white/90 px-3 py-2 text-[0.9375rem] font-semibold text-[var(--ms-ink)] transition-colors hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)] sm:px-3.5 sm:text-[1rem] shrink-0"
            >
              {animationsPaused ? (
                <Play className="h-4 w-4 shrink-0 fill-current text-[var(--ms-accent)]" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4 shrink-0 fill-current text-[#8A6420]" aria-hidden="true" />
              )}
              <span>{animationsPaused ? 'Resume animations' : 'Pause animations'}</span>
            </button>
          </div>

          <div key={activeSection} className="ms-enter">
          {activeSection === 'home' && (
            <HomeView
              language={preferences.language}
              onLanguageChange={(lang) => updatePreferences({ language: lang })}
              speechPhase={speechPhase}
              speechProvider={activeSpeechProvider}
              onSpeakText={speakText}
              onStopSpeech={() => speechController.stop()}
              onNavigate={navigate}
              onRunSampleSign={handleRunSampleSign}
              onRunSampleNotice={handleRunSampleNotice}
              busySampleId={busySampleId}
              capabilities={capabilities}
              errorMessage={scanError}
            />
          )}

          {activeSection === 'dashboard' && (
            <DashboardView
              preferences={preferences}
              recentScans={scans}
              onNavigate={navigate}
              onUpdatePreferences={updatePreferences}
              onSpeak={speakText}
              onReplayScan={(rec) => {
                setScanResult({
                  extraction: {
                    readable: true,
                    confidence: rec.confidence,
                    category: rec.category,
                    originalText: rec.originalText,
                    detectedLines: rec.originalText ? [rec.originalText] : [],
                    arrows: rec.arrows,
                    symbols: rec.symbols,
                    blurOrQualityIssue: '',
                    visionProvider: 'Saved Scan History',
                  },
                  instructionEn: rec.instructionEn,
                  instructionTranslated: rec.instructionTranslated,
                  targetLanguage: rec.targetLanguage,
                  safetyNote:
                    'Replayed from saved scan history. Always confirm live station conditions with announcements or staff.',
                  isUnclear: rec.category === 'unclear',
                  providers: {
                    vision: rec.providerSummary || 'Saved scan',
                    interpretation: 'Saved scan record',
                    translation: 'Saved translation',
                  },
                  warnings: [],
                });
                setScanPreviewUrl(null);
                setSavedScanToHistory(true);
                navigate('results');
              }}
            />
          )}

          {activeSection === 'languages' && (
            <LanguageCentreView
              selectedLanguage={preferences.language}
              selectedSpeaker={preferences.preferredSpeaker}
              capabilities={capabilities}
              onSelectLanguage={(lang) => {
                updatePreferences({ language: lang });
                announce(`Default language set to ${getLanguageOption(lang).label}.`);
              }}
              onSelectSpeaker={(spk) => {
                updatePreferences({ preferredSpeaker: spk });
                announce(`Voice speaker set to ${spk}.`);
              }}
              onSpeakPreview={(text, lang, speaker) => speakText(text, lang, speaker)}
            />
          )}

          {activeSection === 'about' && (
            <AboutView capabilities={capabilities} onNavigate={navigate} />
          )}

          {activeSection === 'scan' && (
            <ScanCameraView
              language={preferences.language}
              onLanguageChange={(lang) => updatePreferences({ language: lang })}
              onAnalyzeImage={handleAnalyzeImage}
              onSpeakText={speakText}
              onStopSpeech={() => speechController.stop()}
              onRunSampleSign={handleRunSampleSign}
              onSwitchToUpload={() => navigate('upload')}
              onRetry={lastScanPayload ? handleRetryLastScan : undefined}
              isAnalyzing={isAnalyzingScan}
              errorMessage={scanError}
            />
          )}

          {activeSection === 'upload' && (
            <ImageUploadView
              language={preferences.language}
              onLanguageChange={(lang) => updatePreferences({ language: lang })}
              onAnalyzeImage={handleAnalyzeImage}
              onRetry={lastScanPayload ? handleRetryLastScan : undefined}
              isAnalyzing={isAnalyzingScan}
              errorMessage={scanError}
            />
          )}

          {activeSection === 'results' && (
            <ResultsView
              result={scanResult}
              previewUrl={scanPreviewUrl}
              isSpeaking={isSpeaking}
              speechPhase={speechPhase}
              activeSpeechProvider={activeSpeechProvider}
              isTranslating={isTranslating}
              isExplaining={isExplaining}
              savedToHistory={savedScanToHistory}
              isSavingHistory={isSavingScan}
              isSignedIn={Boolean(user)}
              saveHistoryConsent={preferences.saveHistoryConsent}
              onSpeak={speakText}
              onStopSpeech={() => speechController.stop()}
              onTranslateTo={handleTranslateResult}
              onExplainAgain={handleExplainAgain}
              onSaveToHistory={handleSaveCurrentScan}
              onScanAgain={() => navigate('scan')}
              onUploadAnother={() => navigate('upload')}
              onAskByVoice={() => navigate('voice')}
              onSignInPrompt={() => navigate('history')}
              onQuickFeedback={handleSubmitFeedback}
            />
          )}

          {activeSection === 'voice' && (
            <VoiceAssistantView
              language={preferences.language}
              onLanguageChange={(lang) => updatePreferences({ language: lang })}
              hasActiveResult={Boolean(scanResult || noticeResult)}
              activeContextLabel={
                scanResult
                  ? `${scanResult.extraction.originalText || scanResult.extraction.category}`
                  : noticeResult
                  ? noticeResult.title
                  : undefined
              }
              capabilities={capabilities}
              speechPhase={speechPhase}
              speechProvider={activeSpeechProvider}
              chatMessages={chatMessages}
              isThinking={isVoiceThinking}
              onExecuteCommand={handleVoiceCommand}
              onAskSarvam={handleAskSarvam}
              onSpeakText={speakText}
              onStopSpeech={() => speechController.stop()}
            />
          )}

          {activeSection === 'notice' && (
            <NoticeReaderView
              language={preferences.language}
              onLanguageChange={(lang) => updatePreferences({ language: lang })}
              result={noticeResult}
              onAnalyzeNoticeFile={handleAnalyzeNoticeFile}
              onRunSampleNotice={handleRunSampleNotice}
              isAnalyzing={isAnalyzingNotice}
              errorMessage={noticeError}
              isSpeaking={isSpeaking}
              speechPhase={speechPhase}
              onSpeak={speakText}
              onStopSpeech={() => speechController.stop()}
              isSignedIn={Boolean(user)}
              onSaveNoticeToHistory={handleSaveNotice}
              savedNotice={savedNoticeToHistory}
              isSavingNotice={isSavingNotice}
            />
          )}

          {activeSection === 'history' && (
            <HistoryView
              authReady={authReady}
              userEmail={user?.email ?? null}
              userDisplayName={user?.displayName ?? null}
              scans={scans}
              isLoading={isLoadingHistory}
              errorMessage={historyError || authError}
              saveHistoryConsent={preferences.saveHistoryConsent}
              onToggleConsent={(next) => updatePreferences({ saveHistoryConsent: next })}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onReadScan={speakText}
              onDeleteScan={handleDeleteScan}
              onGoToScan={() => navigate('scan')}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              capabilities={capabilities}
              userEmail={user?.email ?? null}
              speechPhase={speechPhase}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onTestVoice={() =>
                speakText(
                  'MoveSight audio check with Sarvam voice. Always confirm directions using station announcements or staff assistance.',
                  preferences.language
                )
              }
              onSubmitFeedback={handleSubmitFeedback}
            />
          )}
          </div>
        </main>

        {/* Quiet Desktop & Tablet Footer (extra right clearance avoids floating SarvamVoiceDock) */}
        <footer className="relative z-10 hidden border-t border-[#8A6420]/25 bg-[#F1E4C9]/55 py-7 md:block">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 md:pr-64 lg:flex-row lg:items-center lg:justify-between lg:gap-6 text-[1rem] text-[var(--ms-ink-muted)]">
            <p className="min-w-0">
              <span className="ms-brand-wordmark text-[var(--ms-ink)]">MoveSight</span>
              <span aria-hidden="true"> · </span>
              Assistive transit information tool. Not a replacement for a cane, guide dog, or station staff.
            </p>
            <div className="flex flex-wrap items-center gap-5 shrink-0">
              <button type="button" onClick={() => navigate('history')} className="min-h-[48px] px-1 font-semibold hover:text-[var(--ms-accent)] whitespace-nowrap">
                History
              </button>
              <button type="button" onClick={() => navigate('about')} className="min-h-[48px] px-1 font-semibold hover:text-[var(--ms-accent)] whitespace-nowrap">
                About
              </button>
              <button type="button" onClick={() => navigate('settings')} className="min-h-[48px] px-1 font-semibold hover:text-[var(--ms-accent)] whitespace-nowrap">
                Settings &amp; Feedback
              </button>
            </div>
          </div>
        </footer>

        {/* Mobile Bottom Tab Bar (56px + safe area, <=15% total sticky height with 56px top bar) */}
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#8A6420]/25 bg-[#FBF7F0]/96 backdrop-blur-md md:hidden pb-safe"
        >
          <div className="grid h-14 grid-cols-4 items-center">
            {[
              { id: 'home' as const, label: 'Home', icon: Home },
              { id: 'scan' as const, label: 'Scan', icon: Camera },
              { id: 'notice' as const, label: 'Notice', icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[12px] font-semibold ${
                    active ? 'text-[var(--ms-accent)]' : 'text-[var(--ms-ink-muted)]'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[12px] font-semibold text-[var(--ms-ink-muted)]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              <span>More</span>
            </button>
          </div>
        </nav>

        {/* Mobile Secondary Navigation Sheet */}
        {mobileMenuOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More MoveSight sections"
            className="fixed inset-0 z-50 flex items-end bg-[#1F1B16]/45 backdrop-blur-xs md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="ms-sheet-enter max-h-[85vh] w-full space-y-4 overflow-y-auto rounded-t-3xl border-t border-[#8A6420]/30 bg-[var(--ms-surface)] p-5 pb-8 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[1.375rem] font-semibold text-[var(--ms-ink)]">All sections</h2>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl text-[var(--ms-ink-muted)] hover:bg-[var(--ms-surface-muted)] hover:text-[var(--ms-ink)]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {[
                  { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
                  { id: 'languages' as const, label: 'Language Centre', icon: Languages },
                  { id: 'upload' as const, label: 'Image Upload', icon: Upload },
                  { id: 'results' as const, label: 'Results and Instructions', icon: Camera },
                  { id: 'voice' as const, label: 'Voice Assistant', icon: Mic },
                  { id: 'history' as const, label: 'Scan History', icon: History },
                  { id: 'about' as const, label: 'About MoveSight', icon: Info },
                  { id: 'settings' as const, label: 'Settings', icon: Settings },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className="ms-card-interactive flex min-h-[52px] items-center gap-3 rounded-xl border border-[#8A6420]/25 bg-[var(--ms-canvas)] px-4 text-left text-[1rem] font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)]"
                    >
                      <Icon className="h-5 w-5 text-[var(--ms-accent)]" aria-hidden="true" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Persistent Interactive Sarvam Voice Dock */}
        <SarvamVoiceDock
          speechPhase={speechPhase}
          speechProvider={activeSpeechProvider}
          speechPreview={speechPreview}
          hasLastSpoken={Boolean(lastSpoken)}
          sarvamReady={Boolean(capabilities?.sarvamServices.ttsBulbul || capabilities?.sarvamServices.sttSaaras)}
          hideIdleButton={activeSection === 'voice'}
          onStop={() => speechController.stop()}
          onReplay={() => {
            if (lastSpoken) speakText(lastSpoken.text, lastSpoken.lang);
          }}
          onOpenVoice={() => navigate('voice')}
          onSpeakWelcome={() =>
            speakText(
              'Welcome to MoveSight. Scan any station sign or notice board to hear clear spoken instructions.',
              preferences.language
            )
          }
        />
      </div>
    </ErrorBoundary>
  );
}

export default App;
