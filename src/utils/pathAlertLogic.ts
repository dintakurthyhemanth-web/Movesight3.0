import type {
  ConfidenceLevel,
  LanguageCode,
  PathHazardCategory,
  PathHazardItem,
  PathHazardPosition,
  PathHazardUrgency,
} from '../types/movesight.ts';

export const PATH_ALERT_REPEAT_COOLDOWN_MS = 5000;

export const PATH_ALERT_START_REMINDER_EN =
  'Path Alert active. Keep using your cane or guide dog.';

export const PATH_ALERT_STOP_REMINDER_EN =
  'Path Alert stopped. Continue using your cane.';

export const PATH_ALERT_CANE_SAFETY_RULE =
  'Keep using your white cane or guide dog. MoveSight never guarantees a clear path and camera frames are never saved.';

const CRITICAL_DROP_OR_VEHICLE_TERMS = [
  'open drain',
  'drain',
  'manhole',
  'hole',
  'pothole',
  'drop-off',
  'drop off',
  'pit',
  'excavation',
  'trench',
  'parked vehicle',
  'vehicle',
  'car',
  'truck',
  'bus',
  'motorcycle',
  'scooter',
  'auto-rickshaw',
  'auto rickshaw',
  'bicycle',
];

const HIGH_URGENCY_SURFACE_TERMS = [
  ...CRITICAL_DROP_OR_VEHICLE_TERMS,
  'stairs',
  'step',
  'steps',
];

const SURFACE_TERMS = [
  'pothole',
  'broken road',
  'uneven road',
  'cracked pavement',
  'open drain',
  'drain',
  'manhole',
  'drop-off',
  'drop off',
  'step',
  'steps',
  'stairs',
  'kerb',
  'curb',
  'water',
  'puddle',
  'mud',
  'loose gravel',
  'gravel',
];

const SLIP_TRIP_TERMS = [
  'banana peel',
  'litter',
  'trash',
  'garbage',
  'plastic',
  'stone',
  'stones',
  'rock',
  'rocks',
  'wire',
  'wires',
  'cable',
  'cord',
  'hose',
  'rope',
];

const KNOWN_OBSTACLE_TERMS = [
  'pole',
  'pillar',
  'post',
  'bollard',
  'barrier',
  'barricade',
  'cone',
  'parked vehicle',
  'vehicle',
  'car',
  'bike',
  'scooter',
  'animal',
  'dog',
  'cow',
  'cat',
  'person',
  'people',
  'pedestrian',
  'crowd',
  'low branch',
  'branch',
  'tree',
  'signboard',
  'obstacle',
];

export function normalizeHazardPosition(raw: string | undefined): PathHazardPosition {
  const val = (raw ?? '').toLowerCase().trim();
  if (val === 'left' || val.includes('left')) return 'left';
  if (val === 'right' || val.includes('right')) return 'right';
  return 'centre';
}

export function normalizeHazardCategory(
  hazardType: string,
  rawCategory?: string
): PathHazardCategory {
  const lowType = hazardType.toLowerCase();
  if (SURFACE_TERMS.some((term) => lowType.includes(term))) return 'surface';
  if (SLIP_TRIP_TERMS.some((term) => lowType.includes(term))) return 'slip_trip';
  if (KNOWN_OBSTACLE_TERMS.some((term) => lowType.includes(term))) return 'obstacle';

  const cat = (rawCategory ?? '').toLowerCase().trim();
  if (cat === 'surface') return 'surface';
  if (cat === 'slip_trip') return 'slip_trip';
  return 'obstacle';
}

