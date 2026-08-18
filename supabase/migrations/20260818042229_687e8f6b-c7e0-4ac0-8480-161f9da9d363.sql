-- ============================================================
-- FaceWorld: real social data foundation (non-destructive)
-- ============================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cover_url TEXT;

-- ---------- POSTS ----------
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL DEFAULT 'public',
  is_removed BOOLEAN NOT NULL DEFAULT false,
  like_count INTEGER NOT NULL DEFAULT 0,
  comment_count INTEGER NOT NULL DEFAULT 0,
  share_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS posts_author_created_idx ON public.posts(author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS posts_created_idx ON public.posts(created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT SELECT ON public.posts TO anon;
GRANT ALL ON public.posts TO service_role;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- ---------- POST MEDIA ----------
CREATE TABLE IF NOT EXISTS public.post_media (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT,
  byte_size BIGINT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS post_media_post_idx ON public.post_media(post_id);
CREATE INDEX IF NOT EXISTS post_media_author_idx ON public.post_media(author_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.post_media TO authenticated;
GRANT SELECT ON public.post_media TO anon;
GRANT ALL ON public.post_media TO service_role;
ALTER TABLE public.post_media ENABLE ROW LEVEL SECURITY;

-- ---------- FOLLOWS ----------
CREATE TABLE IF NOT EXISTS public.follows (
  follower_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id)
);
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT SELECT ON public.follows TO anon;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

-- ---------- LIKES ----------
CREATE TABLE IF NOT EXISTS public.post_likes (
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.post_likes TO authenticated;
GRANT SELECT ON public.post_likes TO anon;
GRANT ALL ON public.post_likes TO service_role;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

-- ---------- COMMENTS ----------
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_removed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS comments_post_idx ON public.comments(post_id, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comments TO authenticated;
GRANT SELECT ON public.comments TO anon;
GRANT ALL ON public.comments TO service_role;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- ---------- SHARES ----------
CREATE TABLE IF NOT EXISTS public.post_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS post_shares_post_idx ON public.post_shares(post_id);
GRANT SELECT, INSERT, DELETE ON public.post_shares TO authenticated;
GRANT SELECT ON public.post_shares TO anon;
GRANT ALL ON public.post_shares TO service_role;
ALTER TABLE public.post_shares ENABLE ROW LEVEL SECURITY;

-- ---------- NOTIFICATIONS ----------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  body TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user_idx ON public.notifications(user_id, created_at DESC);
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ---------- MESSAGING ----------
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.conversation_participants (
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON public.messages(conversation_id, created_at);

GRANT SELECT, INSERT, UPDATE ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
GRANT SELECT, INSERT, DELETE ON public.conversation_participants TO authenticated;
GRANT ALL ON public.conversation_participants TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- ---------- SECURITY EVENTS ----------
CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT,
  event TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  ip TEXT,
  user_agent TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS security_events_created_idx ON public.security_events(created_at DESC);
GRANT SELECT ON public.security_events TO authenticated;
GRANT ALL ON public.security_events TO service_role;
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Helper: can the current user see a given post?
-- ============================================================
CREATE OR REPLACE FUNCTION public.can_view_post(_post_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.posts p
    WHERE p.id = _post_id
      AND (
        (p.is_removed = false AND p.visibility = 'public')
        OR p.author_id = auth.uid()
        OR public.is_admin(auth.uid())
        OR (
          p.is_removed = false AND p.visibility = 'followers'
          AND EXISTS (
            SELECT 1 FROM public.follows f
            WHERE f.following_id = p.author_id AND f.follower_id = auth.uid()
          )
        )
      )
  )
$$;
REVOKE ALL ON FUNCTION public.can_view_post(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_post(UUID) TO anon, authenticated, service_role;

-- ============================================================
-- POLICIES
-- ============================================================

-- posts
DROP POLICY IF EXISTS "Public posts are readable" ON public.posts;
CREATE POLICY "Public posts are readable" ON public.posts FOR SELECT TO anon, authenticated
  USING (is_removed = false AND visibility = 'public');
DROP POLICY IF EXISTS "Authors read own posts" ON public.posts;
CREATE POLICY "Authors read own posts" ON public.posts FOR SELECT TO authenticated
  USING (author_id = auth.uid());
DROP POLICY IF EXISTS "Followers read follower posts" ON public.posts;
CREATE POLICY "Followers read follower posts" ON public.posts FOR SELECT TO authenticated
  USING (
    is_removed = false AND visibility = 'followers'
    AND EXISTS (SELECT 1 FROM public.follows f WHERE f.following_id = posts.author_id AND f.follower_id = auth.uid())
  );
DROP POLICY IF EXISTS "Admins read all posts" ON public.posts;
CREATE POLICY "Admins read all posts" ON public.posts FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Users create own posts" ON public.posts;
CREATE POLICY "Users create own posts" ON public.posts FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS "Authors update own posts" ON public.posts;
CREATE POLICY "Authors update own posts" ON public.posts FOR UPDATE TO authenticated
  USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS "Admins moderate posts" ON public.posts;
CREATE POLICY "Admins moderate posts" ON public.posts FOR UPDATE TO authenticated
  USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Authors delete own posts" ON public.posts;
CREATE POLICY "Authors delete own posts" ON public.posts FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin(auth.uid()));

-- post_media
DROP POLICY IF EXISTS "Media follows post visibility" ON public.post_media;
CREATE POLICY "Media follows post visibility" ON public.post_media FOR SELECT TO anon, authenticated
  USING (public.can_view_post(post_id));
DROP POLICY IF EXISTS "Users attach own media" ON public.post_media;
CREATE POLICY "Users attach own media" ON public.post_media FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.author_id = auth.uid()));
DROP POLICY IF EXISTS "Users delete own media" ON public.post_media;
CREATE POLICY "Users delete own media" ON public.post_media FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin(auth.uid()));

-- follows
DROP POLICY IF EXISTS "Follows are readable" ON public.follows;
CREATE POLICY "Follows are readable" ON public.follows FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Users follow as themselves" ON public.follows;
CREATE POLICY "Users follow as themselves" ON public.follows FOR INSERT TO authenticated
  WITH CHECK (follower_id = auth.uid() AND follower_id <> following_id);
DROP POLICY IF EXISTS "Users unfollow themselves" ON public.follows;
CREATE POLICY "Users unfollow themselves" ON public.follows FOR DELETE TO authenticated
  USING (follower_id = auth.uid());

-- post_likes
DROP POLICY IF EXISTS "Likes follow post visibility" ON public.post_likes;
CREATE POLICY "Likes follow post visibility" ON public.post_likes FOR SELECT TO anon, authenticated
  USING (public.can_view_post(post_id));
DROP POLICY IF EXISTS "Users like as themselves" ON public.post_likes;
CREATE POLICY "Users like as themselves" ON public.post_likes FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.can_view_post(post_id));
DROP POLICY IF EXISTS "Users remove own likes" ON public.post_likes;
CREATE POLICY "Users remove own likes" ON public.post_likes FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- comments
DROP POLICY IF EXISTS "Comments follow post visibility" ON public.comments;
CREATE POLICY "Comments follow post visibility" ON public.comments FOR SELECT TO anon, authenticated
  USING (public.can_view_post(post_id) AND (is_removed = false OR author_id = auth.uid() OR public.is_admin(auth.uid())));
DROP POLICY IF EXISTS "Users comment as themselves" ON public.comments;
CREATE POLICY "Users comment as themselves" ON public.comments FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND public.can_view_post(post_id));
DROP POLICY IF EXISTS "Authors update own comments" ON public.comments;
CREATE POLICY "Authors update own comments" ON public.comments FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin(auth.uid()))
  WITH CHECK (author_id = auth.uid() OR public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Authors delete own comments" ON public.comments;
CREATE POLICY "Authors delete own comments" ON public.comments FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin(auth.uid()));

