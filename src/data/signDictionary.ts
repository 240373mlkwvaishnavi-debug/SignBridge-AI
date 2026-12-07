import {
  AvatarPose,
  LearningSign,
  SignLanguageCode,
  SignLanguageMeta,
  SignSequenceItem,
  SpokenLanguageMeta,
} from '@/types';

export const SIGN_LANGUAGES: SignLanguageMeta[] = [
  {
    code: 'ISL',
    name: 'Indian Sign Language (ISL)',
    region: 'India',
    alphabetType: 'Two-handed manual alphabet',
    grammarNotes:
      'Topic-comment & SOV (Subject-Object-Verb) structure; WH-questions typically appear at the end of a clause.',
    sampleGlossOrder: '"Where are you going?" → YOU GO WHERE',
  },
  {
    code: 'ASL',
    name: 'American Sign Language (ASL)',
    region: 'United States & Canada',
    alphabetType: 'One-handed manual alphabet',
    grammarNotes:
      'Topic-comment & SVO/OVS flexibility; facial expressions (eyebrow raise/furrow) carry grammatical markers.',
    sampleGlossOrder: '"What is your name?" → YOUR NAME WHAT',
  },
  {
    code: 'BSL',
    name: 'British Sign Language (BSL)',
    region: 'United Kingdom',
    alphabetType: 'Two-handed manual alphabet',
    grammarNotes:
      'Distinct lexicon and grammar from ASL; relies heavily on spatial referencing and lip-patterns.',
    sampleGlossOrder: '"How are you?" → YOU HOW',
  },
];

export const SPOKEN_LANGUAGES: SpokenLanguageMeta[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    speechLocale: 'en-US',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    speechLocale: 'hi-IN',
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    speechLocale: 'mr-IN',
  },
];

const POSES: Record<string, AvatarPose> = {
  hello: {
    leftArmAngle: 15,
    rightArmAngle: -135,
    leftForearmAngle: 10,
    rightForearmAngle: -25,
    leftHandShape: 'flat',
    rightHandShape: 'wave',
    motion: 'wave',
    expression: 'warm',
  },
  you: {
    leftArmAngle: 18,
    rightArmAngle: -65,
    leftForearmAngle: 15,
    rightForearmAngle: -15,
    leftHandShape: 'flat',
    rightHandShape: 'point',
    motion: 'pulse',
    expression: 'neutral',
  },
  how: {
    leftArmAngle: 62,
    rightArmAngle: -62,
    leftForearmAngle: 45,
    rightForearmAngle: -45,
    leftHandShape: 'cup',
    rightHandShape: 'cup',
    motion: 'circle',
    expression: 'question',
  },
  thankYou: {
    leftArmAngle: 20,
    rightArmAngle: -115,
    leftForearmAngle: 10,
    rightForearmAngle: -35,
    leftHandShape: 'flat',
    rightHandShape: 'flat',
    motion: 'nod',
    expression: 'warm',
  },
  help: {
    leftArmAngle: 55,
    rightArmAngle: -55,
    leftForearmAngle: 65,
    rightForearmAngle: -60,
    leftHandShape: 'flat',
    rightHandShape: 'fist',
    motion: 'raise',
    expression: 'urgent',
  },
  doctor: {
    leftArmAngle: 52,
    rightArmAngle: -68,
    leftForearmAngle: 75,
    rightForearmAngle: -55,
    leftHandShape: 'flat',
    rightHandShape: 'pinch',
    motion: 'tap',
    expression: 'urgent',
  },
  water: {
    leftArmAngle: 18,
    rightArmAngle: -110,
    leftForearmAngle: 15,
    rightForearmAngle: -40,
    leftHandShape: 'flat',
    rightHandShape: 'open',
    motion: 'tap',
    expression: 'neutral',
  },
  please: {
    leftArmAngle: 20,
    rightArmAngle: -70,
    leftForearmAngle: 15,
    rightForearmAngle: -85,
    leftHandShape: 'flat',
    rightHandShape: 'flat',
    motion: 'circle',
    expression: 'warm',
  },
  yes: {
    leftArmAngle: 16,
    rightArmAngle: -92,
    leftForearmAngle: 12,
    rightForearmAngle: -20,
    leftHandShape: 'flat',
    rightHandShape: 'fist',
    motion: 'nod',
    expression: 'warm',
  },
  name: {
    leftArmAngle: 58,
    rightArmAngle: -58,
    leftForearmAngle: 50,
    rightForearmAngle: -50,
    leftHandShape: 'point',
    rightHandShape: 'point',
    motion: 'tap',
    expression: 'neutral',
  },
  family: {
    leftArmAngle: 65,
    rightArmAngle: -65,
    leftForearmAngle: 45,
    rightForearmAngle: -45,
    leftHandShape: 'pinch',
    rightHandShape: 'pinch',
    motion: 'circle',
    expression: 'warm',
  },
  emergency: {
    leftArmAngle: 120,
    rightArmAngle: -120,
    leftForearmAngle: 25,
    rightForearmAngle: -25,
    leftHandShape: 'open',
    rightHandShape: 'open',
    motion: 'wave',
    expression: 'urgent',
  },
  fingerspell: {
    leftArmAngle: 24,
    rightArmAngle: -88,
    leftForearmAngle: 18,
    rightForearmAngle: -32,
    leftHandShape: 'flat',
    rightHandShape: 'open',
    motion: 'pulse',
    expression: 'neutral',
  },
};