export function normalizeHazardType(rawType: string | undefined): string {
  const cleaned = (rawType ?? '')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return 'obstacle';

  if (cleaned.includes('open drain') || cleaned.includes('gutter')) return 'open drain';
  if (cleaned.includes('manhole')) return 'manhole';
  if (cleaned.includes('pothole')) return 'pothole';
  if (cleaned.includes('drop off') || cleaned.includes('ledge') || cleaned.includes('pit')) {
    return 'drop-off';
  }
  if (
    cleaned.includes('broken road') ||
    cleaned.includes('broken pavement') ||
    cleaned.includes('cracked road') ||
    cleaned.includes('cracked pavement') ||
    cleaned.includes('cracked sidewalk') ||
    cleaned.includes('damaged road') ||
    cleaned.includes('damaged pavement')
  ) {
    return 'broken road';
  }
  if (cleaned.includes('uneven')) return 'uneven road';
  if (cleaned.includes('stair') || cleaned.includes('steps') || cleaned === 'step') return 'steps';
  if (cleaned.includes('kerb') || cleaned.includes('curb')) return 'kerb';
  if (cleaned.includes('water') || cleaned.includes('puddle') || cleaned.includes('wet floor')) {
    return 'water';
  }
  if (cleaned.includes('mud')) return 'mud';
  if (cleaned.includes('gravel')) return 'loose gravel';

  if (cleaned.includes('banana')) return 'banana peel';
  if (cleaned.includes('wire') || cleaned.includes('cable') || cleaned.includes('cord') || cleaned.includes('hose')) {
    return 'wires';
  }
  if (cleaned.includes('stone') || cleaned.includes('pebble') || cleaned.includes('rock')) {
    return 'stones';
  }
  if (
    cleaned.includes('litter') ||
    cleaned.includes('trash') ||
    cleaned.includes('garbage') ||
    cleaned.includes('debris') ||
    cleaned.includes('wrapper')
  ) {
    return 'litter';
  }

  if (cleaned.includes('parked') || cleaned.includes('car') || cleaned.includes('vehicle') || cleaned.includes('scooter') || cleaned.includes('motorcycle') || cleaned.includes('truck') || cleaned.includes('bus')) {
    return 'parked vehicle';
  }
  if (cleaned.includes('low branch') || cleaned.includes('branch')) return 'low branch';
  if (
    cleaned.includes('pole') ||
    cleaned.includes('bollard') ||
    cleaned.includes('pillar') ||
    cleaned.includes('hydrant') ||
    /\bpost\b/.test(cleaned)
  ) {
    return 'pole';
  }
  if (
    cleaned.includes('barrier') ||
    cleaned.includes('barricade') ||
    cleaned.includes('cone') ||
    cleaned.includes('guardrail') ||
    cleaned.includes('fence')
  ) {
    return 'barrier';
  }
  if (cleaned.includes('dog') || cleaned.includes('cow') || cleaned.includes('animal')) {
    return 'animal';
  }
  if (cleaned.includes('people') || cleaned.includes('person') || cleaned.includes('pedestrian')) {
    return 'people';
  }

  if (
    SURFACE_TERMS.some((term) => cleaned.includes(term)) ||
    SLIP_TRIP_TERMS.some((term) => cleaned.includes(term))
  ) {
    return cleaned.slice(0, 40);
  }

  // Anything else blocking the path must be reported as "obstacle"
  return 'obstacle';
}

export function isCriticalDropOrVehicleHazard(hazardType: string): boolean {
  const low = hazardType.toLowerCase();
  return CRITICAL_DROP_OR_VEHICLE_TERMS.some((term) => low.includes(term));
}

export function normalizeHazardUrgency(
  hazardType: string,
  rawUrgency?: string
): PathHazardUrgency {
  const low = hazardType.toLowerCase();
  if (HIGH_URGENCY_SURFACE_TERMS.some((term) => low.includes(term))) {
    return 'high';
  }
  return (rawUrgency ?? '').toLowerCase().trim() === 'high' ? 'high' : 'medium';
}

export function normalizeHazardConfidence(raw?: string): ConfidenceLevel {
  const val = (raw ?? '').toLowerCase().trim();
  if (val === 'high') return 'high';
  if (val === 'medium') return 'medium';
  return 'low';
}

export function rankHazardPriority(item: PathHazardItem): number {
  let score = 0;
  // Tier 1: open drains, holes, drop-offs, vehicles ALWAYS come first
  if (isCriticalDropOrVehicleHazard(item.hazardType)) score += 2000;
  // Tier 2: high urgency before medium
  if (item.urgency === 'high') score += 200;
  // Tier 3: centre corridor before left/right edges
  if (item.position === 'centre') score += 40;
  // Tier 4: confidence tie-breaker
  if (item.confidence === 'high') score += 15;
  else if (item.confidence === 'medium') score += 5;
  // Tier 5: slip/trip or surface before generic obstacle
  if (item.category === 'surface') score += 3;
  else if (item.category === 'slip_trip') score += 2;
  return score;
}