-- post_shares
DROP POLICY IF EXISTS "Shares follow post visibility" ON public.post_shares;
CREATE POLICY "Shares follow post visibility" ON public.post_shares FOR SELECT TO anon, authenticated
  USING (public.can_view_post(post_id));
DROP POLICY IF EXISTS "Users share as themselves" ON public.post_shares;
CREATE POLICY "Users share as themselves" ON public.post_shares FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.can_view_post(post_id));
DROP POLICY IF EXISTS "Users remove own shares" ON public.post_shares;
CREATE POLICY "Users remove own shares" ON public.post_shares FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- notifications
DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
CREATE POLICY "Users read own notifications" ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "Users delete own notifications" ON public.notifications;
CREATE POLICY "Users delete own notifications" ON public.notifications FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- conversations / participants / messages
DROP POLICY IF EXISTS "Participants read conversations" ON public.conversations;
CREATE POLICY "Participants read conversations" ON public.conversations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id = conversations.id AND cp.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users create conversations" ON public.conversations;
CREATE POLICY "Users create conversations" ON public.conversations FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());
DROP POLICY IF EXISTS "Participants touch conversations" ON public.conversations;
CREATE POLICY "Participants touch conversations" ON public.conversations FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id = conversations.id AND cp.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id = conversations.id AND cp.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users read own participation" ON public.conversation_participants;
CREATE POLICY "Users read own participation" ON public.conversation_participants FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_participants.conversation_id AND c.created_by = auth.uid()
  ));
DROP POLICY IF EXISTS "Creators add participants" ON public.conversation_participants;
CREATE POLICY "Creators add participants" ON public.conversation_participants FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND c.created_by = auth.uid()));

DROP POLICY IF EXISTS "Participants read messages" ON public.messages;
CREATE POLICY "Participants read messages" ON public.messages FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id = messages.conversation_id AND cp.user_id = auth.uid()));
DROP POLICY IF EXISTS "Participants send messages" ON public.messages;
CREATE POLICY "Participants send messages" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id = conversation_id AND cp.user_id = auth.uid()));
DROP POLICY IF EXISTS "Recipients mark messages read" ON public.messages;
CREATE POLICY "Recipients mark messages read" ON public.messages FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id = messages.conversation_id AND cp.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id = messages.conversation_id AND cp.user_id = auth.uid()));