interface SignLexiconEntry {
  glossByLang: Record<SignLanguageCode, string>;
  handshapeByLang: Record<SignLanguageCode, string>;
  location: string;
  motionDescription: string;
  nonManualMarker?: string;
  pose: AvatarPose;
}

const SIGN_LEXICON: Record<string, SignLexiconEntry> = {
  hello: {
    glossByLang: { ISL: 'NAMASTE / HELLO', ASL: 'HELLO', BSL: 'HELLO' },
    handshapeByLang: {
      ISL: 'Open B-hand near temple or palms together',
      ASL: 'Flat B-hand salute away from forehead',
      BSL: 'Open palm wave at shoulder height',
    },
    location: 'Upper chest / forehead',
    motionDescription: 'Smooth outward greeting sweep from brow or chest.',
    nonManualMarker: 'Warm smile & eye contact',
    pose: POSES.hello,
  },
  hi: {
    glossByLang: { ISL: 'HELLO', ASL: 'HI', BSL: 'HELLO' },
    handshapeByLang: {
      ISL: 'Open palm wave',
      ASL: 'Flat B-hand wave',
      BSL: 'Open palm wave',
    },
    location: 'Shoulder height',
    motionDescription: 'Brief lateral wave.',
    nonManualMarker: 'Friendly expression',
    pose: POSES.hello,
  },
  how: {
    glossByLang: { ISL: 'HOW', ASL: 'HOW', BSL: 'HOW' },
    handshapeByLang: {
      ISL: 'Curved palms rotating outward',
      ASL: 'Curved knuckles together rolling forward',
      BSL: 'Palms upturned rotating slightly',
    },
    location: 'Neutral chest space',
    motionDescription: 'Both hands rotate forward smoothly.',
    nonManualMarker: 'Furrowed brows (WH-question)',
    pose: POSES.how,
  },
  you: {
    glossByLang: { ISL: 'YOU', ASL: 'YOU', BSL: 'YOU' },
    handshapeByLang: {
      ISL: 'Index finger extended (1-hand)',
      ASL: 'Index finger extended forward',
      BSL: 'Index finger pointing toward addressee',
    },
    location: 'Forward neutral space',
    motionDescription: 'Single directed forward point.',
    pose: POSES.you,
  },
  are: {
    glossByLang: { ISL: '(IMPLIED)', ASL: '(COPULA OMITTED)', BSL: '(IMPLIED)' },
    handshapeByLang: {
      ISL: 'Connecting pause / shoulder shift',
      ASL: 'Grammatically omitted in ASL',
      BSL: 'Connecting hold',
    },
    location: 'Neutral space',
    motionDescription: 'Natural transition to predicate sign.',
    pose: POSES.yes,
  },
  thank: {
    glossByLang: { ISL: 'THANK-YOU', ASL: 'THANK-YOU', BSL: 'THANK-YOU' },
    handshapeByLang: {
      ISL: 'Flat palm from chin outward',
      ASL: 'Flat hand from chin downward toward listener',
      BSL: 'Flat hand touching chin and moving forward',
    },
    location: 'Chin to forward chest',
    motionDescription: 'Flat palm moves forward from the chin.',
    nonManualMarker: 'Gentle head nod',
    pose: POSES.thankYou,
  },
  thanks: {
    glossByLang: { ISL: 'THANK-YOU', ASL: 'THANK-YOU', BSL: 'THANK-YOU' },
    handshapeByLang: {
      ISL: 'Flat palm from chin outward',
      ASL: 'Flat hand from chin outward',
      BSL: 'Flat hand from chin outward',
    },
    location: 'Chin',
    motionDescription: 'Flat hand arcs smoothly outward.',
    pose: POSES.thankYou,
  },
  please: {
    glossByLang: { ISL: 'PLEASE', ASL: 'PLEASE', BSL: 'PLEASE' },
    handshapeByLang: {
      ISL: 'Flat hand circular motion on chest',
      ASL: 'Open palm circles clockwise over chest',
      BSL: 'Flat hand from chin or circular chest rub',
    },
    location: 'Center of chest',
    motionDescription: 'Circular polite motion over chest.',
    nonManualMarker: 'Polite brow lift',
    pose: POSES.please,
  },
  help: {
    glossByLang: { ISL: 'HELP', ASL: 'HELP', BSL: 'HELP' },
    handshapeByLang: {
      ISL: 'Closed fist supported on open palm lifting upward',
      ASL: 'A-hand fist on flat palm, both raised together',
      BSL: 'Thumb-up fist on flat palm lifted upward',
    },
    location: 'Mid-torso rising upward',
    motionDescription: 'Supporting palm lifts dominant fist upward.',
    nonManualMarker: 'Focused urgent expression',
    pose: POSES.help,
  },
  doctor: {
    glossByLang: { ISL: 'DOCTOR', ASL: 'DOCTOR', BSL: 'DOCTOR' },
    handshapeByLang: {
      ISL: 'Modified M/D fingers tapping wrist pulse',
      ASL: 'D-hand or M-hand taps opposite inner wrist',
      BSL: 'Index & middle fingers tap wrist twice',
    },
    location: 'Inner wrist',
    motionDescription: 'Double tap on the pulse point of the wrist.',
    pose: POSES.doctor,
  },
  water: {
    glossByLang: { ISL: 'WATER', ASL: 'WATER', BSL: 'WATER' },
    handshapeByLang: {
      ISL: 'Cupped hand or W-shape near mouth',
      ASL: 'W-hand taps chin twice',
      BSL: 'Thumb/index drinking tilt near mouth',
    },
    location: 'Chin / mouth',
    motionDescription: 'Double tap or drinking tilt near chin.',
    pose: POSES.water,
  },
  name: {
    glossByLang: { ISL: 'NAME', ASL: 'NAME', BSL: 'NAME' },
    handshapeByLang: {
      ISL: 'Two-finger tap across opposite two fingers',
      ASL: 'H-hand taps opposite H-hand at right angle',
      BSL: 'N-fingers tap forehead/chest depending on region',
    },
    location: 'Neutral chest space',
    motionDescription: 'Dominant fingers tap non-dominant fingers twice.',
    pose: POSES.name,
  },
  family: {
    glossByLang: { ISL: 'FAMILY', ASL: 'FAMILY', BSL: 'FAMILY' },
    handshapeByLang: {
      ISL: 'Both hands form circular group arc',
      ASL: 'Both F-hands trace a horizontal circle together',
      BSL: 'Linked circular finger arc',
    },
    location: 'Mid-chest outward circle',
    motionDescription: 'Both hands sweep outward and meet in a circle.',
    pose: POSES.family,
  },
  ambulance: {
    glossByLang: { ISL: 'AMBULANCE', ASL: 'AMBULANCE', BSL: 'AMBULANCE' },
    handshapeByLang: {
      ISL: 'Rotating flashing light motion above shoulder',
      ASL: 'Cross sign + flashing light hand twist',
      BSL: 'Two-handed siren rotation at shoulder',
    },
    location: 'Shoulder / head height',
    motionDescription: 'Rapid alternating open-close or rotation like a siren.',
    nonManualMarker: 'Urgent expression',
    pose: POSES.emergency,
  },
  danger: {
    glossByLang: { ISL: 'DANGER', ASL: 'DANGER', BSL: 'DANGER' },
    handshapeByLang: {
      ISL: 'Crossed warning palms raised',
      ASL: 'A-hand brushes upward across forearm repeatedly',
      BSL: 'Warning hand sweep outward',
    },
    location: 'Upper chest',
    motionDescription: 'Sharp emphatic warning sweep.',
    nonManualMarker: 'Wide eyes, tense brow',
    pose: POSES.emergency,
  },
  need: {
    glossByLang: { ISL: 'NEED', ASL: 'NEED', BSL: 'NEED' },
    handshapeByLang: {
      ISL: 'Bent index finger dipping downward',
      ASL: 'X-hand bends firmly downward twice',
      BSL: 'Open palm pressing downward firmly',
    },
    location: 'Neutral chest space',
    motionDescription: 'Firm downward wrist bend.',
    pose: POSES.help,
  },
  call: {
    glossByLang: { ISL: 'CALL', ASL: 'CALL', BSL: 'CALL' },
    handshapeByLang: {
      ISL: 'Phone-handshape near ear or tap',
      ASL: 'Flat hand taps opposite arm / Y-phone motion',
      BSL: 'C-hand / phone grip near ear',
    },
    location: 'Side of face / arm',
    motionDescription: 'Direct calling motion toward ear or arm.',
    pose: POSES.water,
  },
  yes: {
    glossByLang: { ISL: 'YES', ASL: 'YES', BSL: 'YES' },
    handshapeByLang: {
      ISL: 'Closed fist nodding forward',
      ASL: 'S-fist nods like a head',
      BSL: 'Closed fist / thumb-up nod',
    },
    location: 'Shoulder height',
    motionDescription: 'Wrist nods downward twice.',
    nonManualMarker: 'Head nod',
    pose: POSES.yes,
  },
  morning: {
    glossByLang: { ISL: 'MORNING', ASL: 'MORNING', BSL: 'MORNING' },
    handshapeByLang: {
      ISL: 'Sun rising arc with open hand',
      ASL: 'Dominant flat hand rises from crook of elbow',
      BSL: 'Flat hand lifts smoothly upward',
    },
    location: 'Chest / elbow crook',
    motionDescription: 'Rising sunrise arc.',
    pose: POSES.hello,
  },
  good: {
    glossByLang: { ISL: 'GOOD', ASL: 'GOOD', BSL: 'GOOD' },
    handshapeByLang: {
      ISL: 'Thumb-up or open hand from chin',
      ASL: 'Flat hand from chin onto opposite palm',
      BSL: 'Thumb-up forward',
    },
    location: 'Chin / chest',
    motionDescription: 'Smooth affirmative downward sweep.',
    nonManualMarker: 'Warm smile',
    pose: POSES.thankYou,
  },
};

