import { SignLanguageCode } from '@/types';

export const QUICK_COMMUNICATION_CARDS: {
  id: string;
  title: string;
  phrase: string;
  context: 'General' | 'Hospital' | 'Classroom' | 'Travel';
}[] = [
  { id: 'qc-1', title: 'Greeting', phrase: 'Hello, how are you?', context: 'General' },
  { id: 'qc-2', title: 'Ask Name', phrase: 'What is your name?', context: 'General' },
  { id: 'qc-3', title: 'Gratitude', phrase: 'Thank you for helping me', context: 'General' },
  { id: 'qc-4', title: 'Medical Help', phrase: 'I need a doctor', context: 'Hospital' },
  { id: 'qc-5', title: 'Slow Down', phrase: 'Please speak slowly', context: 'Classroom' },
  { id: 'qc-6', title: 'Directions', phrase: 'Where is the exit?', context: 'Travel' },
];

export const SMART_CONTEXT_SUGGESTIONS: Record<
  'Healthcare' | 'Education' | 'Workplace' | 'Public Service',
  string[]
> = {
  Healthcare: [
    'I need a doctor',
    'Where does it hurt?',
    'Please call an ambulance',
    'I need water please',
  ],
  Education: [
    'Good morning everyone',
    'Can you repeat that please?',
    'Thank you for explaining',
    'What is the assignment?',
  ],
  Workplace: [
    'Hello, nice to meet you',
    'Can we start the meeting?',
    'Please share the notes',
    'Thank you for your time',
  ],
  'Public Service': [
    'Hello, how can I help you?',
    'What is your name?',
    'Please wait one moment',
    'Do you need assistance?',
  ],
};

export const DEMO_GESTURE_SAMPLES: {
  id: string;
  label: string;
  gloss: string;
  text: string;
  confidence: number;
  language: SignLanguageCode;
}[] = [
  {
    id: 'dg-1',
    label: 'Wave + Open Palm',
    gloss: 'HELLO',
    text: 'Hello, how are you?',
    confidence: 0.96,
    language: 'ISL',
  },
  {
    id: 'dg-2',
    label: 'Fist on Palm Lift',
    gloss: 'HELP',
    text: 'Please help me.',
    confidence: 0.94,
    language: 'ASL',
  },
  {
    id: 'dg-3',
    label: 'Chin Outward Sweep',
    gloss: 'THANK-YOU',
    text: 'Thank you very much.',
    confidence: 0.97,
    language: 'ASL',
  },
  {
    id: 'dg-4',
    label: 'Wrist Pulse Tap',
    gloss: 'DOCTOR',
    text: 'I need a doctor.',
    confidence: 0.92,
    language: 'ISL',
  },
  {
    id: 'dg-5',
    label: 'Cupped Mouth Tilt',
    gloss: 'WATER',
    text: 'I need water, please.',
    confidence: 0.95,
    language: 'BSL',
  },
];

export const SAMPLE_TESTIMONIALS = [
  {
    id: 'test-1',
    name: 'Rohan Kulkarni (Sample User)',
    role: 'Accessibility Advocate · Pune',
    quote:
      'Having separate ISL and ASL sign sequences instead of treating all sign languages as identical makes communication far more respectful and accurate.',
    badge: 'Sample Community Story',
  },
  {
    id: 'test-2',
    name: 'Dr. Kavita Rao (Sample Clinician)',
    role: 'Outpatient Clinic Coordinator',
    quote:
      'The Emergency Communication cards and Live Two-Way split workspace make front-desk intake conversations calm, clear, and accessible.',
    badge: 'Sample Healthcare Pilot',
  },
  {
    id: 'test-3',
    name: 'Elena Brooks (Sample Educator)',
    role: 'Inclusive Classroom Instructor',
    quote:
      'Students love practicing A–Z and daily phrases with playback speed control and step-by-step gloss breakdowns.',
    badge: 'Sample Education Story',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Are Indian Sign Language (ISL), ASL, and BSL treated separately?',
    a: 'Yes. ISL, ASL, and BSL are distinct languages with different alphabets (e.g., two-handed vs. one-handed), vocabularies, and grammatical word orders. SignBridge AI tracks your selected sign language separately across translation, learning, and history.',
  },
  {
    q: 'Is real-time AI gesture recognition active in camera mode?',
    a: 'Camera preview uses your real browser webcam, while gesture recognition uses clearly labeled Demo Mode sample interactions until a MediaPipe or TensorFlow.js inference backend is attached. Web Speech API (SpeechRecognition & SpeechSynthesis) works natively in supported browsers.',
  },
  {
    q: 'How is my data stored and secured?',
    a: 'Authentication, user profiles, translation history, favorites, feedback, and private voice recordings are persisted in InsForge PostgreSQL and Storage with Row Level Security (RLS) enforced per authenticated user.',
  },
  {
    q: 'How is SignBridge AI architected for future AI model integration?',
    a: 'Translation and recognition services are modularized cleanly so external FastAPI, MediaPipe, TensorFlow.js, or 3D avatar endpoints can plug in without changing UI components.',
  },
];
