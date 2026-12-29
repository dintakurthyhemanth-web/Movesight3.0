export type LanguageCode = 'en-IN' | 'te-IN' | 'hi-IN';

export type BulbulSpeaker =
  | 'ishita'
  | 'priya'
  | 'shubh'
  | 'ritu'
  | 'simran'
  | 'kavya'
  | 'roopa';

export type SignCategory =
  | 'exit'
  | 'entrance'
  | 'platform'
  | 'warning'
  | 'stop'
  | 'direction'
  | 'notice'
  | 'general'
  | 'unclear';

export type SignSymbolType =
  | 'exit'
  | 'entry'
  | 'platform'
  | 'arrow'
  | 'stairs'
  | 'escalator'
  | 'lift'
  | 'toilet'
  | 'emergency_exit'
  | 'stop'
  | 'warning'
  | 'restricted_area'
  | 'ticket_counter'
  | 'help_desk';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type ScanSourceType = 'camera' | 'upload' | 'notice' | 'sample';

export type AppSection =
  | 'home'
  | 'dashboard'
  | 'scan'
  | 'upload'
  | 'results'
  | 'voice'
  | 'languages'
  | 'notice'
  | 'emergency'
  | 'history'
  | 'about'
  | 'settings';

export type FeedbackCategory =
  | 'recognition'
  | 'translation'
  | 'pronunciation'
  | 'unclear'
  | 'audio'
  | 'accessibility'
  | 'general';

export interface ExtractionResult {
  readable: boolean;
  confidence: ConfidenceLevel;
  category: SignCategory;
  originalText: string;
  detectedLines: string[];
  arrows: string[];
  symbols: string[];
  detectedSignTypes?: SignSymbolType[];
  blurOrQualityIssue: string;
  visionProvider: string;
  ocrProvider?: string;
  symbolProvider?: string;
}

export interface ScanAnalysisResponse {
  extraction: ExtractionResult;
  instructionEn: string;
  instructionTranslated: string;
  targetLanguage: LanguageCode;
  safetyNote: string;
  isUnclear: boolean;
  knowledgeHits?: Array<{ id: string; label: string; meaning: string }>;
  providers: {
    vision: string;
    interpretation: string;
    translation: string;
  };
  warnings: string[];
  preprocessingNote?: string;
}

export interface NoticePlatformTimeDate {
  platform: string;
  time: string;
  date: string;
}

export interface NoticeAnalysisResponse {
  readable: boolean;
  confidence: ConfidenceLevel;
  rawText: string;
  fullExtractedText: string;
  title: string;
  warningsAlert: string[];
  platformTimeDate: NoticePlatformTimeDate;
  keyPoints: string[];
  summaryEn: string;
  summaryTranslated: string;
  simpleExplanationEn: string;
  simpleExplanationTranslated: string;
  targetLanguage: LanguageCode;
  safetyNote: string;
  sourceDisclaimer: string;
  providers: {
    extraction: string;
    explanation: string;
    translation: string;
  };
  warnings: string[];
}

export interface SavedScanRecord {
  id: string;
  userId: string;
  sourceType: ScanSourceType;
  category: SignCategory;
  confidence: ConfidenceLevel;
  originalText: string;
  instructionEn: string;
  instructionTranslated: string;
  targetLanguage: LanguageCode;
  arrows: string[];
  symbols: string[];
  providerSummary: string;
  createdAtMs: number;
}

export interface UserPreferences {
  displayName: string;
  language: LanguageCode;
  preferredSpeaker: BulbulSpeaker;
  speechRate: number;
  voiceEnabled: boolean;
  autoSpeak: boolean;
  screenReaderMode: boolean;
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  safetyAcknowledged: boolean;
  saveHistoryConsent: boolean;
}

export interface BackendCapabilities {
  geminiVisionConfigured: boolean;
  sarvamConfigured: boolean;
  supportedLanguages: LanguageCode[];
  supportedSpeakers: BulbulSpeaker[];
  sarvamServices: {
    interpretation105b: boolean;
    ttsBulbul: boolean;
    translateMayura: boolean;
    sttSaaras: boolean;
    documentAi: boolean;
  };
}

export interface VoiceCommandAction {
  intent:
    | 'repeat'
    | 'explain'
    | 'read_result'
    | 'stop_audio'
    | 'change_language'
    | 'navigate_scan'
    | 'navigate_upload'
    | 'navigate_notice'
    | 'navigate_emergency'
    | 'navigate_history'
    | 'navigate_settings'
    | 'navigate_languages'
    | 'navigate_dashboard'
    | 'navigate_about'
    | 'unknown';
  language?: LanguageCode;
  confidenceLabel: string;
  transcript: string;
}

export type SpeechPhase = 'idle' | 'synthesizing' | 'speaking';

export interface VoiceChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: LanguageCode;
  provider: string;
  timestampMs: number;
}

export interface LanguageTestResult {
  languageCode: LanguageCode;
  sampleSource: string;
  translatedText: string;
  translationProvider: string;
  translationLatencyMs: number;
  translationOk: boolean;
  ttsProvider: string;
  ttsLatencyMs: number;
  ttsAudioBytes: number;
  ttsOk: boolean;
  error?: string;
}

export type PathHazardCategory = 'surface' | 'slip_trip' | 'obstacle';

export type PathHazardPosition = 'left' | 'centre' | 'right';

export type PathHazardUrgency = 'high' | 'medium';

export interface PathHazardItem {
  hazardType: string;
  category: PathHazardCategory;
  position: PathHazardPosition;
  urgency: PathHazardUrgency;
  confidence: ConfidenceLevel;
}

export interface PathAlertAnalysisResponse {
  hazards: PathHazardItem[];
  primaryHazard: PathHazardItem | null;
  unclear: boolean;
  unclearReason?: string;
  alertSentenceEn: string;
  alertSentenceTranslated: string;
  targetLanguage: LanguageCode;
  safetyReminder: string;
  shouldSpeak: boolean;
  latencyMs: number;
  providers: {
    vision: string;
    translation: string;
  };
  warnings: string[];
}