/**
 * Converts input text into a structured sign sequence tailored to the selected sign language.
 * Applies simple language-specific gloss ordering (e.g., moving WH-words to clause-final position
 * for ISL/ASL topic-comment patterns) and falls back cleanly to fingerspelling metadata for unknown tokens.
 */
export function buildSignSequence(
  rawText: string,
  language: SignLanguageCode
): SignSequenceItem[] {
  const cleaned = rawText
    .trim()
    .replace(/[.,!?;:]+/g, ' ')
    .replace(/\s+/g, ' ');

  if (!cleaned) return [];

  let words = cleaned.split(' ').filter(Boolean);

  // Demonstrate real structural difference between sign languages:
  // In ISL/ASL topic-comment grammar, WH-words ("how", "what", "where") move to the end
  // and copula ("is", "am", "are") is typically dropped.
  if (language === 'ISL' || language === 'ASL') {
    const filtered = words.filter(
      (w) => !['is', 'am', 'are', 'an', 'a', 'the'].includes(w.toLowerCase())
    );
    const whWords = filtered.filter((w) =>
      ['how', 'what', 'where', 'when', 'who', 'why'].includes(w.toLowerCase())
    );
    const rest = filtered.filter(
      (w) => !['how', 'what', 'where', 'when', 'who', 'why'].includes(w.toLowerCase())
    );
    words = [...rest, ...whWords];
  }

  return words.map((word, index) => {
    const key = word.toLowerCase();
    const entry = SIGN_LEXICON[key];

    if (entry) {
      return {
        id: `${key}-${index}-${language}`,
        word,
        gloss: entry.glossByLang[language],
        language,
        durationMs: 1450,
        handshape: entry.handshapeByLang[language],
        location: entry.location,
        motionDescription: entry.motionDescription,
        nonManualMarker: entry.nonManualMarker,
        pose: entry.pose,
      };
    }

    return {
      id: `fs-${key}-${index}-${language}`,
      word,
      gloss: `FS:${word.toUpperCase()}`,
      language,
      durationMs: Math.min(2400, Math.max(1200, word.length * 260)),
      handshape:
        language === 'ASL'
          ? `One-handed fingerspelling (${word.toUpperCase()})`
          : `Two-handed ${language} fingerspelling (${word.toUpperCase()})`,
      location: 'Dominant signing space (upper chest)',
      motionDescription: `Sequential manual alphabet spelling for "${word}".`,
      pose: POSES.fingerspell,
    };
  });
}