export function sanitizeAndPrioritizeHazards(
  rawItems: ReadonlyArray<{
    hazardType?: string;
    category?: string;
    position?: string;
    urgency?: string;
    confidence?: string;
  }>
): PathHazardItem[] {
  const normalized: PathHazardItem[] = rawItems
    .map((raw) => {
      const hazardType = normalizeHazardType(raw.hazardType);
      const category = normalizeHazardCategory(hazardType, raw.category);
      const position = normalizeHazardPosition(raw.position);
      const urgency = normalizeHazardUrgency(hazardType, raw.urgency);
      const confidence = normalizeHazardConfidence(raw.confidence);
      return {
        hazardType,
        category,
        position,
        urgency,
        confidence,
      };
    })
    .filter((item, idx, arr) => {
      const key = `${item.hazardType}:${item.position}`;
      return arr.findIndex((other) => `${other.hazardType}:${other.position}` === key) === idx;
    });

  normalized.sort((a, b) => rankHazardPriority(b) - rankHazardPriority(a));
  return normalized.slice(0, 8);
}

function capitalizeHazardPhrase(phrase: string): string {
  if (!phrase) return 'Obstacle';
  return phrase.charAt(0).toUpperCase() + phrase.slice(1);
}

export function buildPathAlertSentenceEn(params: {
  primaryHazard: PathHazardItem | null;
  unclear: boolean;
}): string {
  if (params.unclear) {
    return 'Possible obstacle ahead.';
  }
  if (!params.primaryHazard) {
    // Never say the path is clear; return empty speech when no hazard detected in a sharp frame.
    return '';
  }
  if (params.primaryHazard.confidence === 'low') {
    return 'Possible obstacle ahead.';
  }
  const label = capitalizeHazardPhrase(params.primaryHazard.hazardType);
  return `Caution. ${label} ahead, ${params.primaryHazard.position}.`;
}

export function buildAlertDedupKey(params: {
  primaryHazard: PathHazardItem | null;
  unclear: boolean;
}): string {
  if (params.unclear || params.primaryHazard?.confidence === 'low') {
    return 'unclear:possible_obstacle';
  }
  if (!params.primaryHazard) return '';
  return `${params.primaryHazard.hazardType}:${params.primaryHazard.position}`;
}

export function shouldSuppressRepeatedAlert(params: {
  alertKey: string;
  nowMs: number;
  lastSpokenKey: string;
  lastSpokenAtMs: number;
  cooldownMs?: number;
}): boolean {
  if (!params.alertKey) return true;
  const cooldown = params.cooldownMs ?? PATH_ALERT_REPEAT_COOLDOWN_MS;
  if (params.alertKey !== params.lastSpokenKey) return false;
  return params.nowMs - params.lastSpokenAtMs < cooldown;
}

export const LOCALIZED_PATH_ALERT_PROMPTS: Record<
  LanguageCode,
  { startReminder: string; stopReminder: string; possibleObstacle: string }
> = {
  'en-IN': {
    startReminder: PATH_ALERT_START_REMINDER_EN,
    stopReminder: PATH_ALERT_STOP_REMINDER_EN,
    possibleObstacle: 'Possible obstacle ahead.',
  },
  'hi-IN': {
    startReminder: 'पाथ अलर्ट सक्रिय है। अपनी छड़ी या गाइड डॉग का उपयोग जारी रखें।',
    stopReminder: 'पाथ अलर्ट बंद हो गया है। अपनी छड़ी का उपयोग जारी रखें।',
    possibleObstacle: 'आगे संभावित बाधा हो सकती है।',
  },
  'te-IN': {
    startReminder: 'పాత్ అలర్ట్ సక్రియంగా ఉంది. దయచేసి మీ కర్రను లేదా గైడ్ డాగ్‌ను ఉపయోగించడం కొనసాగించండి.',
    stopReminder: 'పాత్ అలర్ట్ ఆపివేయబడింది. దయచేసి మీ కర్రను ఉపయోగించడం కొనసాగించండి.',
    possibleObstacle: 'ముందు అడ్డంకి ఉండే అవకాశం ఉంది.',
  },
  'ta-IN': {
    startReminder: 'பாதை எச்சரிக்கை இயக்கப்பட்டது. உங்கள் ஊன்றுகோலை தொடர்ந்து பயன்படுத்தவும்.',
    stopReminder: 'பாதை எச்சரிக்கை நிறுத்தப்பட்டது. உங்கள் ஊன்றுகோலை தொடர்ந்து பயன்படுத்தவும்.',
    possibleObstacle: 'முன்னால் தடை இருக்கலாம்.',
  },
  'kn-IN': {
    startReminder: 'ಪಾತ್ ಅಲರ್ಟ್ ಸಕ್ರಿಯವಾಗಿದೆ. ನಿಮ್ಮ ಕೋಲನ್ನು ಬಳಸುವುದನ್ನು ಮುಂದುವರಿಸಿ.',
    stopReminder: 'ಪಾತ್ ಅಲರ್ಟ್ ನಿಲ್ಲಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ಕೋಲನ್ನು ಬಳಸುವುದನ್ನು ಮುಂದುವರಿಸಿ.',
    possibleObstacle: 'ಮುಂದೆ ಅಡಚಣೆ ಇರಬಹುದು.',
  },
  'ml-IN': {
    startReminder: 'പാത്ത് അലർട്ട് സജീവമാണ്. നിങ്ങളുടെ വടി ഉപയോഗിക്കുന്നത് തുടരുക.',
    stopReminder: 'പാത്ത് അലർട്ട് നിർത്തി. നിങ്ങളുടെ വടി ഉപയോഗിക്കുന്നത് തുടരുക.',
    possibleObstacle: 'മുന്നിൽ തടസ്സമുണ്ടാകാൻ സാധ്യതയുണ്ട്.',
  },
  'bn-IN': {
    startReminder: 'পাথ অ্যালার্ট চালু হয়েছে। আপনার ছড়ি ব্যবহার চালিয়ে যান।',
    stopReminder: 'পাথ অ্যালার্ট বন্ধ হয়েছে। আপনার ছড়ি ব্যবহার চালিয়ে যান।',
    possibleObstacle: 'সামনে বাধা থাকতে পারে।',
  },
  'mr-IN': {
    startReminder: 'पाथ अलर्ट सुरू आहे. कृपया तुमची काठी वापरणे सुरू ठेवा.',
    stopReminder: 'पाथ अलर्ट थांबवला आहे. कृपया तुमची काठी वापरणे सुरू ठेवा.',
    possibleObstacle: 'पुढे संभाव्य अडथळा असू शकतो.',
  },
};

