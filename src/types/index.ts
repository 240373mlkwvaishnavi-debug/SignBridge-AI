export type SignLanguageCode = 'ISL' | 'ASL' | 'BSL';
export type SpokenLanguageCode = 'en' | 'hi' | 'mr';
export type UserType = 'Deaf' | 'Hard of Hearing' | 'Hearing' | 'Other';
export type UserRole = 'user' | 'admin';

export type DbTranslationType =
  | 'text_to_sign'
  | 'voice_to_sign'
  | 'sign_to_text'
  | 'sign_to_voice';

export type TranslationType =
  | 'text-to-sign'
  | 'voice-to-sign'
  | 'sign-to-text'
  | 'sign-to-voice'
  | 'live-two-way';

export type RecognitionFeedbackValue = 'correct' | 'incorrect' | 'partial';

export interface SignLanguageMeta {
  code: SignLanguageCode;
  name: string;
  region: string;
  alphabetType: string;
  grammarNotes: string;
  sampleGlossOrder: string;
}

export interface SpokenLanguageMeta {
  code: SpokenLanguageCode;
  name: string;
  nativeName: string;
  speechLocale: string;
}

export interface AvatarPose {
  leftArmAngle: number;
  rightArmAngle: number;
  leftForearmAngle: number;
  rightForearmAngle: number;
  leftHandShape: 'open' | 'fist' | 'point' | 'wave' | 'flat' | 'cup' | 'pinch';
  rightHandShape: 'open' | 'fist' | 'point' | 'wave' | 'flat' | 'cup' | 'pinch';
  motion: 'wave' | 'nod' | 'pulse' | 'circle' | 'tap' | 'raise' | 'static';
  expression: 'neutral' | 'warm' | 'question' | 'urgent';
}

export interface SignSequenceItem {
  id: string;
  word: string;
  gloss: string;
  language: SignLanguageCode;
  durationMs: number;
  handshape: string;
  location: string;
  motionDescription: string;
  nonManualMarker?: string;
  pose: AvatarPose;
}

export interface DbProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  avatar_url: string | null;
  avatar_key: string | null;
  user_type: UserType;
  preferred_sign_language: SignLanguageCode;
  preferred_spoken_language: SpokenLanguageCode;
  notification_preferences: NotificationSettings;
  role: UserRole;
  streak_days: number;
  created_at: string;
  updated_at: string;
}

export interface DbTranslation {
  id: string;
  user_id: string;
  translation_type: DbTranslationType;
  source_text: string;
  translated_text: string;
  source_language: string;
  target_language: string;
  status: string;
  confidence_score: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DbTranslationFile {
  id: string;
  user_id: string;
  translation_id: string | null;
  bucket_name: string;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  created_at: string;
}

export interface DbFavorite {
  id: string;
  user_id: string;
  translation_id: string;
  created_at: string;
  translations?: DbTranslation | null;
}

export interface DbLearningCategory {
  id: string;
  name: string;
  description: string;
  sign_language: SignLanguageCode;
  thumbnail_url: string | null;
  thumbnail_key: string | null;
  created_at: string;
}

export interface DbLearningSign {
  id: string;
  category_id: string | null;
  sign_name: string;
  meaning: string;
  description: string;
  handshape: string;
  usage_example: string;
  sign_language: SignLanguageCode;
  image_url: string | null;
  image_key: string | null;
  video_url: string | null;
  video_key: string | null;
  difficulty: 'Beginner' | 'Intermediate' | 'Essential';
  is_sample: boolean;
  created_at: string;
  updated_at: string;
  learning_categories?: { name: string } | null;
}

export interface DbLearningProgress {
  id: string;
  user_id: string;
  sign_id: string;
  completion_status: 'not_started' | 'in_progress' | 'completed';
  practice_count: number;
  accuracy: number;
  last_practiced_at: string;
}

export interface DbFeedback {
  id: string;
  user_id: string;
  translation_id: string | null;
  feedback_type:
    | 'recognition_error'
    | 'translation_rating'
    | 'feature_feedback'
    | 'accessibility_issue'
    | 'contact';
  message: string;
  rating: RecognitionFeedbackValue | null;
  status: 'open' | 'reviewed';
  created_at: string;
}

export interface DbEmergencyPhrase {
  id: string;
  phrase: string;
  description: string;
  category: string;
  sign_language: SignLanguageCode;
  media_url: string | null;
  media_key: string | null;
  created_at: string;
}

export interface DbNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: 'info' | 'success' | 'warning' | 'emergency' | 'learning';
  is_read: boolean;
  created_at: string;
}

export interface AdminDashboardStats {
  total_users: number;
  total_translations: number;
  open_feedback: number;
  type_counts: Record<string, number>;
  daily_counts: Array<{ day: string; text: number; voice: number; sign: number }>;
}

export interface TranslationRecord {
  id: string;
  type: TranslationType;
  inputText: string;
  outputText: string;
  signLanguage: SignLanguageCode;
  spokenLanguage: SpokenLanguageCode;
  timestamp: string;
  status: string;
  isFavorite: boolean;
  category?: string;
  confidence?: number;
  feedback?: RecognitionFeedbackValue;
}

export type LearningCategory =
  | 'Alphabet'
  | 'Numbers'
  | 'Greetings'
  | 'Daily Phrases'
  | 'Family'
  | 'Emergency'
  | 'Medical';

export interface LearningSign {
  id: string;
  name: string;
  category: LearningCategory;
  language: SignLanguageCode;
  meaning: string;
  description: string;
  handshape: string;
  usageExample: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Essential';
  pose: AvatarPose;
}

export interface AccessibilitySettings {
  highContrast: boolean;
  largeFont: boolean;
  reducedMotion: boolean;
  keyboardHints: boolean;
  screenReaderVerbose: boolean;
}

export interface NotificationSettings {
  translationAlerts: boolean;
  learningReminders: boolean;
  productUpdates: boolean;
  soundFeedback: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  preferredSignLanguage: SignLanguageCode;
  preferredSpokenLanguage: SpokenLanguageCode;
  userType: UserType;
  role: UserRole;
  avatarInitials: string;
  avatarUrl?: string | null;
  joinedAt: string;
  streakDays: number;
  practicedSignsCount: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info' | 'warning';
}
