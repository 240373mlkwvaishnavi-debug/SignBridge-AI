-- SignBridge AI Core Schema, RLS Security Policies, Admin RPC, Storage RLS, and Sample Seed Data

-- ============================================================================
-- 1. TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  avatar_key TEXT,
  user_type TEXT NOT NULL DEFAULT 'Hearing'
    CHECK (user_type IN ('Deaf', 'Hard of Hearing', 'Hearing', 'Other')),
  preferred_sign_language TEXT NOT NULL DEFAULT 'ISL'
    CHECK (preferred_sign_language IN ('ISL', 'ASL', 'BSL')),
  preferred_spoken_language TEXT NOT NULL DEFAULT 'en'
    CHECK (preferred_spoken_language IN ('en', 'hi', 'mr')),
  role TEXT NOT NULL DEFAULT 'user'
    CHECK (role IN ('user', 'admin')),
  streak_days INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

CREATE TABLE IF NOT EXISTS public.translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  translation_type TEXT NOT NULL
    CHECK (translation_type IN ('text_to_sign', 'voice_to_sign', 'sign_to_text', 'sign_to_voice')),
  source_text TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  source_language TEXT NOT NULL DEFAULT 'en',
  target_language TEXT NOT NULL DEFAULT 'ISL',
  status TEXT NOT NULL DEFAULT 'completed',
  confidence_score NUMERIC(4,3),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_translations_user_created
  ON public.translations(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_translations_type
  ON public.translations(translation_type);

CREATE TABLE IF NOT EXISTS public.translation_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  translation_id UUID REFERENCES public.translations(id) ON DELETE CASCADE,
  bucket_name TEXT NOT NULL DEFAULT 'voice-recordings',
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_translation_files_user_trans
  ON public.translation_files(user_id, translation_id);

CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  translation_id UUID NOT NULL REFERENCES public.translations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, translation_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user_created
  ON public.favorites(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.learning_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sign_language TEXT NOT NULL DEFAULT 'ISL'
    CHECK (sign_language IN ('ISL', 'ASL', 'BSL')),
  thumbnail_url TEXT,
  thumbnail_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (name, sign_language)
);

CREATE TABLE IF NOT EXISTS public.learning_signs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.learning_categories(id) ON DELETE SET NULL,
  sign_name TEXT NOT NULL,
  meaning TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  handshape TEXT NOT NULL DEFAULT '',
  usage_example TEXT NOT NULL DEFAULT '',
  sign_language TEXT NOT NULL DEFAULT 'ISL'
    CHECK (sign_language IN ('ISL', 'ASL', 'BSL')),
  image_url TEXT,
  image_key TEXT,
  video_url TEXT,
  video_key TEXT,
  difficulty TEXT NOT NULL DEFAULT 'Beginner'
    CHECK (difficulty IN ('Beginner', 'Intermediate', 'Essential')),
  is_sample BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_signs_cat_lang
  ON public.learning_signs(category_id, sign_language);

CREATE TABLE IF NOT EXISTS public.learning_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  sign_id UUID NOT NULL REFERENCES public.learning_signs(id) ON DELETE CASCADE,
  completion_status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (completion_status IN ('not_started', 'in_progress', 'completed')),
  practice_count INTEGER NOT NULL DEFAULT 1,
  accuracy NUMERIC(5,2) NOT NULL DEFAULT 100.0,
  last_practiced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, sign_id)
);

CREATE INDEX IF NOT EXISTS idx_learning_progress_user
  ON public.learning_progress(user_id, last_practiced_at DESC);

CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  translation_id UUID REFERENCES public.translations(id) ON DELETE SET NULL,
  feedback_type TEXT NOT NULL
    CHECK (feedback_type IN ('recognition_error', 'translation_rating', 'feature_feedback', 'accessibility_issue', 'contact')),
  message TEXT NOT NULL DEFAULT '',
  rating TEXT CHECK (rating IN ('correct', 'partial', 'incorrect')),
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'reviewed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_user_created
  ON public.feedback(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.emergency_phrases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phrase TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Emergency',
  sign_language TEXT NOT NULL DEFAULT 'ISL'
    CHECK (sign_language IN ('ISL', 'ASL', 'BSL')),
  media_url TEXT,
  media_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (phrase, sign_language)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT NOT NULL DEFAULT 'info'
    CHECK (notification_type IN ('info', 'success', 'warning', 'emergency', 'learning')),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read
  ON public.notifications(user_id, is_read, created_at DESC);

-- ============================================================================
-- 2. SECURITY DEFINER HELPERS & TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  -- Only privileged DB/project_admin sessions (where auth.uid() is NULL) may alter role
  IF auth.uid() IS NOT NULL THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Cannot change account role';
    END IF;
    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Cannot change profile id';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_role_guard ON public.profiles;
CREATE TRIGGER trg_profiles_role_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_escalation();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

DROP TRIGGER IF EXISTS trg_learning_signs_updated_at ON public.learning_signs;
CREATE TRIGGER trg_learning_signs_updated_at
  BEFORE UPDATE ON public.learning_signs
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

-- ============================================================================
-- 3. ROW LEVEL SECURITY & GRANTS
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.profiles TO authenticated;
GRANT UPDATE (
  full_name,
  email,
  phone,
  avatar_url,
  avatar_key,
  user_type,
  preferred_sign_language,
  preferred_spoken_language,
  streak_days
) ON public.profiles TO authenticated;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR public.is_admin());