const LOCALIZED_HAZARD_NAMES: Record<LanguageCode, Record<string, string>> = {
  'en-IN': {
    pothole: 'Pothole',
    'broken road': 'Broken road',
    'uneven road': 'Uneven road',
    'open drain': 'Open drain',
    manhole: 'Manhole',
    'drop-off': 'Drop-off',
    steps: 'Steps',
    kerb: 'Kerb',
    water: 'Water',
    mud: 'Mud',
    'loose gravel': 'Loose gravel',
    'banana peel': 'Banana peel',
    litter: 'Litter',
    stones: 'Stones',
    wires: 'Wires',
    pole: 'Pole',
    barrier: 'Barrier',
    'parked vehicle': 'Parked vehicle',
    animal: 'Animal',
    people: 'People',
    'low branch': 'Low branch',
    obstacle: 'Obstacle',
  },
  'hi-IN': {
    pothole: 'गड्ढा',
    'broken road': 'टूटी सड़क',
    'uneven road': 'ऊबड़-खाबड़ रास्ता',
    'open drain': 'खुला नाला',
    manhole: 'मैनहोल',
    'drop-off': 'गहरा किनारा',
    steps: 'सीढ़ियाँ',
    kerb: 'फुटपाथ का किनारा',
    water: 'पानी',
    mud: 'कीचड़',
    'loose gravel': 'फिसलन भरी बजरी',
    'banana peel': 'केले का छिलका',
    litter: 'कचरा',
    stones: 'पत्थर',
    wires: 'तार',
    pole: 'खंभा',
    barrier: 'बैरियर',
    'parked vehicle': 'खड़ा वाहन',
    animal: 'जानवर',
    people: 'लोग',
    'low branch': 'नीची टहनी',
    obstacle: 'बाधा',
  },
  'te-IN': {
    pothole: 'గుంత',
    'broken road': 'విరిగిన రోడ్డు',
    'uneven road': 'ఎగుడుదిగుడు దారి',
    'open drain': 'తెరిచిన డ్రెయిన్',
    manhole: 'మ్యాన్‌హోల్',
    'drop-off': 'లోతైన అంచు',
    steps: 'మెట్లు',
    kerb: 'ఫుట్‌పాత్ అంచు',
    water: 'నీరు',
    mud: 'బురద',
    'loose gravel': 'వదులు కంకర',
    'banana peel': 'అరటిపండు తొక్క',
    litter: 'చెత్త',
    stones: 'రాళ్లు',
    wires: 'తీగలు',
    pole: 'స్తంభం',
    barrier: 'అడ్డుకట్ట',
    'parked vehicle': 'ఆపిన వాహనం',
    animal: 'జంతువు',
    people: 'ప్రజలు',
    'low branch': 'కిందికి ఉన్న కొమ్మ',
    obstacle: 'అడ్డంకి',
  },
  'ta-IN': {
    pothole: 'குழி',
    'broken road': 'உடைந்த சாலை',
    'uneven road': 'சமமற்ற பாதை',
    'open drain': 'திறந்த வடிகால்',
    manhole: 'ஆள்துளைக் குழி',
    'drop-off': 'பள்ளமான விளிம்பு',
    steps: 'படிக்கட்டுகள்',
    kerb: 'நடைபாதை விளிம்பு',
    water: 'தண்ணீர்',
    mud: 'சேறு',
    'loose gravel': 'தளர்ந்த சரளை',
    'banana peel': 'வாழைப்பழத் தோல்',
    litter: 'குப்பை',
    stones: 'கற்கள்',
    wires: 'வயர்கள்',
    pole: 'கம்பம்',
    barrier: 'தடுப்பு',
    'parked vehicle': 'நிறுத்தப்பட்ட வாகனம்',
    animal: 'விலங்கு',
    people: 'மக்கள்',
    'low branch': 'தாழ்வான கிளை',
    obstacle: 'தடை',
  },
  'kn-IN': {
    pothole: 'ಗುಂಡಿ',
    'broken road': 'ಹಾಳಾದ ರಸ್ತೆ',
    'uneven road': 'ಅಸಮ ದಾರಿ',
    'open drain': 'ತೆರೆದ ಚರಂಡಿ',
    manhole: 'ಮ್ಯಾನ್‌ಹೋಲ್',
    'drop-off': 'ಆಳವಾದ ಅಂಚು',
    steps: 'ಮೆಟ್ಟಿಲುಗಳು',
    kerb: 'ಪಾದಚಾರಿ ಅಂಚು',
    water: 'ನೀರು',
    mud: 'ಕೆಸರು',
    'loose gravel': 'ಸಡಿಲ ಜಲ್ಲಿ',
    'banana peel': 'ಬಾಳೆಹಣ್ಣಿನ ಸಿಪ್ಪೆ',
    litter: 'ಕಸ',
    stones: 'ಕಲ್ಲುಗಳು',
    wires: 'ವೈರ್‌ಗಳು',
    pole: 'ಕಂಬ',
    barrier: 'ತಡೆಗೋಡೆ',
    'parked vehicle': 'ನಿಲ್ಲಿಸಿದ ವಾಹನ',
    animal: 'ಪ್ರಾಣಿ',
    people: 'ಜನರು',
    'low branch': 'ಕೆಳಗಿರುವ ಕೊಂಬೆ',
    obstacle: 'ಅಡಚಣೆ',
  },
  'ml-IN': {
    pothole: 'കുഴി',
    'broken road': 'തകർന്ന റോഡ്',
    'uneven road': 'നിരപ്പില്ലാത്ത വഴി',
    'open drain': 'തുറന്ന ഓട',
    manhole: 'മാൻഹോൾ',
    'drop-off': 'താഴ്ചയുള്ള അരിക്',
    steps: 'പടികൾ',
    kerb: 'നടപ്പാതയുടെ അരിക്',
    water: 'വെള്ളം',
    mud: 'ചെളി',
    'loose gravel': 'ഇളകിയ ചരൽ',
    'banana peel': 'വാഴപ്പഴത്തൊലി',
    litter: 'മാലിന്യം',
    stones: 'കല്ലുകൾ',
    wires: 'വയറുകൾ',
    pole: 'തൂൺ',
    barrier: 'തടസ്സം',
    'parked vehicle': 'നിർത്തിയിട്ട വാഹനം',
    animal: 'മൃഗം',
    people: 'ആളുകൾ',
    'low branch': 'താഴ്ന്ന കൊമ്പ്',
    obstacle: 'തടസ്സം',
  },
  'bn-IN': {
    pothole: 'গর্ত',
    'broken road': 'ভাঙা রাস্তা',
    'uneven road': 'অসমান পথ',
    'open drain': 'খোলা ড্রেন',
    manhole: 'ম্যানহোল',
    'drop-off': 'খাড়া ধার',
    steps: 'সিঁড়ি',
    kerb: 'ফুটপাতের ধার',
    water: 'জল',
    mud: 'কাদা',
    'loose gravel': 'আলগা পাথরকুচি',
    'banana peel': 'কলার খোসা',
    litter: 'আবর্জনা',
    stones: 'পাথর',
    wires: 'তার',
    pole: 'খুঁটি',
    barrier: 'বাধা',
    'parked vehicle': 'দাঁড়ানো গাড়ি',
    animal: 'প্রাণী',
    people: 'মানুষ',
    'low branch': 'নিচু ডাল',
    obstacle: 'বাধা',
  },
  'mr-IN': {
    pothole: 'खड्डा',
    'broken road': 'तुटलेला रस्ता',
    'uneven road': 'खडबडीत मार्ग',
    'open drain': 'उघडी गटार',
    manhole: 'मॅनहोल',
    'drop-off': 'खोल कडा',
    steps: 'पायऱ्या',
    kerb: 'फूटपाथची कडा',
    water: 'पाणी',
    mud: 'चिखल',
    'loose gravel': 'सुटलेली खडी',
    'banana peel': 'केळ्याची साल',
    litter: 'कचरा',
    stones: 'दगड',
    wires: 'तारा',
    pole: 'खांब',
    barrier: 'अडथळा',
    'parked vehicle': 'उभे वाहन',
    animal: 'प्राणी',
    people: 'लोक',
    'low branch': 'खाली आलेली फांदी',
    obstacle: 'अडथळा',
  },
};

