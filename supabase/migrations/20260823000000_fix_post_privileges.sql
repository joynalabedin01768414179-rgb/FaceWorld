-- FaceWorld: ensure authenticated users can create and manage posts/media.
-- Non-destructive: grants table privileges only.

GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.post_media TO authenticated;