export const LEARNING_SIGNS: LearningSign[] = [
  {
    id: 'learn-hello-isl',
    name: 'Hello / Namaste',
    category: 'Greetings',
    language: 'ISL',
    meaning: 'Greeting someone politely',
    description: 'Bring palms together at chest level or wave with an open palm while making eye contact.',
    handshape: 'Flat B-palms together or open hand',
    usageExample: 'Hello, welcome to SignBridge AI.',
    difficulty: 'Beginner',
    pose: POSES.hello,
  },
  {
    id: 'learn-thank-asl',
    name: 'Thank You',
    category: 'Greetings',
    language: 'ASL',
    meaning: 'Expressing gratitude',
    description: 'Touch fingertips of your flat dominant hand to your chin and sweep smoothly outward.',
    handshape: 'Flat B-hand',
    usageExample: 'Thank you for helping me today.',
    difficulty: 'Beginner',
    pose: POSES.thankYou,
  },
  {
    id: 'learn-please-bsl',
    name: 'Please',
    category: 'Daily Phrases',
    language: 'BSL',
    meaning: 'Polite request',
    description: 'Place a flat hand gently near the chin/chest and move outward with an open facial expression.',
    handshape: 'Flat hand',
    usageExample: 'Please speak a little slower.',
    difficulty: 'Beginner',
    pose: POSES.please,
  },
  {
    id: 'learn-alpha-a',
    name: 'Letter A',
    category: 'Alphabet',
    language: 'ASL',
    meaning: 'Fingerspelling letter A',
    description: 'Form a closed fist with the thumb resting neatly alongside the index finger.',
    handshape: 'A-handshape (one-handed)',
    usageExample: 'Used to fingerspell names starting with A.',
    difficulty: 'Beginner',
    pose: POSES.yes,
  },
  {
    id: 'learn-alpha-b-isl',
    name: 'Letter B (Two-Handed)',
    category: 'Alphabet',
    language: 'ISL',
    meaning: 'ISL two-handed letter B',
    description: 'Touch thumbs and index fingers of both hands to form twin loops in front of the chest.',
    handshape: 'Two-handed circular loop',
    usageExample: 'Used in ISL fingerspelling.',
    difficulty: 'Beginner',
    pose: POSES.family,
  },
  {
    id: 'learn-num-1',
    name: 'Number 1',
    category: 'Numbers',
    language: 'ASL',
    meaning: 'Count or quantity one',
    description: 'Extend the index finger straight upward with the remaining fingers curled.',
    handshape: '1-handshape',
    usageExample: 'I need one glass of water.',
    difficulty: 'Beginner',
    pose: POSES.you,
  },
  {
    id: 'learn-num-5',
    name: 'Number 5',
    category: 'Numbers',
    language: 'ISL',
    meaning: 'Count or quantity five',
    description: 'Open all five fingers clearly facing forward at shoulder height.',
    handshape: '5-handshape',
    usageExample: 'Meet me in 5 minutes.',
    difficulty: 'Beginner',
    pose: POSES.hello,
  },
  {
    id: 'learn-family',
    name: 'Family',
    category: 'Family',
    language: 'ASL',
    meaning: 'Relatives / household',
    description: 'Start with both F-hands together in front of you and sweep outward into a circle.',
    handshape: 'Both F-hands',
    usageExample: 'My family is visiting this weekend.',
    difficulty: 'Intermediate',
    pose: POSES.family,
  },
  {
    id: 'learn-water',
    name: 'Water',
    category: 'Daily Phrases',
    language: 'ISL',
    meaning: 'Drinking water',
    description: 'Form a drinking cup or W-hand near the mouth/chin and tilt slightly.',
    handshape: 'Cupped C-hand / W-hand',
    usageExample: 'I need water, please.',
    difficulty: 'Beginner',
    pose: POSES.water,
  },
  {
    id: 'learn-help',
    name: 'Help Me',
    category: 'Emergency',
    language: 'ISL',
    meaning: 'Requesting immediate assistance',
    description: 'Place a closed fist on your opposite open palm and raise both hands firmly upward.',
    handshape: 'Fist on flat palm',
    usageExample: 'Help me! I need assistance right now.',
    difficulty: 'Essential',
    pose: POSES.help,
  },
  {
    id: 'learn-doctor',
    name: 'Need a Doctor',
    category: 'Medical',
    language: 'ASL',
    meaning: 'Medical attention needed',
    description: 'Tap the inner wrist pulse point twice with your dominant fingers.',
    handshape: 'Modified M/D fingers on wrist',
    usageExample: 'I need a doctor urgently.',
    difficulty: 'Essential',
    pose: POSES.doctor,
  },
  {
    id: 'learn-danger',
    name: 'I Am in Danger',
    category: 'Emergency',
    language: 'BSL',
    meaning: 'Urgent safety alert',
    description: 'Raise both open hands sharply in front of the upper chest with an urgent facial expression.',
    handshape: 'Two open warning palms',
    usageExample: 'I am in danger, please call emergency services.',
    difficulty: 'Essential',
    pose: POSES.emergency,
  },
];