const LOCALIZED_POSITIONS: Record<LanguageCode, Record<PathHazardPosition, string>> = {
  'en-IN': { left: 'left', centre: 'centre', right: 'right' },
  'hi-IN': { left: 'बाईं ओर', centre: 'बीच में', right: 'दाईं ओर' },
  'te-IN': { left: 'ఎడమ వైపున', centre: 'మధ్యలో', right: 'కుడి వైపున' },
  'ta-IN': { left: 'இடது பக்கம்', centre: 'நடுவில்', right: 'வலது பக்கம்' },
  'kn-IN': { left: 'ಎಡಭಾಗದಲ್ಲಿ', centre: 'ಮಧ್ಯದಲ್ಲಿ', right: 'ಬಲಭಾಗದಲ್ಲಿ' },
  'ml-IN': { left: 'ഇടതുവശത്ത്', centre: 'നടുവിൽ', right: 'വലതുവശത്ത്' },
  'bn-IN': { left: 'বাঁ দিকে', centre: 'মাঝখানে', right: 'ডান দিকে' },
  'mr-IN': { left: 'डाव्या बाजूला', centre: 'मध्ये', right: 'उजव्या बाजूला' },
};

const LOCALIZED_SENTENCE_TEMPLATES: Record<
  LanguageCode,
  (hazardLabel: string, posLabel: string) => string