-- security_events: admins only
DROP POLICY IF EXISTS "Admins read security events" ON public.security_events;
CREATE POLICY "Admins read security events" ON public.security_events FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================
-- COUNTER + NOTIFICATION TRIGGERS
-- ============================================================
CREATE OR REPLACE FUNCTION public.tg_post_likes_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET like_count = like_count + 1 WHERE id = NEW.post_id;
    INSERT INTO public.notifications (user_id, actor_id, kind, post_id)
    SELECT p.author_id, NEW.user_id, 'like', NEW.post_id FROM public.posts p
    WHERE p.id = NEW.post_id AND p.author_id <> NEW.user_id;
    RETURN NEW;
  ELSE
    UPDATE public.posts SET like_count = GREATEST(like_count - 1, 0) WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
END; $$;
DROP TRIGGER IF EXISTS post_likes_count ON public.post_likes;
CREATE TRIGGER post_likes_count AFTER INSERT OR DELETE ON public.post_likes
FOR EACH ROW EXECUTE FUNCTION public.tg_post_likes_count();

CREATE OR REPLACE FUNCTION public.tg_comments_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET comment_count = comment_count + 1 WHERE id = NEW.post_id;
    INSERT INTO public.notifications (user_id, actor_id, kind, post_id, comment_id, body)
    SELECT p.author_id, NEW.author_id, 'comment', NEW.post_id, NEW.id, left(NEW.body, 140)
    FROM public.posts p WHERE p.id = NEW.post_id AND p.author_id <> NEW.author_id;
    RETURN NEW;
  ELSE
    UPDATE public.posts SET comment_count = GREATEST(comment_count - 1, 0) WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
END; $$;
DROP TRIGGER IF EXISTS comments_count ON public.comments;
CREATE TRIGGER comments_count AFTER INSERT OR DELETE ON public.comments
FOR EACH ROW EXECUTE FUNCTION public.tg_comments_count();

CREATE OR REPLACE FUNCTION public.tg_shares_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.posts SET share_count = share_count + 1 WHERE id = NEW.post_id;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS shares_count ON public.post_shares;
CREATE TRIGGER shares_count AFTER INSERT ON public.post_shares
FOR EACH ROW EXECUTE FUNCTION public.tg_shares_count();

CREATE OR REPLACE FUNCTION public.tg_follow_notify()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, actor_id, kind)
  VALUES (NEW.following_id, NEW.follower_id, 'follow');
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS follow_notify ON public.follows;
CREATE TRIGGER follow_notify AFTER INSERT ON public.follows
FOR EACH ROW EXECUTE FUNCTION public.tg_follow_notify();

CREATE OR REPLACE FUNCTION public.tg_message_touch()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id;
  INSERT INTO public.notifications (user_id, actor_id, kind, body)
  SELECT cp.user_id, NEW.sender_id, 'message', left(NEW.body, 140)
  FROM public.conversation_participants cp
  WHERE cp.conversation_id = NEW.conversation_id AND cp.user_id <> NEW.sender_id;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS message_touch ON public.messages;
CREATE TRIGGER message_touch AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.tg_message_touch();

DROP TRIGGER IF EXISTS posts_set_updated_at ON public.posts;
CREATE TRIGGER posts_set_updated_at BEFORE UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS comments_set_updated_at ON public.comments;
CREATE TRIGGER comments_set_updated_at BEFORE UPDATE ON public.comments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- OWNER ROLE PROTECTION
-- ============================================================
CREATE OR REPLACE FUNCTION public.tg_protect_owner_role()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.role = 'owner' THEN
    RAISE EXCEPTION 'The owner role is permanent and cannot be removed';
  END IF;
  IF TG_OP = 'UPDATE' AND (OLD.role = 'owner' OR NEW.role = 'owner') THEN
    RAISE EXCEPTION 'The owner role cannot be modified';
  END IF;
  RETURN COALESCE(NEW, OLD);
END; $$;
DROP TRIGGER IF EXISTS protect_owner_role ON public.user_roles;
CREATE TRIGGER protect_owner_role BEFORE UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.tg_protect_owner_role();

-- ============================================================
-- STORAGE POLICIES for private post-media + covers buckets
-- ============================================================
DROP POLICY IF EXISTS "Signed-in users read post media" ON storage.objects;
CREATE POLICY "Signed-in users read post media" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('post-media', 'covers'));

DROP POLICY IF EXISTS "Users upload own post media" ON storage.objects;
CREATE POLICY "Users upload own post media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('post-media', 'covers') AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users update own post media" ON storage.objects;
CREATE POLICY "Users update own post media" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id IN ('post-media', 'covers') AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id IN ('post-media', 'covers') AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users delete own post media" ON storage.objects;
CREATE POLICY "Users delete own post media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id IN ('post-media', 'covers') AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin(auth.uid())));