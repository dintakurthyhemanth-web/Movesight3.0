import type { SignCategory } from '../types/movesight.ts';

export interface TransitSymbolEntry {
  id: string;
  label: string;
  category: SignCategory;
  keywords: string[];
  meaning: string;
  commuterAction: string;
  safetyReminder: string;
  iconKey:
    | 'exit'
    | 'emergency_exit'
    | 'platform'
    | 'stairs'
    | 'lift'
    | 'restroom'
    | 'warning'
    | 'stop'
    | 'escalator'
    | 'tactile'
    | 'help'
    | 'ticket'
    | 'wheelchair';
}

/**
 * Verified Indian Railway & Metro terminology and symbol meanings.
 * Used for retrieval-augmented context inside Sarvam 105B and the Smart Symbol Explainer.
 * Grounded purely in public transit accessibility conventions — never fabricates live locations.
 */
export const TRANSIT_KNOWLEDGE_BASE: readonly TransitSymbolEntry[] = [
  {
    id: 'exit',
    label: 'Exit',
    category: 'exit',
    keywords: ['exit', 'way out', 'bahar', 'nikas', 'running person green', 'out'],
    meaning: 'Marks a general route leading out of the station concourse or platform toward street exits.',
    commuterAction: 'Follow the accompanying arrow direction only after confirming clear floor path.',
    safetyReminder: 'Confirm the exact exit gate number using station announcements or staff.',
    iconKey: 'exit',
  },
  {
    id: 'entry',
    label: 'Entry / Entrance',
    category: 'entrance',
    keywords: ['entry', 'entrance', 'pravesh', 'way in', 'gate in'],
    meaning: 'Marks an authorised entrance leading into the station concourse, ticket hall, or platform.',
    commuterAction: 'Follow the accompanying arrow or tactile path toward the entry gate.',
    safetyReminder: 'Verify ticket barriers or baggage check points ahead with your cane.',
    iconKey: 'exit',
  },
  {
    id: 'emergency-exit',
    label: 'Emergency Exit',
    category: 'exit',
    keywords: ['emergency exit', 'fire exit', 'evacuation', 'emergency'],
    meaning: 'Green illuminated safety sign marking an emergency evacuation route or door.',
    commuterAction: 'Use primarily during emergencies or when instructed by station personnel.',
    safetyReminder: 'In an emergency, follow staff guidance and station public address instructions.',
    iconKey: 'emergency_exit',
  },
  {
    id: 'platform',
    label: 'Platform Direction',
    category: 'platform',
    keywords: ['platform', 'pf', 'pf.', 'track', 'boarding', 'coach'],
    meaning: 'Indicates the boarding platform number and direction toward arriving or departing trains.',
    commuterAction: 'Note the platform number and arrow direction, and listen for coach position announcements.',
    safetyReminder: 'Stay behind the yellow tactile warning strip until the train comes to a complete stop.',
    iconKey: 'platform',
  },
  {
    id: 'stairs',
    label: 'Stairs',
    category: 'direction',
    keywords: ['stairs', 'staircase', 'foot over bridge', 'fob', 'steps', 'subways'],
    meaning: 'Indicates steps leading up or down to a foot-over-bridge, subway, or another concourse level.',
    commuterAction: 'Slow down near stair landings and locate the handrail with your cane before stepping.',
    safetyReminder: 'Check whether a lift is nearby if carrying luggage or preferring step-free access.',
    iconKey: 'stairs',
  },
  {
    id: 'lift',
    label: 'Lift / Elevator',
    category: 'direction',
    keywords: ['lift', 'elevator', 'accessible lift'],
    meaning: 'Marks a step-free elevator connecting platforms, concourses, or street-level gates.',
    commuterAction: 'Listen for arrival chimes and check tactile/braille buttons beside the door frame.',
    safetyReminder: 'Wait clear of closing doors and confirm the destination floor announcement.',
    iconKey: 'lift',
  },
  {
    id: 'escalator',
    label: 'Escalator',
    category: 'direction',
    keywords: ['escalator', 'moving stairs'],
    meaning: 'Indicates powered moving stairs between station levels.',
    commuterAction: 'Verify the travel direction before boarding, or use the lift or standard stairs if unsure.',
    safetyReminder: 'Guide dogs should generally not ride escalators—use the lift or fixed stairs instead.',
    iconKey: 'escalator',
  },
  {
    id: 'restroom',
    label: 'Restroom / Toilet',
    category: 'general',
    keywords: ['toilet', 'restroom', 'wc', 'washroom', 'divyangjan toilet', 'accessible toilet'],
    meaning: 'Marks public washroom facilities inside the station, often with separate accessible stalls.',
    commuterAction: 'Check the sign arrow and ask nearby staff if you need the accessible Divyangjan restroom.',
    safetyReminder: 'Watch for wet floors near washroom entrances.',
    iconKey: 'restroom',
  },
  {
    id: 'warning',
    label: 'Warning / Mind the Gap',
    category: 'warning',
    keywords: ['warning', 'caution', 'mind the gap', 'danger', 'high voltage', 'exclamation', 'triangle'],
    meaning: 'Yellow/amber triangle or caution board highlighting a physical or electrical hazard nearby.',
    commuterAction: 'Pause, slow down, and check your immediate surroundings before stepping forward.',
    safetyReminder: 'Verify the hazard with your cane, guide dog, tactile paving, or station staff.',
    iconKey: 'warning',
  },
  {
    id: 'stop',
    label: 'Stop / No Entry',
    category: 'stop',
    keywords: ['stop', 'no entry', 'do not cross', 'track crossing'],
    meaning: 'Prohibits entry or crossing into an unsafe or active railway track zone.',
    commuterAction: 'Stop immediately and do not proceed past this barrier or sign.',
    safetyReminder: 'Turn around or ask official station staff for the authorised safe route.',
    iconKey: 'stop',
  },
  {
    id: 'restricted-area',
    label: 'Restricted Area / Staff Only',
    category: 'stop',
    keywords: ['restricted', 'restricted area', 'staff only', 'authorised personnel', 'no admission'],
    meaning: 'Marks an operational or staff-only area closed to general passengers.',
    commuterAction: 'Do not enter this doorway or corridor.',
    safetyReminder: 'Ask station staff if you need help locating passenger platforms or gates.',
    iconKey: 'stop',
  },
  {
    id: 'tactile',
    label: 'Tactile Guiding Paving',
    category: 'direction',
    keywords: ['tactile', 'yellow strip', 'guiding block', 'blister paving'],
    meaning: 'Raised ribbed strips guide straight walking paths; raised dots warn of platform edges, stairs, or turns.',
    commuterAction: 'Use ribbed lines for guidance and stop to orient whenever the surface changes to raised dots.',
    safetyReminder: 'Do not walk between the raised-dot warning strip and the railway track edge.',
    iconKey: 'tactile',
  },
  {
    id: 'wheelchair',
    label: 'Accessible Route / Priority',
    category: 'direction',
    keywords: ['wheelchair', 'divyangjan', 'accessible', 'ramp', 'priority'],
    meaning: 'Indicates step-free ramps, reserved boarding zones, priority seating, or accessible entrances.',
    commuterAction: 'Follow the accessible route indicator for ramps or level boarding doors.',
    safetyReminder: 'Station staff can arrange ramp assistance upon request at the help point.',
    iconKey: 'wheelchair',
  },
  {
    id: 'ticket',
    label: 'Ticket Counter / UTS',
    category: 'general',
    keywords: ['ticket', 'uts', 'booking', 'fare', 'token', 'smart card', 'recharge'],
    meaning: 'Indicates ticket booking windows, smart-card counters, or token vending areas.',
    commuterAction: 'Listen for queue indicators or ask at the counter for priority accessibility assistance.',
    safetyReminder: 'Keep personal belongings secure in busy concourse ticket queues.',
    iconKey: 'ticket',
  },
  {
    id: 'help',
    label: 'Help Point / Enquiry',
    category: 'general',
    keywords: ['help', 'enquiry', 'information', 'assistance', 'may i help you', 'sos'],
    meaning: 'Marks a station staff enquiry desk or emergency passenger assistance intercom.',
    commuterAction: 'Ask staff here to confirm live train delays, coach order, or escort assistance.',
    safetyReminder: 'Always prefer verified station staff advice when schedules change.',
    iconKey: 'help',
  },
];