> = {
  'en-IN': (h, p) => `Caution. ${h} ahead, ${p}.`,
  'hi-IN': (h, p) => `सावधान। सामने ${p} ${h} है।`,
  'te-IN': (h, p) => `జాగ్రత్త. ముందు ${p} ${h} ఉంది.`,
  'ta-IN': (h, p) => `எச்சரிக்கை. முன்னால் ${p} ${h} உள்ளது.`,
  'kn-IN': (h, p) => `ಎಚ್ಚರಿಕೆ. ಮುಂದೆ ${p} ${h} ಇದೆ.`,
  'ml-IN': (h, p) => `ശ്രദ്ധിക്കുക. മുന്നിൽ ${p} ${h} ഉണ്ട്.`,
  'bn-IN': (h, p) => `সাবধান। সামনে ${p} ${h} আছে।`,
  'mr-IN': (h, p) => `सावधान. पुढे ${p} ${h} आहे.`,
};

export function formatLocalizedPathAlertSentence(params: {
  primaryHazard: PathHazardItem | null;
  unclear: boolean;
  language: LanguageCode;
}): string | null {
  if (params.unclear || params.primaryHazard?.confidence === 'low') {
    return LOCALIZED_PATH_ALERT_PROMPTS[params.language].possibleObstacle;
  }
  if (!params.primaryHazard) return '';
  if (params.language === 'en-IN') {
    return buildPathAlertSentenceEn({
      primaryHazard: params.primaryHazard,
      unclear: false,
    });
  }
  const hazardLabel = LOCALIZED_HAZARD_NAMES[params.language]?.[params.primaryHazard.hazardType];
  const posLabel = LOCALIZED_POSITIONS[params.language]?.[params.primaryHazard.position];
  if (!hazardLabel || !posLabel) return null;
  return LOCALIZED_SENTENCE_TEMPLATES[params.language](hazardLabel, posLabel);
}