CREATE POLICY "profiles_insert_own_user" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT auth.uid()) AND role = 'user');

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- translations
ALTER TABLE public.translations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.translations FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.translations TO authenticated;

CREATE POLICY "translations_select_own" ON public.translations
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "translations_insert_own" ON public.translations
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "translations_update_own" ON public.translations
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "translations_delete_own" ON public.translations
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- translation_files
ALTER TABLE public.translation_files ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.translation_files FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.translation_files TO authenticated;

CREATE POLICY "translation_files_owner_select" ON public.translation_files
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "translation_files_owner_insert" ON public.translation_files
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "translation_files_owner_update" ON public.translation_files
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "translation_files_owner_delete" ON public.translation_files
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- favorites
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.favorites FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;

CREATE POLICY "favorites_owner_select" ON public.favorites
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "favorites_owner_insert" ON public.favorites
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "favorites_owner_delete" ON public.favorites
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- learning_categories
ALTER TABLE public.learning_categories ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.learning_categories FROM anon, authenticated;
GRANT SELECT ON public.learning_categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.learning_categories TO authenticated;

CREATE POLICY "learning_categories_public_read" ON public.learning_categories
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "learning_categories_admin_insert" ON public.learning_categories
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "learning_categories_admin_update" ON public.learning_categories
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "learning_categories_admin_delete" ON public.learning_categories
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- learning_signs
ALTER TABLE public.learning_signs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.learning_signs FROM anon, authenticated;
GRANT SELECT ON public.learning_signs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.learning_signs TO authenticated;

CREATE POLICY "learning_signs_public_read" ON public.learning_signs
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "learning_signs_admin_insert" ON public.learning_signs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "learning_signs_admin_update" ON public.learning_signs
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "learning_signs_admin_delete" ON public.learning_signs
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- learning_progress
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.learning_progress FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_progress TO authenticated;

CREATE POLICY "learning_progress_owner_select" ON public.learning_progress
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "learning_progress_owner_insert" ON public.learning_progress
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "learning_progress_owner_update" ON public.learning_progress
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "learning_progress_owner_delete" ON public.learning_progress
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- feedback
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.feedback FROM anon, authenticated;
GRANT SELECT, INSERT ON public.feedback TO authenticated;
GRANT UPDATE (status) ON public.feedback TO authenticated;

CREATE POLICY "feedback_select_own_or_admin" ON public.feedback
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin());

CREATE POLICY "feedback_insert_own" ON public.feedback
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "feedback_admin_update_status" ON public.feedback
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- emergency_phrases
ALTER TABLE public.emergency_phrases ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.emergency_phrases FROM anon, authenticated;
GRANT SELECT ON public.emergency_phrases TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.emergency_phrases TO authenticated;

CREATE POLICY "emergency_phrases_public_read" ON public.emergency_phrases
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "emergency_phrases_admin_insert" ON public.emergency_phrases
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "emergency_phrases_admin_update" ON public.emergency_phrases
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "emergency_phrases_admin_delete" ON public.emergency_phrases
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.notifications FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;

