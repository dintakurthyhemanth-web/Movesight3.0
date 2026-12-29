import type { LanguageCode } from '../types/movesight.ts';

export interface LocalizedUiStrings {
  tagline: string;
  langCountBadge: string;
  skipToContent: string;
  nav: {
    home: string;
    scan: string;
    notice: string;
    settings: string;
    help: string;
    upload: string;
    history: string;
  };
  home: {
    heading: string;
    subheading: string;
    languageLabel: string;
    scanSignTitle: string;
    scanSignDesc: string;
    readNoticeTitle: string;
    readNoticeDesc: string;
    obstacleTitle: string;
    obstacleDesc: string;
    askTitle: string;
    askDesc: string;
    experimentalBadge: string;
    hearWelcome: string;
    stopVoice: string;
    uploadPhotoLink: string;
    testSamplesLabel: string;
    welcomeScript: string;
  };
  emergency: {
    barLabel: string;
    barHint: string;
    pageTitle: string;
    pageDescription: string;
    phase1NoticeTitle: string;
    phase1NoticeBody: string;
    noFakeAlertRule: string;
    localContactsHeading: string;
    localContactsHint: string;
    contactNameLabel: string;
    contactPhoneLabel: string;
    addContactButton: string;
    removeContact: string;
    noContactsYet: string;
    helplineReferenceTitle: string;
    helplineReferenceBody: string;
    backHome: string;
  };
  safetyModal: {
    title: string;
    subtitle: string;
    caneRule: string;
    uncertaintyRule: string;
    languageLabel: string;
    screenReaderLabel: string;
    screenReaderHelp: string;
    continueButton: string;
    hearSummaryButton: string;
  };
  scan: {
    pageTitle: string;
    pageDescription: string;
    openCamera: string;
    capturePhoto: string;
    retakePhoto: string;
    analyzeImage: string;
    uploadInstead: string;
    closeCamera: string;
    framingHintButton: string;
    framingHintSpoken: string;
    cameraOpeningSpoken: string;
    cameraCapturedSpoken: string;
    cameraDeniedSpoken: string;
    cameraUnavailableSpoken: string;
    offlineSpoken: string;
    analyzingSpoken: string;
    apiErrorSpoken: string;
    qualityBlurrySpoken: string;
    noSignFoundSpoken: string;
  };
  upload: {
    pageTitle: string;
    pageDescription: string;
    selectImage: string;
    analyzeImage: string;
    removeImage: string;
    emptySelectionSpoken: string;
    badFileSpoken: string;
  };
  results: {
    title: string;
    unclearTitle: string;
    unclearBanner: string;
    repeatButton: string;
    readAloudButton: string;
    stopButton: string;
    retakeButton: string;
    translateLabel: string;
    explainAgainButton: string;
    ocrTextHeading: string;
    symbolsHeading: string;
    arrowsHeading: string;
    englishHeading: string;
  };
  notice: {
    pageTitle: string;
    pageDescription: string;
    disclaimerBanner: string;
    chooseFile: string;
    readNotice: string;
    sampleNoticeBtn: string;
    warningsHeading: string;
    noWarningsLabel: string;
    platformTimeDateHeading: string;
    platformLabel: string;
    timeLabel: string;
    dateLabel: string;
    notShownLabel: string;
    simpleExplanationHeading: string;
    fullTextShow: string;
    fullTextHide: string;
    repeatNotice: string;
    readNoticeAloud: string;
    stopButton: string;
  };
  settings: {
    pageTitle: string;
    pageDescription: string;
    languageLabel: string;
    speakerLabel: string;
    speedLabel: string;
    testVoiceBtn: string;
    testVoiceSample: string;
    voiceEnabledLabel: string;
    voiceEnabledDesc: string;
    autoSpeakLabel: string;
    autoSpeakDesc: string;
    screenReaderLabel: string;
    screenReaderDesc: string;
    largeTextLabel: string;
    largeTextDesc: string;
    highContrastLabel: string;
    highContrastDesc: string;
    reducedMotionLabel: string;
    reducedMotionDesc: string;
    consentHistoryLabel: string;
    consentHistoryDesc: string;
  };
}

