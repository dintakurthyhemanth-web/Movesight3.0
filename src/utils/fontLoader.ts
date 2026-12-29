export interface ScriptFontSpec {
  scriptKey: string;
  googleFontsHref: string | null;
  dir: 'ltr' | 'rtl';
  sansStack: string;
  serifStack: string;
}

const SCRIPT_FONT_SPECS: Record<string, ScriptFontSpec> = {
  latin: {
    scriptKey: 'latin',
    googleFontsHref: null,
    dir: 'ltr',
    sansStack: '"Noto Sans", system-ui, -apple-system, sans-serif',
    serifStack: '"Noto Serif", Georgia, serif',
  },
  devanagari: {
    scriptKey: 'devanagari',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600&family=Noto+Serif+Devanagari:wght@600&display=swap',
    dir: 'ltr',
    sansStack: '"Noto Sans", "Noto Sans Devanagari", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Serif Devanagari", Georgia, serif',
  },
  telugu: {
    scriptKey: 'telugu',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;600&family=Noto+Serif+Telugu:wght@600&display=swap',
    dir: 'ltr',
    sansStack: '"Noto Sans", "Noto Sans Telugu", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Serif Telugu", Georgia, serif',
  },
  tamil: {
    scriptKey: 'tamil',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600&family=Noto+Serif+Tamil:wght@600&display=swap',
    dir: 'ltr',
    sansStack: '"Noto Sans", "Noto Sans Tamil", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Serif Tamil", Georgia, serif',
  },
  kannada: {
    scriptKey: 'kannada',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Kannada:wght@400;600&family=Noto+Serif+Kannada:wght@600&display=swap',
    dir: 'ltr',
    sansStack: '"Noto Sans", "Noto Sans Kannada", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Serif Kannada", Georgia, serif',
  },
  malayalam: {
    scriptKey: 'malayalam',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Malayalam:wght@400;600&family=Noto+Serif+Malayalam:wght@600&display=swap',
    dir: 'ltr',
    sansStack: '"Noto Sans", "Noto Sans Malayalam", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Serif Malayalam", Georgia, serif',
  },
  bengali: {
    scriptKey: 'bengali',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600&family=Noto+Serif+Bengali:wght@600&display=swap',
    dir: 'ltr',
    sansStack: '"Noto Sans", "Noto Sans Bengali", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Serif Bengali", Georgia, serif',
  },
  gujarati: {
    scriptKey: 'gujarati',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;600&family=Noto+Serif+Gujarati:wght@600&display=swap',
    dir: 'ltr',
    sansStack: '"Noto Sans", "Noto Sans Gujarati", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Serif Gujarati", Georgia, serif',
  },
  gurmukhi: {
    scriptKey: 'gurmukhi',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Gurmukhi:wght@400;600&family=Noto+Serif+Gurmukhi:wght@600&display=swap',
    dir: 'ltr',
    sansStack: '"Noto Sans", "Noto Sans Gurmukhi", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Serif Gurmukhi", Georgia, serif',
  },
  odia: {
    scriptKey: 'odia',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Oriya:wght@400;600&family=Noto+Serif+Oriya:wght@600&display=swap',
    dir: 'ltr',
    sansStack: '"Noto Sans", "Noto Sans Oriya", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Serif Oriya", Georgia, serif',
  },
  arabic: {
    scriptKey: 'arabic',
    googleFontsHref:
      'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600&family=Noto+Sans+Arabic:wght@400;600&display=swap',
    dir: 'rtl',
    sansStack: '"Noto Sans", "Noto Nastaliq Urdu", "Noto Sans Arabic", system-ui, sans-serif',
    serifStack: '"Noto Serif", "Noto Nastaliq Urdu", "Noto Sans Arabic", Georgia, serif',
  },
};

const LANG_TO_SCRIPT_KEY: Record<string, string> = {
  'en-IN': 'latin',
  'hi-IN': 'devanagari',
  'mr-IN': 'devanagari',
  'sa-IN': 'devanagari',
  'ne-IN': 'devanagari',
  'kok-IN': 'devanagari',
  'mai-IN': 'devanagari',
  'brx-IN': 'devanagari',
  'doi-IN': 'devanagari',
  'te-IN': 'telugu',
  'ta-IN': 'tamil',
  'kn-IN': 'kannada',
  'ml-IN': 'malayalam',
  'bn-IN': 'bengali',
  'as-IN': 'bengali',
  'mni-IN': 'bengali',
  'gu-IN': 'gujarati',
  'pa-IN': 'gurmukhi',
  'od-IN': 'odia',
  'or-IN': 'odia',
  'ur-IN': 'arabic',
  'ks-IN': 'arabic',
  'sd-IN': 'arabic',
};

export function getScriptFontConfig(languageCode: string): ScriptFontSpec {
  const scriptKey = LANG_TO_SCRIPT_KEY[languageCode] ?? 'latin';
  return SCRIPT_FONT_SPECS[scriptKey] ?? SCRIPT_FONT_SPECS.latin;
}

export function getLanguageDirection(languageCode: string): 'ltr' | 'rtl' {
  return getScriptFontConfig(languageCode).dir;
}

/**
 * Dynamically loads the Google Fonts Noto stylesheet for the active script
 * only when that script is selected, and keeps <html lang> and <html dir> in sync.
 */
export function applyDocumentLanguageAndFont(languageCode: string): ScriptFontSpec {
  const spec = getScriptFontConfig(languageCode);

  if (typeof document !== 'undefined') {
    document.documentElement.lang = languageCode;
    document.documentElement.dir = spec.dir;

    if (spec.googleFontsHref) {
      const existing = document.head.querySelector(`link[data-ms-script="${spec.scriptKey}"]`);
      if (!existing) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = spec.googleFontsHref;
        link.setAttribute('data-ms-script', spec.scriptKey);
        document.head.appendChild(link);
      }
    }
  }

  return spec;
}
