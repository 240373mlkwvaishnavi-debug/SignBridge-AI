ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notification_preferences JSONB NOT NULL
  DEFAULT '{"translationAlerts":true,"learningReminders":true,"productUpdates":false,"soundFeedback":true}'::jsonb;

GRANT UPDATE (notification_preferences) ON public.profiles TO authenticated;