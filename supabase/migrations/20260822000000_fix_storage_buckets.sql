-- FaceWorld: required Storage buckets
-- Non-destructive: creates buckets only if they do not already exist.

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('post-media', 'post-media', false),
  ('covers', 'covers', false),
  ('avatars', 'avatars', false)
ON CONFLICT (id) DO NOTHING;