CREATE POLICY "notifications_owner_select" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "notifications_owner_insert" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "notifications_owner_update" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "notifications_owner_delete" ON public.notifications
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ============================================================================
-- 4. ADMIN STATS RPC (Enforces admin authorization server-side)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  total_users INT;
  total_translations INT;
  open_feedback INT;
  type_counts JSONB;
  daily_counts JSONB;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin authorization required';
  END IF;

  SELECT COUNT(*) INTO total_users FROM public.profiles;
  SELECT COUNT(*) INTO total_translations FROM public.translations;
  SELECT COUNT(*) INTO open_feedback FROM public.feedback WHERE status = 'open';

  SELECT COALESCE(jsonb_object_agg(translation_type, cnt), '{}'::jsonb)
  INTO type_counts
  FROM (
    SELECT translation_type, COUNT(*)::int AS cnt
    FROM public.translations
    GROUP BY translation_type
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(d)), '[]'::jsonb)
  INTO daily_counts
  FROM (
    SELECT
      TO_CHAR(created_at::date, 'Mon DD') AS day,
      COUNT(*) FILTER (WHERE translation_type = 'text_to_sign')::int AS text,
      COUNT(*) FILTER (WHERE translation_type = 'voice_to_sign')::int AS voice,
      COUNT(*) FILTER (WHERE translation_type IN ('sign_to_text', 'sign_to_voice'))::int AS sign
    FROM public.translations
    WHERE created_at >= NOW() - INTERVAL '7 days'
    GROUP BY created_at::date
    ORDER BY created_at::date ASC
  ) d;

  RETURN jsonb_build_object(
    'total_users', total_users,
    'total_translations', total_translations,
    'open_feedback', open_feedback,
    'type_counts', type_counts,
    'daily_counts', daily_counts
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO authenticated;

-- ============================================================================
-- 5. STORAGE ROW LEVEL SECURITY (storage.objects)
-- ============================================================================

ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA storage TO anon, authenticated;
GRANT SELECT ON storage.objects TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON storage.objects TO authenticated;

DROP POLICY IF EXISTS storage_objects_owner_select ON storage.objects;
DROP POLICY IF EXISTS storage_objects_owner_insert ON storage.objects;
DROP POLICY IF EXISTS storage_objects_owner_update ON storage.objects;
DROP POLICY IF EXISTS storage_objects_owner_delete ON storage.objects;

-- Public buckets read policy
CREATE POLICY "sb_storage_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (
    bucket IN ('profile-avatars', 'sign-language-images', 'sign-language-videos', 'learning-resources')
  );

-- User-scoped avatars (path: <user_id>/<filename>)
CREATE POLICY "sb_avatars_user_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket = 'profile-avatars'
    AND uploaded_by = (SELECT auth.jwt() ->> 'sub')
    AND (storage.foldername(key))[1] = (SELECT auth.jwt() ->> 'sub')
  );

CREATE POLICY "sb_avatars_user_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket = 'profile-avatars'
    AND uploaded_by = (SELECT auth.jwt() ->> 'sub')
    AND (storage.foldername(key))[1] = (SELECT auth.jwt() ->> 'sub')
  )
  WITH CHECK (
    bucket = 'profile-avatars'
    AND uploaded_by = (SELECT auth.jwt() ->> 'sub')
    AND (storage.foldername(key))[1] = (SELECT auth.jwt() ->> 'sub')
  );

CREATE POLICY "sb_avatars_user_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket = 'profile-avatars'
    AND uploaded_by = (SELECT auth.jwt() ->> 'sub')
    AND (storage.foldername(key))[1] = (SELECT auth.jwt() ->> 'sub')
  );

-- Private user buckets (voice-recordings & translation-uploads, path: <user_id>/<filename>)
CREATE POLICY "sb_private_user_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket IN ('voice-recordings', 'translation-uploads')
    AND uploaded_by = (SELECT auth.jwt() ->> 'sub')
    AND (storage.foldername(key))[1] = (SELECT auth.jwt() ->> 'sub')
  );

CREATE POLICY "sb_private_user_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket IN ('voice-recordings', 'translation-uploads')
    AND uploaded_by = (SELECT auth.jwt() ->> 'sub')
    AND (storage.foldername(key))[1] = (SELECT auth.jwt() ->> 'sub')
  );

CREATE POLICY "sb_private_user_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket IN ('voice-recordings', 'translation-uploads')
    AND uploaded_by = (SELECT auth.jwt() ->> 'sub')
    AND (storage.foldername(key))[1] = (SELECT auth.jwt() ->> 'sub')
  )
  WITH CHECK (
    bucket IN ('voice-recordings', 'translation-uploads')
    AND uploaded_by = (SELECT auth.jwt() ->> 'sub')
    AND (storage.foldername(key))[1] = (SELECT auth.jwt() ->> 'sub')
  );

CREATE POLICY "sb_private_user_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket IN ('voice-recordings', 'translation-uploads')
    AND uploaded_by = (SELECT auth.jwt() ->> 'sub')
    AND (storage.foldername(key))[1] = (SELECT auth.jwt() ->> 'sub')
  );

-- Admin-only buckets (sign-language-images, sign-language-videos, learning-resources)
CREATE POLICY "sb_admin_media_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket IN ('sign-language-images', 'sign-language-videos', 'learning-resources')
    AND public.is_admin()
  );

CREATE POLICY "sb_admin_media_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket IN ('sign-language-images', 'sign-language-videos', 'learning-resources')
    AND public.is_admin()
  )
  WITH CHECK (
    bucket IN ('sign-language-images', 'sign-language-videos', 'learning-resources')
    AND public.is_admin()
  );