const SINGLE_CONCEPT_CATEGORY_DEFAULT: Partial<Record<SignCategory, string>> = {
  platform: 'platform',
  warning: 'warning',
  stop: 'stop',
  exit: 'exit',
};

/**
 * Lightweight deterministic keyword retrieval returning up to 3 verified
 * railway/metro knowledge entries relevant to an extracted sign or question.
 */
export function retrieveTransitKnowledge(params: {
  text: string;
  category?: SignCategory;
  symbols?: readonly string[];
  limit?: number;
}): TransitSymbolEntry[] {
  const maxItems = params.limit ?? 3;
  const corpus = [params.text, ...(params.symbols ?? [])]
    .join(' ')
    .toLowerCase();

  const scored = TRANSIT_KNOWLEDGE_BASE.map((entry) => {
    let keywordScore = 0;
    for (const kw of entry.keywords) {
      if (corpus.includes(kw)) keywordScore += 3;
    }
    if (corpus.includes(entry.label.toLowerCase())) keywordScore += 4;

    const categoryMatches =
      Boolean(params.category && entry.category === params.category) &&
      (keywordScore > 0 || SINGLE_CONCEPT_CATEGORY_DEFAULT[params.category!] === entry.id);

    const score = keywordScore + (categoryMatches ? 2 : 0);
    return { entry, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, maxItems).map((item) => item.entry);
}

export function formatKnowledgeContext(entries: readonly TransitSymbolEntry[]): string {
  if (entries.length === 0) return '';
  return entries
    .map(
      (e) =>
        `${e.label}: ${e.meaning} Action: ${e.commuterAction} Safety: ${e.safetyReminder}`
    )
    .join('\n');
}
