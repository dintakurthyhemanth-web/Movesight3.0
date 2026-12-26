export type LanguageCode = 'en-IN' | 'hi-IN' | 'te-IN';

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

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type ScanSourceType = 'camera' | 'upload' | 'notice' | 'sample';

export type AppSection =
  | 'home'
  | 'scan'
  | 'upload'
  | 'results'
  | 'voice'
  | 'notice'
  | 'history'
  | 'settings';

export interface ExtractionResult {
  readable: boolean;
  confidence: ConfidenceLevel;
  category: SignCategory;
  originalText: string;
  detectedLines: string[];
  arrows: string[];
  symbols: string[];
  blurOrQualityIssue: string;
  visionProvider: string;
}

export interface ScanAnalysisResponse {
  extraction: ExtractionResult;
  instructionEn: string;
  instructionTranslated: string;
  targetLanguage: LanguageCode;
  safetyNote: string;
  isUnclear: boolean;
  providers: {
    vision: string;
    interpretation: string;
    translation: string;
  };
  warnings: string[];
}

export interface NoticeAnalysisResponse {
  readable: boolean;
  confidence: ConfidenceLevel;
  rawText: string;
  title: string;
  keyPoints: string[];
  summaryEn: string;
  summaryTranslated: string;
  targetLanguage: LanguageCode;
  safetyNote: string;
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
  speechRate: number;
  autoSpeak: boolean;
  highContrast: boolean;
  largeText: boolean;
  saveHistoryConsent: boolean;
}

export interface BackendCapabilities {
  geminiVisionConfigured: boolean;
  sarvamConfigured: boolean;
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
    | 'navigate_history'
    | 'navigate_settings'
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