export const UI_STRINGS: Record<LanguageCode, LocalizedUiStrings> = {
  'en-IN': {
    tagline: 'Voice-first railway & metro guide',
    langCountBadge: 'English · Telugu · Hindi',
    skipToContent: 'Skip to main content',
    nav: {
      home: 'Home',
      scan: 'Scan Sign',
      notice: 'Notice',
      settings: 'Settings',
      help: 'Help',
      upload: 'Upload',
      history: 'History',
    },
    home: {
      heading: 'What would you like to hear?',
      subheading:
        'MoveSight turns railway and metro signs, boards, and notices into calm spoken guidance. Always use your white cane, guide dog, or station staff.',
      languageLabel: 'Spoken language',
      scanSignTitle: 'Scan Sign',
      scanSignDesc: 'Point camera or upload a sign photo to hear text, symbols, and arrows.',
      readNoticeTitle: 'Read Notice',
      readNoticeDesc: 'Read printed station circulars, platform changes, and delay boards.',
      obstacleTitle: 'Obstacle Awareness',
      obstacleDesc: 'Experimental walking-path check for drops, steps, and blockers.',
      askTitle: 'Ask MoveSight',
      askDesc: 'Ask a spoken follow-up question about what was read.',
      experimentalBadge: 'Experimental',
      hearWelcome: 'Hear welcome guide',
      stopVoice: 'Stop voice',
      uploadPhotoLink: 'Upload sign photo instead',
      testSamplesLabel: 'Or test with real sample station photos',
      welcomeScript:
        'Welcome to MoveSight. Choose Scan Sign, Read Notice, Obstacle Awareness, or Ask MoveSight. MoveSight supports your white cane or guide dog and never replaces station staff.',
    },
    emergency: {
      barLabel: 'Emergency',
      barHint: 'Safety & trusted contacts',
      pageTitle: 'Emergency Support',
      pageDescription:
        'Keep trusted contacts ready on your device. MoveSight never claims an emergency call or message was sent unless you confirm it.',
      phase1NoticeTitle: 'Honest Phase 1 status',
      phase1NoticeBody:
        'One-tap calling and automatic location SMS are not live yet (planned for Phase 2). You can save trusted contact numbers on this phone now so they are ready.',
      noFakeAlertRule:
        'Safety rule: MoveSight will never say a call, message, or alert was sent automatically.',
      localContactsHeading: 'Trusted contacts saved on this device',
      localContactsHint:
        'Stored privately on this phone only. Not uploaded to any server.',
      contactNameLabel: 'Contact name',
      contactPhoneLabel: 'Phone number',
      addContactButton: 'Save Contact on Device',
      removeContact: 'Remove',
      noContactsYet: 'No trusted contacts saved on this device yet.',
      helplineReferenceTitle: 'Official Indian Railway Helpline (dial on your phone)',
      helplineReferenceBody:
        'Railway Helpline: 139 · Emergency Helpline: 112. Open your phone dialer or ask nearby railway staff to assist immediately.',
      backHome: 'Back to Home',
    },
    safetyModal: {
      title: 'Before you begin',
      subtitle: 'Safety and voice preferences',
      caneRule:
        'MoveSight supplements a white cane, guide dog, or human help. It never replaces your cane, official announcements, or station staff, and will ask for a new photo whenever unsure.',
      uncertaintyRule:
        'Silence never means a path is clear. Automated reading can miss objects, glare, or sudden platform changes.',
      languageLabel: 'Choose your language',
      screenReaderLabel: 'Screen Reader Mode (TalkBack / VoiceOver)',
      screenReaderHelp:
        'Turn this ON if you use TalkBack or VoiceOver so MoveSight waits until you tap Read Aloud instead of talking over your screen reader.',
      continueButton: 'I understand — Open MoveSight',
      hearSummaryButton: 'Hear safety summary',
    },
    scan: {
      pageTitle: 'Scan Sign',
      pageDescription:
        'Hold your phone upright at chest height facing the sign, or upload a photo.',
      openCamera: 'Open Camera',
      capturePhoto: 'Capture Photo',
      retakePhoto: 'Retake Photo',
      analyzeImage: 'Read Sign Now',
      uploadInstead: 'Upload Photo',
      closeCamera: 'Close Camera',
      framingHintButton: 'Hear Framing Guide',
      framingHintSpoken:
        'Hold your phone upright at chest level facing the board. Keep steady and tap Capture Photo. If glare or blur makes it unclear, MoveSight will ask for another photo.',
      cameraOpeningSpoken:
        'Camera ready. Point steadily toward the sign and tap Capture Photo.',
      cameraCapturedSpoken: 'Photo captured. Tap Read Sign Now to hear the sign.',
      cameraDeniedSpoken:
        'Camera permission was denied. Please allow camera access in browser settings, or tap Upload Photo.',
      cameraUnavailableSpoken:
        'Live camera is not available on this device. Please tap Upload Photo to choose an image.',
      offlineSpoken:
        'You appear to be offline. Connect to the internet to read signs and hear voice.',
      analyzingSpoken: 'Reading the sign now. Please wait.',
      apiErrorSpoken:
        'Could not read the sign right now due to a connection or service error. Please try again.',
      qualityBlurrySpoken:
        'The photo looks blurry or dark. Please hold steady in better light and capture another photo.',
      noSignFoundSpoken:
        'No readable railway or metro sign was found in this photo. Please point closer to the sign and capture again.',
    },
    upload: {
      pageTitle: 'Upload Sign Photo',
      pageDescription:
        'Choose a JPG, PNG, or WebP photo of any railway or metro sign (up to 8 MB).',
      selectImage: 'Choose Photo',
      analyzeImage: 'Read Sign Now',
      removeImage: 'Remove Photo',
      emptySelectionSpoken: 'No photo selected yet. Please choose a photo first.',
      badFileSpoken: 'Unsupported or oversized image. Please choose a JPG, PNG, or WebP photo under 8 MB.',
    },
    results: {
      title: 'Sign Guidance',
      unclearTitle: 'Please recapture this sign',
      unclearBanner:
        'Could not read reliably. MoveSight never guesses sign text, platform numbers, or directions. Please retake in better light or ask station staff.',
      repeatButton: 'Repeat',
      readAloudButton: 'Read Aloud',
      stopButton: 'Stop',
      retakeButton: 'Retake',
      translateLabel: 'Translate to',
      explainAgainButton: 'Explain in Detail',
      ocrTextHeading: 'Recognised text (OCR)',
      symbolsHeading: 'Detected symbols',
      arrowsHeading: 'Directional arrows',
      englishHeading: 'English summary',
    },
    notice: {
      pageTitle: 'Read Station Notice',
      pageDescription:
        'Upload a printed railway notice, platform change board, or PDF circular.',
      disclaimerBanner: 'Read from your photo, not live information.',
      chooseFile: 'Choose Notice Photo or PDF',
      readNotice: 'Read Notice Now',
      sampleNoticeBtn: 'Try Sample Train Notice',
      warningsHeading: '1. Warnings & Urgent Alerts',
      noWarningsLabel: 'No urgent warning stated in this photo.',
      platformTimeDateHeading: '2. Platform, Time & Date',
      platformLabel: 'Platform',
      timeLabel: 'Time',
      dateLabel: 'Date',
      notShownLabel: 'Not shown in photo',
      simpleExplanationHeading: '3. Simple Explanation',
      fullTextShow: '4. Show full extracted text',
      fullTextHide: '4. Hide full extracted text',
      repeatNotice: 'Repeat Notice',
      readNoticeAloud: 'Read Notice Aloud',
      stopButton: 'Stop',
    },
    settings: {
      pageTitle: 'Settings',
      pageDescription:
        'Adjust voice, language, screen reader mode, text size, contrast, and motion.',
      languageLabel: 'App & spoken language',
      speakerLabel: 'Sarvam Bulbul voice',
      speedLabel: 'Speech speed',
      testVoiceBtn: 'Test Voice',
      testVoiceSample:
        'MoveSight voice test. Always verify platform numbers and directions with station announcements or staff.',
      voiceEnabledLabel: 'Voice output enabled',
      voiceEnabledDesc: 'Speak MoveSight guidance, cues, and errors aloud.',
      autoSpeakLabel: 'Auto-speak new results',
      autoSpeakDesc: 'Automatically play audio as soon as a sign or notice finishes reading.',
      screenReaderLabel: 'Screen Reader Mode (TalkBack / VoiceOver)',
      screenReaderDesc:
        'Pause automatic MoveSight speech so it never talks over TalkBack or VoiceOver. You can still tap Repeat or Read Aloud anytime.',
      largeTextLabel: 'Large text',
      largeTextDesc: 'Increase text size across buttons, headings, and explanations.',
      highContrastLabel: 'High contrast',
      highContrastDesc: 'Maximize pure white cards, dark borders, and strong text contrast.',
      reducedMotionLabel: 'Reduced motion',
      reducedMotionDesc: 'Turn off background drift and UI animations.',
      consentHistoryLabel: 'Save text-only history when signed in',
      consentHistoryDesc: 'Raw camera photos are never uploaded or saved.',
    },
  },

  'te-IN': {
    tagline: 'దృష్టి లోపం ఉన్న ప్రయాణికులకు వాయిస్ గైడ్',
    langCountBadge: 'ఇంగ్లీష్ · తెలుగు · హిందీ',
    skipToContent: 'ప్రధాన విషయానికి వెళ్ళండి',
    nav: {
      home: 'హోమ్',
      scan: 'సైన్ స్కాన్',
      notice: 'నోటీసు',
      settings: 'సెట్టింగ్స్',
      help: 'సహాయం',
      upload: 'అప్‌లోడ్',
      history: 'చరిత్ర',
    },
    home: {
      heading: 'మీరు ఏమి వినాలనుకుంటున్నారు?',
      subheading:
        'రైల్వే మరియు మెట్రో బోర్డులు, నోటీసులను మూవ్‌సైట్ స్పష్టమైన తెలుగు మాటలుగా చదివి వినిపిస్తుంది. ఎల్లప్పుడూ మీ తెల్ల కర్ర, గైడ్ డాగ్ లేదా సిబ్బంది సహాయాన్ని ఉపయోగించండి.',
      languageLabel: 'భాష ఎంచుకోండి',
      scanSignTitle: 'సైన్ స్కాన్ చేయండి',
      scanSignDesc: 'బోర్డు ఫోటో తీసి లేదా అప్‌లోడ్ చేసి పదాలు, గుర్తులు మరియు బాణాలు వినండి.',
      readNoticeTitle: 'నోటీసు చదవండి',
      readNoticeDesc: 'స్టేషన్ నోటీసులు, ప్లాట్‌ఫారమ్ మార్పులు మరియు ఆలస్యపు వివరాలు వినండి.',
      obstacleTitle: 'అడ్డంకి హెచ్చరిక',
      obstacleDesc: 'ప్రయోగాత్మక దారి పరిశీలన: గుంతలు, మెట్లు మరియు అడ్డంకులు.',
      askTitle: 'మూవ్‌సైట్‌ను అడగండి',
      askDesc: 'చదివిన బోర్డు లేదా నోటీసు గురించి మాటల్లో ప్రశ్న అడగండి.',
      experimentalBadge: 'ప్రయోగాత్మకం',
      hearWelcome: 'పరిచయం వినండి',
      stopVoice: 'మాట ఆపండి',
      uploadPhotoLink: 'బదులుగా ఫోటో అప్‌లోడ్ చేయండి',
      testSamplesLabel: 'లేదా నమూనా స్టేషన్ ఫోటోలతో పరీక్షించండి',
      welcomeScript:
        'మూవ్‌సైట్‌కు స్వాగతం. సైన్ స్కాన్, నోటీసు చదవండి, అడ్డంకి హెచ్చరిక, లేదా మూవ్‌సైట్‌ను అడగండి ఎంచుకోండి. మూవ్‌సైట్ మీ కర్రకు సహాయకారి మాత్రమే, సిబ్బందికి ప్రత్యామ్నాయం కాదు.',
    },
    emergency: {
      barLabel: 'అత్యవసరం',
      barHint: 'భద్రత మరియు ముఖ్య నంబర్లు',
      pageTitle: 'అత్యవసర సహాయం',
      pageDescription:
        'మీ ఫోన్‌లో ముఖ్యమైన కాంటాక్ట్‌లను భద్రపరుచుకోండి. కాల్ లేదా మెసేజ్ వెళ్లిందని మూవ్‌సైట్ ఎప్పుడూ అబద్ధం చెప్పదు.',
      phase1NoticeTitle: 'ఫేజ్ 1 నిజమైన స్థితి',
      phase1NoticeBody:
        'ఒక్క ట్యాప్ కాల్ మరియు ఆటోమేటిక్ SMS అలర్ట్ ఇంకా అందుబాటులో లేవు (ఫేజ్ 2 లో వస్తాయి). ఇప్పుడు మీరు ఈ ఫోన్‌లో ముఖ్యమైన నంబర్లను సేవ్ చేసుకోవచ్చు.',
      noFakeAlertRule:
        'భద్రతా నియమం: కాల్ లేదా మెసేజ్ పంపబడిందని నిర్ధారణ లేకుండా మూవ్‌సైట్ ఎప్పుడూ చెప్పదు.',
      localContactsHeading: 'ఈ ఫోన్‌లో సేవ్ చేసిన ముఖ్య నంబర్లు',
      localContactsHint: 'ఇవి మీ ఫోన్‌లో మాత్రమే ఉంటాయి. ఏ సర్వర్‌కూ పంపబడవు.',
      contactNameLabel: 'వ్యక్తి పేరు',
      contactPhoneLabel: 'ఫోన్ నంబర్',
      addContactButton: 'ఫోన్‌లో సేవ్ చేయండి',
      removeContact: 'తొలగించు',
      noContactsYet: 'ఇంకా ఏ నంబర్లు సేవ్ చేయబడలేదు.',
      helplineReferenceTitle: 'రైల్వే హెల్ప్‌లైన్ నంబర్లు (మీ ఫోన్ నుండి డయల్ చేయండి)',
      helplineReferenceBody:
        'రైల్వే హెల్ప్‌లైన్: 139 · అత్యవసర సహాయం: 112. వెంటనే సహాయం కోసం మీ ఫోన్ నుండి కాల్ చేయండి లేదా స్టేషన్ సిబ్బందిని అడగండి.',
      backHome: 'హోమ్‌కు వెళ్ళండి',
    },
    safetyModal: {
      title: 'ప్రారంభించే ముందు',
      subtitle: 'భద్రత మరియు వాయిస్ నియమాలు',
      caneRule:
        'మూవ్‌సైట్ మీ తెల్ల కర్ర, గైడ్ డాగ్ లేదా మనుషుల సహాయానికి తోడుగా మాత్రమే పనిచేస్తుంది. సందేహం ఉంటే ఊహించకుండా మళ్ళీ ఫోటో తీయమని అడుగుతుంది.',
      uncertaintyRule:
        'శబ్దం లేకపోతే దారి ఖాళీగా ఉందని అర్థం కాదు. కెమెరా అన్ని అడ్డంకులను గుర్తించలేకపోవచ్చు.',
      languageLabel: 'మీ భాషను ఎంచుకోండి',
      screenReaderLabel: 'స్క్రీన్ రీడర్ మోడ్ (TalkBack / VoiceOver)',
      screenReaderHelp:
        'మీరు TalkBack లేదా VoiceOver ఉపయోగిస్తుంటే దీన్ని ఆన్ చేయండి. అప్పుడు మీరు నొక్కినప్పుడే మూవ్‌సైట్ మాట్లాడుతుంది.',
      continueButton: 'అర్థమైంది — మూవ్‌సైట్ తెరవండి',
      hearSummaryButton: 'భద్రతా సూచన వినండి',
    },
    scan: {
      pageTitle: 'సైన్ స్కాన్ చేయండి',
      pageDescription:
        'ఫోన్‌ను ఛాతీ ఎత్తులో నేరుగా బోర్డు వైపు పట్టుకోండి లేదా ఫోటో అప్‌లోడ్ చేయండి.',
      openCamera: 'కెమెరా తెరవండి',
      capturePhoto: 'ఫోటో తీయండి',
      retakePhoto: 'మళ్ళీ ఫోటో తీయండి',
      analyzeImage: 'సైన్ చదవండి',
      uploadInstead: 'ఫోటో అప్‌లోడ్',
      closeCamera: 'కెమెరా ఆపండి',
      framingHintButton: 'ఫోటో ఎలా తీయాలో వినండి',
      framingHintSpoken:
        'ఫోన్‌ను ఛాతీ ఎత్తులో నిటారుగా బోర్డు వైపు ఉంచండి. కదలకుండా పట్టుకుని ఫోటో తీయండి నొక్కండి.',
      cameraOpeningSpoken:
        'కెమెరా సిద్ధంగా ఉంది. బోర్డు వైపు చూపి ఫోటో తీయండి నొక్కండి.',
      cameraCapturedSpoken: 'ఫోటో తీయబడింది. వినడానికి సైన్ చదవండి నొక్కండి.',
      cameraDeniedSpoken:
        'కెమెరా అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి లేదా ఫోటో అప్‌లోడ్ నొక్కండి.',
      cameraUnavailableSpoken:
        'ఈ డివైజ్‌లో లైవ్ కెమెరా అందుబాటులో లేదు. ఫోటో అప్‌లోడ్ చేయండి.',
      offlineSpoken:
        'మీరు ఆఫ్‌లైన్‌లో ఉన్నారు. సైన్ చదవడానికి ఇంటర్నెట్ కనెక్ట్ చేయండి.',
      analyzingSpoken: 'సైన్ చదువుతున్నాను. దయచేసి వేచి ఉండండి.',
      apiErrorSpoken:
        'ఇప్పుడు సైన్ చదవలేకపోయాము. నెట్‌వర్క్ చూసి మళ్ళీ ప్రయత్నించండి.',
      qualityBlurrySpoken:
        'ఫోటో అస్పష్టంగా లేదా చీకటిగా ఉంది. మంచి వెలుతురులో కదలకుండా మళ్ళీ ఫోటో తీయండి.',
      noSignFoundSpoken:
        'ఈ ఫోటోలో స్టేషన్ బోర్డు కనిపించలేదు. దయచేసి బోర్డుకు దగ్గరగా మళ్ళీ ఫోటో తీయండి.',
    },
    upload: {
      pageTitle: 'సైన్ ఫోటో అప్‌లోడ్ చేయండి',
      pageDescription: '8 MB లోపు JPG, PNG లేదా WebP బోర్డు ఫోటోను ఎంచుకోండి.',
      selectImage: 'ఫోటో ఎంచుకోండి',
      analyzeImage: 'సైన్ చదవండి',
      removeImage: 'ఫోటో తీసివేయండి',
      emptySelectionSpoken: 'ఇంకా ఫోటో ఎంచుకోలేదు. ముందుగా ఫోటో ఎంచుకోండి.',
      badFileSpoken: 'ఈ ఫైల్ పనిచేయదు. 8 MB లోపు JPG, PNG లేదా WebP ఫోటో ఎంచుకోండి.',
    },
    results: {
      title: 'సైన్ వివరాలు',
      unclearTitle: 'దయచేసి మళ్ళీ ఫోటో తీయండి',
      unclearBanner:
        'ఈ ఫోటో స్పష్టంగా చదవలేకపోయాము. మూవ్‌సైట్ ఎప్పుడూ ఊహించి చెప్పదు. మంచి వెలుతురులో మళ్ళీ ఫోటో తీయండి లేదా సిబ్బందిని అడగండి.',
      repeatButton: 'మళ్ళీ వినండి',
      readAloudButton: 'బిగ్గరగా చదవండి',
      stopButton: 'ఆపండి',
      retakeButton: 'మళ్ళీ తీయండి',
      translateLabel: 'భాష మార్చండి',
      explainAgainButton: 'వివరంగా చెప్పండి',
      ocrTextHeading: 'గుర్తించిన పదాలు (OCR)',
      symbolsHeading: 'గుర్తించిన గుర్తులు',
      arrowsHeading: 'బాణాల దిశ',
      englishHeading: 'ఇంగ్లీష్ సారాంశం',
    },
    notice: {
      pageTitle: 'స్టేషన్ నోటీసు చదవండి',
      pageDescription:
        'ముద్రించిన రైల్వే నోటీసు, ప్లాట్‌ఫారమ్ మార్పు బోర్డు లేదా PDF అప్‌లోడ్ చేయండి.',
      disclaimerBanner: 'మీ ఫోటో నుండి చదవబడింది, లైవ్ సమాచారం కాదు.',
      chooseFile: 'నోటీసు ఫోటో లేదా PDF ఎంచుకోండి',
      readNotice: 'నోటీసు చదవండి',
      sampleNoticeBtn: 'నమూనా రైలు నోటీసు పరీక్షించండి',
      warningsHeading: '1. హెచ్చరికలు & ముఖ్య సూచనలు',
      noWarningsLabel: 'ఈ ఫోటోలో అత్యవసర హెచ్చరిక ఏదీ పేర్కొనలేదు.',
      platformTimeDateHeading: '2. ప్లాట్‌ఫారమ్, సమయం & తేదీ',
      platformLabel: 'ప్లాట్‌ఫారమ్',
      timeLabel: 'సమయం',
      dateLabel: 'తేదీ',
      notShownLabel: 'ఫోటోలో చూపబడలేదు',
      simpleExplanationHeading: '3. సులభమైన వివరణ',
      fullTextShow: '4. పూర్తి పాఠ్యాన్ని చూడండి',
      fullTextHide: '4. పూర్తి పాఠ్యాన్ని దాచండి',
      repeatNotice: 'మళ్ళీ వినండి',
      readNoticeAloud: 'నోటీసు వినండి',
      stopButton: 'ఆపండి',
    },
    settings: {
      pageTitle: 'సెట్టింగ్స్',
      pageDescription:
        'వాయిస్, భాష, స్క్రీన్ రీడర్ మోడ్, అక్షరాల పరిమాణం మరియు కాంట్రాస్ట్ మార్చుకోండి.',
      languageLabel: 'యాప్ & మాట్లాడే భాష',
      speakerLabel: 'సర్వం బుల్బుల్ గొంతు',
      speedLabel: 'మాట్లాడే వేగం',
      testVoiceBtn: 'వాయిస్ పరీక్షించండి',
      testVoiceSample:
        'మూవ్‌సైట్ వాయిస్ పరీక్ష. ప్లాట్‌ఫారమ్ నంబర్లు మరియు దిశలను ఎల్లప్పుడూ సిబ్బందితో నిర్ధారించుకోండి.',
      voiceEnabledLabel: 'వాయిస్ ఆన్ / ఆఫ్',
      voiceEnabledDesc: 'మూవ్‌సైట్ సూచనలు మరియు హెచ్చరికలను బిగ్గరగా వినిపించు.',
      autoSpeakLabel: 'ఫలితాన్ని ఆటోమేటిక్‌గా చదువు',
      autoSpeakDesc: 'బోర్డు లేదా నోటీసు చదివిన వెంటనే మాట వినిపించు.',
      screenReaderLabel: 'స్క్రీన్ రీడర్ మోడ్ (TalkBack / VoiceOver)',
      screenReaderDesc:
        'TalkBack లేదా VoiceOver తో అడ్డుపడకుండా ఆటోమేటిక్ మాటను ఆపుతుంది. మీరు మళ్ళీ వినండి నొక్కినప్పుడు మాత్రమే వినిపిస్తుంది.',
      largeTextLabel: 'పెద్ద అక్షరాలు',
      largeTextDesc: 'బటన్లు మరియు వివరణల అక్షరాలను పెద్దది చేస్తుంది.',
      highContrastLabel: 'అధిక కాంట్రాస్ట్',
      highContrastDesc: 'తెలుపు నేపథ్యంపై ముదురు అక్షరాలు మరియు స్పష్టమైన అంచులను చూపిస్తుంది.',
      reducedMotionLabel: 'తక్కువ కదలిక',
      reducedMotionDesc: 'బ్యాక్‌గ్రౌండ్ కదలికలు మరియు యానిమేషన్లను ఆపుతుంది.',
      consentHistoryLabel: 'సైన్ ఇన్ చేసినప్పుడు టెక్స్ట్ చరిత్ర సేవ్ చేయి',
      consentHistoryDesc: 'కెమెరా ఫోటోలు ఎప్పుడూ సేవ్ చేయబడవు.',
    },
  },

  'hi-IN': {
    tagline: 'नेत्रहीन और कम दृष्टि वाले यात्रियों के लिए वॉइस गाइड',
    langCountBadge: 'अंग्रेज़ी · तेलुगु · हिन्दी',
    skipToContent: 'मुख्य सामग्री पर जाएँ',
    nav: {
      home: 'होम',
      scan: 'साइन स्कैन',
      notice: 'नोटिस',
      settings: 'सेटिंग्स',
      help: 'मदद',
      upload: 'अपलोड',
      history: 'इतिहास',
    },
    home: {
      heading: 'आप क्या सुनना चाहते हैं?',
      subheading:
        'मूवसाइट रेलवे और मेट्रो बोर्ड तथा सूचनाओं को स्पष्ट हिन्दी आवाज़ में सुनाता है। हमेशा अपनी सफेद छड़ी, गाइड डॉग या स्टेशन स्टाफ की मदद लें।',
      languageLabel: 'भाषा चुनें',
      scanSignTitle: 'साइन स्कैन करें',
      scanSignDesc: 'बोर्ड की फोटो लें या अपलोड करें और लिखावट, चिन्ह व तीर सुनें।',
      readNoticeTitle: 'नोटिस पढ़ें',
      readNoticeDesc: 'स्टेशन सूचना बोर्ड, प्लेटफॉर्म बदलाव और देरी की जानकारी सुनें।',
      obstacleTitle: 'रास्ते की बाधा चेतावनी',
      obstacleDesc: 'प्रयोगात्मक पथ जांच: गड्ढे, सीढ़ियाँ और रास्ते की रुकावटें।',
      askTitle: 'मूवसाइट से पूछें',
      askDesc: 'पढ़े गए साइन या नोटिस के बारे में बोलकर सवाल पूछें।',
      experimentalBadge: 'प्रयोगात्मक',
      hearWelcome: 'परिचय सुनें',
      stopVoice: 'आवाज़ रोकें',
      uploadPhotoLink: 'इसके बजाय फोटो अपलोड करें',
      testSamplesLabel: 'या नमूना स्टेशन फोटो से जाँच करें',
      welcomeScript:
        'मूवसाइट में आपका स्वागत है। साइन स्कैन, नोटिस पढ़ें, रास्ते की बाधा चेतावनी या मूवसाइट से पूछें चुनें। मूवसाइट आपकी सफेद छड़ी या गाइड डॉग का सहायक है, विकल्प नहीं।',
    },
    emergency: {
      barLabel: 'आपातकाल',
      barHint: 'सुरक्षा और भरोसेमंद संपर्क',
      pageTitle: 'आपातकालीन सहायता',
      pageDescription:
        'अपने भरोसेमंद नंबर इस फोन में सहेजें। जब तक पुष्टि न हो, मूवसाइट कभी नहीं कहता कि कॉल या संदेश भेजा गया है।',
      phase1NoticeTitle: 'फेज 1 की वास्तविक स्थिति',
      phase1NoticeBody:
        'एक-टैप कॉल और स्वचालित लोकेशन SMS अभी चालू नहीं हैं (फेज 2 में जुड़ेंगे)। अभी आप इस डिवाइस पर भरोसेमंद संपर्क सहेज सकते हैं।',
      noFakeAlertRule:
        'सुरक्षा नियम: बिना पुष्टि के मूवसाइट कभी नहीं कहेगा कि कॉल, मैसेज या अलर्ट भेजा गया।',
      localContactsHeading: 'इस फोन में सहेजे गए भरोसेमंद संपर्क',
      localContactsHint: 'केवल इसी डिवाइस पर सुरक्षित, किसी सर्वर पर नहीं भेजे जाते।',
      contactNameLabel: 'संपर्क का नाम',
      contactPhoneLabel: 'फोन नंबर',
      addContactButton: 'डिवाइस पर सहेजें',
      removeContact: 'हटाएँ',
      noContactsYet: 'अभी कोई भरोसेमंद संपर्क सहेजा नहीं गया है।',
      helplineReferenceTitle: 'आधिकारिक भारतीय रेलवे हेल्पलाइन (फोन से डायल करें)',
      helplineReferenceBody:
        'रेलवे हेल्पलाइन: 139 · आपातकालीन नंबर: 112। तुरंत सहायता के लिए अपने फोन से कॉल करें या पास के स्टेशन स्टाफ से कहें।',
      backHome: 'होम पर वापस जाएँ',
    },
    safetyModal: {
      title: 'शुरू करने से पहले',
      subtitle: 'सुरक्षा और आवाज़ नियम',
      caneRule:
        'मूवसाइट आपकी सफेद छड़ी, गाइड डॉग या मानव सहायता का पूरक है। यह कभी अंदाज़ा नहीं लगाता और अस्पष्ट फोटो पर नया फोटो माँगेगा।',
      uncertaintyRule:
        'चुप रहने का मतलब रास्ता खाली होना नहीं है। कैमरा चमक या अंधेरे में कुछ वस्तुएँ छोड़ सकता है।',
      languageLabel: 'अपनी भाषा चुनें',
      screenReaderLabel: 'स्क्रीन रीडर मोड (TalkBack / VoiceOver)',
      screenReaderHelp:
        'यदि आप TalkBack या VoiceOver का उपयोग करते हैं तो इसे चालू करें ताकि मूवसाइट आपके स्क्रीन रीडर के ऊपर न बोले।',
      continueButton: 'समझ गया — मूवसाइट खोलें',
      hearSummaryButton: 'सुरक्षा निर्देश सुनें',
    },
    scan: {
      pageTitle: 'साइन स्कैन करें',
      pageDescription:
        'फोन को सीने की ऊँचाई पर सीधे बोर्ड के सामने रखें या फोटो अपलोड करें।',
      openCamera: 'कैमरा खोलें',
      capturePhoto: 'फोटो खींचें',
      retakePhoto: 'दोबारा फोटो लें',
      analyzeImage: 'साइन पढ़ें',
      uploadInstead: 'फोटो अपलोड',
      closeCamera: 'कैमरा बंद करें',
      framingHintButton: 'फोटो लेने का तरीका सुनें',
      framingHintSpoken:
        'फोन को सीने के स्तर पर सीधा बोर्ड की ओर रखें। हाथ स्थिर रखकर फोटो खींचें दबाएँ।',
      cameraOpeningSpoken:
        'कैमरा चालू है। बोर्ड की ओर दिखाकर फोटो खींचें दबाएँ।',
      cameraCapturedSpoken: 'फोटो खींच ली गई है। सुनने के लिए साइन पढ़ें दबाएँ।',
      cameraDeniedSpoken:
        'कैमरा अनुमति नहीं मिली। ब्राउज़र सेटिंग में अनुमति दें या फोटो अपलोड चुनें।',
      cameraUnavailableSpoken:
        'इस डिवाइस पर लाइव कैमरा उपलब्ध नहीं है। कृपया फोटो अपलोड चुनें।',
      offlineSpoken:
        'आप ऑफ़लाइन हैं। साइन पढ़ने के लिए इंटरनेट से जुड़ें।',
      analyzingSpoken: 'साइन पढ़ा जा रहा है। कृपया प्रतीक्षा करें।',
      apiErrorSpoken:
        'कनेक्शन या सेवा त्रुटि के कारण अभी साइन नहीं पढ़ा जा सका। कृपया फिर से प्रयास करें।',
      qualityBlurrySpoken:
        'फोटो धुंधली या अंधेरी है। कृपया बेहतर रोशनी में स्थिर हाथ से दोबारा फोटो लें।',
      noSignFoundSpoken:
        'इस फोटो में कोई रेलवे या मेट्रो साइन नहीं दिखा। कृपया साइन के करीब जाकर दोबारा फोटो लें।',
    },
    upload: {
      pageTitle: 'साइन फोटो अपलोड करें',
      pageDescription: '8 MB तक की JPG, PNG या WebP साइन फोटो चुनें।',
      selectImage: 'फोटो चुनें',
      analyzeImage: 'साइन पढ़ें',
      removeImage: 'फोटो हटाएँ',
      emptySelectionSpoken: 'अभी कोई फोटो नहीं चुनी गई है। पहले फोटो चुनें।',
      badFileSpoken: 'अमान्य या बहुत बड़ी फाइल। 8 MB से कम की JPG, PNG या WebP फोटो चुनें।',
    },
    results: {
      title: 'साइन मार्गदर्शन',
      unclearTitle: 'कृपया दोबारा फोटो लें',
      unclearBanner:
        'स्पष्ट नहीं पढ़ा जा सका। मूवसाइट कभी प्लेटफॉर्म नंबर या दिशा का अंदाज़ा नहीं लगाता। बेहतर रोशनी में दोबारा फोटो लें या स्टाफ से पूछें।',
      repeatButton: 'दोहराएँ',
      readAloudButton: 'ज़ोर से सुनें',
      stopButton: 'रोकें',
      retakeButton: 'दोबारा लें',
      translateLabel: 'भाषा बदलें',
      explainAgainButton: 'विस्तार से समझाएँ',
      ocrTextHeading: 'पहचाना गया पाठ (OCR)',
      symbolsHeading: 'पहचाने गए चिन्ह',
      arrowsHeading: 'तीर की दिशा',
      englishHeading: 'अंग्रेज़ी सारांश',
    },
    notice: {
      pageTitle: 'स्टेशन नोटिस पढ़ें',
      pageDescription:
        'छपा हुआ रेलवे नोटिस, प्लेटफॉर्म बदलाव बोर्ड या PDF परिपत्र अपलोड करें।',
      disclaimerBanner: 'यह आपकी फोटो से पढ़ा गया है, लाइव जानकारी नहीं।',
      chooseFile: 'नोटिस फोटो या PDF चुनें',
      readNotice: 'नोटिस पढ़ें',
      sampleNoticeBtn: 'नमूना ट्रेन नोटिस आज़माएँ',
      warningsHeading: '1. चेतावनियाँ और ज़रूरी अलर्ट',
      noWarningsLabel: 'इस फोटो में कोई विशेष चेतावनी नहीं लिखी है।',
      platformTimeDateHeading: '2. प्लेटफॉर्म, समय और तारीख',
      platformLabel: 'प्लेटफॉर्म',
      timeLabel: 'समय',
      dateLabel: 'तारीख',
      notShownLabel: 'फोटो में नहीं दिखाया गया',
      simpleExplanationHeading: '3. सरल व्याख्या',
      fullTextShow: '4. पूरा निकाला गया पाठ दिखाएँ',
      fullTextHide: '4. पूरा पाठ छिपाएँ',
      repeatNotice: 'नोटिस दोहराएँ',
      readNoticeAloud: 'नोटिस सुनें',
      stopButton: 'रोकें',
    },
    settings: {
      pageTitle: 'सेटिंग्स',
      pageDescription:
        'आवाज़, भाषा, स्क्रीन रीडर मोड, अक्षर आकार, कंट्रास्ट और एनीमेशन बदलें।',
      languageLabel: 'ऐप और बोलने की भाषा',
      speakerLabel: 'सरवम बुलबुल आवाज़',
      speedLabel: 'बोलने की गति',
      testVoiceBtn: 'आवाज़ जाँचें',
      testVoiceSample:
        'मूवसाइट आवाज़ परीक्षण। हमेशा प्लेटफॉर्म नंबर और दिशा की पुष्टि स्टेशन घोषणाओं या स्टाफ से करें।',
      voiceEnabledLabel: 'आवाज़ चालू / बंद',
      voiceEnabledDesc: 'मूवसाइट के निर्देश और त्रुटि संदेश बोलकर सुनाएँ।',
      autoSpeakLabel: 'नए परिणाम अपने-आप बोलें',
      autoSpeakDesc: 'साइन या नोटिस पढ़ते ही तुरंत आवाज़ में सुनाएँ।',
      screenReaderLabel: 'स्क्रीन रीडर मोड (TalkBack / VoiceOver)',
      screenReaderDesc:
        'TalkBack या VoiceOver के ऊपर न बोलने के लिए स्वचालित आवाज़ रोकें। ज़ोर से सुनें या दोहराएँ बटन से आप कभी भी सुन सकते हैं।',
      largeTextLabel: 'बड़े अक्षर',
      largeTextDesc: 'बटनों, शीर्षकों और विवरण के अक्षर बड़े करें।',
      highContrastLabel: 'उच्च कंट्रास्ट',
      highContrastDesc: 'साफ सफेद कार्ड, गहरे बॉर्डर और गहरा पाठ दिखाएँ।',
      reducedMotionLabel: 'कम गति (Reduced Motion)',
      reducedMotionDesc: 'पृष्ठभूमि और UI एनीमेशन बंद करें।',
      consentHistoryLabel: 'साइन इन होने पर केवल टेक्स्ट इतिहास सहेजें',
      consentHistoryDesc: 'कैमरा की फोटो कभी अपलोड या सहेजी नहीं जाती।',
    },
  },
};

export function getUiStrings(lang: LanguageCode): LocalizedUiStrings {
  return UI_STRINGS[lang] ?? UI_STRINGS['en-IN'];
}