CREATE POLICY "sb_admin_media_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket IN ('sign-language-images', 'sign-language-videos', 'learning-resources')
    AND public.is_admin()
  );

-- ============================================================================
-- 6. SEED SAMPLE LEARNING CATEGORIES, SAMPLE LEARNING SIGNS, AND EMERGENCY PHRASES
-- ============================================================================

INSERT INTO public.learning_categories (name, description, sign_language)
VALUES
  ('Alphabet', 'Manual alphabet fingerspelling basics (Sample Reference)', 'ASL'),
  ('Alphabet', 'Two-handed ISL manual alphabet basics (Sample Reference)', 'ISL'),
  ('Numbers', 'Counting and numeric signs 0-9 (Sample Reference)', 'ASL'),
  ('Greetings', 'Everyday polite greetings (Sample Reference)', 'ISL'),
  ('Daily Phrases', 'Common daily expressions and requests (Sample Reference)', 'ISL'),
  ('Family', 'Family and household signs (Sample Reference)', 'ASL'),
  ('Emergency', 'Critical safety and immediate assistance signs (Sample Reference)', 'ISL'),
  ('Medical', 'Hospital and clinic communication signs (Sample Reference)', 'ASL')
ON CONFLICT (name, sign_language) DO NOTHING;

INSERT INTO public.learning_signs
  (category_id, sign_name, meaning, description, handshape, usage_example, sign_language, difficulty, is_sample)
SELECT
  c.id,
  v.sign_name,
  v.meaning,
  v.description,
  v.handshape,
  v.usage_example,
  v.sign_language,
  v.difficulty,
  true
FROM (
  VALUES
    ('Greetings', 'ISL', 'Hello / Namaste (Sample)', 'Greeting someone politely', 'Bring palms together at chest level or wave with an open palm while making eye contact.', 'Flat B-palms together or open hand', 'Hello, welcome to SignBridge AI.', 'Beginner'),
    ('Daily Phrases', 'ISL', 'Water (Sample)', 'Drinking water', 'Form a drinking cup or W-hand near the mouth/chin and tilt slightly.', 'Cupped C-hand / W-hand', 'I need water, please.', 'Beginner'),
    ('Emergency', 'ISL', 'Help Me (Sample)', 'Requesting immediate assistance', 'Place a closed fist on your opposite open palm and raise both hands firmly upward.', 'Fist on flat palm', 'Help me! I need assistance right now.', 'Essential'),
    ('Alphabet', 'ISL', 'Letter B - Two-Handed (Sample)', 'ISL two-handed letter B', 'Touch thumbs and index fingers of both hands to form twin loops in front of the chest.', 'Two-handed circular loop', 'Used in ISL fingerspelling.', 'Beginner'),
    ('Alphabet', 'ASL', 'Letter A (Sample)', 'Fingerspelling letter A', 'Form a closed fist with the thumb resting neatly alongside the index finger.', 'A-handshape (one-handed)', 'Used to fingerspell names starting with A.', 'Beginner'),
    ('Numbers', 'ASL', 'Number 1 (Sample)', 'Count or quantity one', 'Extend the index finger straight upward with the remaining fingers curled.', '1-handshape', 'I need one glass of water.', 'Beginner'),
    ('Family', 'ASL', 'Family (Sample)', 'Relatives / household', 'Start with both F-hands together in front of you and sweep outward into a circle.', 'Both F-hands', 'My family is visiting this weekend.', 'Intermediate'),
    ('Medical', 'ASL', 'Need a Doctor (Sample)', 'Medical attention needed', 'Tap the inner wrist pulse point twice with your dominant fingers.', 'Modified M/D fingers on wrist', 'I need a doctor urgently.', 'Essential')
) AS v(cat_name, sign_language, sign_name, meaning, description, handshape, usage_example, difficulty)
JOIN public.learning_categories c
  ON c.name = v.cat_name AND c.sign_language = v.sign_language
WHERE NOT EXISTS (
  SELECT 1 FROM public.learning_signs ls
  WHERE ls.sign_name = v.sign_name AND ls.sign_language = v.sign_language
);

INSERT INTO public.emergency_phrases (phrase, description, category, sign_language)
VALUES
  ('Help me', 'Immediate general assistance request', 'Emergency', 'ISL'),
  ('Call an ambulance', 'Request urgent medical transport', 'Medical', 'ISL'),
  ('I need a doctor', 'Request medical examination or physician', 'Medical', 'ISL'),
  ('I need water', 'Basic hydration need', 'Daily Needs', 'ISL'),
  ('I am in danger', 'Urgent personal safety alert', 'Emergency', 'ISL'),
  ('Please contact my family', 'Request to reach emergency family contacts', 'Emergency', 'ISL')
ON CONFLICT (phrase, sign_language) DO NOTHING;
