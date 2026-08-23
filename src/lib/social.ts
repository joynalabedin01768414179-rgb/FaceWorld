import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/* ------------------------------------------------------------------ *
 * Types — everything here comes from the real database, never demo data
 * ------------------------------------------------------------------ */

export type SocialProfile = {
  id: string;
  handle: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  avatarSignedUrl: string | null;
  coverSignedUrl: string | null;
};

export type PostMedia = {
  id: string;
  kind: "photo" | "video";
  url: string | null;
  mime_type: string | null;
};

export type SocialPost = {
  id: string;
  author_id: string;
  body: string;
  visibility: string;
  is_removed: boolean;
  like_count: number;
  comment_count: number;
  share_count: number;
  created_at: string;
  author: SocialProfile | null;
  media: PostMedia[];
  likedByMe: boolean;
};

export type SocialComment = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: SocialProfile | null;
};

export type SocialNotification = {
  id: string;
  kind: string;
  body: string | null;
  post_id: string | null;
  created_at: string;
  read_at: string | null;
  actor: SocialProfile | null;
};

const SIGNED_TTL = 60 * 60;

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

async function signPaths(bucket: string, paths: (string | null)[]) {
  const unique = [...new Set(paths.filter((p): p is string => !!p && !p.startsWith("http")))];
  const map = new Map<string, string>();
  if (!unique.length) return map;
  const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, SIGNED_TTL);
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) map.set(entry.path, entry.signedUrl);
  }
  return map;
}

type ProfileRow = {
  id: string;
  handle: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  cover_url: string | null;
};

async function hydrateProfiles(rows: ProfileRow[]): Promise<SocialProfile[]> {
  const avatars = await signPaths(
    "avatars",
    rows.map((r) => r.avatar_url),
  );
  const covers = await signPaths(
    "covers",
    rows.map((r) => r.cover_url),
  );
  return rows.map((r) => ({
    ...r,
    avatarSignedUrl: r.avatar_url?.startsWith("http")
      ? r.avatar_url
      : (avatars.get(r.avatar_url ?? "") ?? null),
    coverSignedUrl: r.cover_url?.startsWith("http")
      ? r.cover_url
      : (covers.get(r.cover_url ?? "") ?? null),
  }));
}

async function profilesByIds(ids: string[]) {
  const unique = [...new Set(ids)];
  const map = new Map<string, SocialProfile>();
  if (!unique.length) return map;
  const { data } = await supabase
    .from("profiles")
    .select("id, handle, display_name, bio, avatar_url, cover_url")
    .in("id", unique);
  for (const p of await hydrateProfiles((data ?? []) as ProfileRow[])) map.set(p.id, p);
  return map;
}

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString();
}

/* ------------------------------------------------------------------ *
 * Posts
 * ------------------------------------------------------------------ */

async function fetchPosts(opts: { authorId?: string; viewerId: string | null }) {
  let query = supabase
    .from("posts")
    .select(
      "id, author_id, body, visibility, is_removed, like_count, comment_count, share_count, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (opts.authorId) query = query.eq("author_id", opts.authorId);

  const { data: rows, error } = await query;
  if (error) throw new Error(error.message);
  const posts = rows ?? [];
  if (!posts.length) return [] as SocialPost[];

  const ids = posts.map((p) => p.id);
  const [authors, mediaRes, likesRes] = await Promise.all([
    profilesByIds(posts.map((p) => p.author_id)),
    supabase
      .from("post_media")
      .select("id, post_id, kind, storage_path, mime_type, position")
      .in("post_id", ids)
      .order("position", { ascending: true }),
    opts.viewerId
      ? supabase.from("post_likes").select("post_id").eq("user_id", opts.viewerId).in("post_id", ids)
      : Promise.resolve({ data: [] as { post_id: string }[] }),
  ]);

  const mediaRows = mediaRes.data ?? [];
  const signed = await signPaths(
    "post-media",
    mediaRows.map((m) => m.storage_path),
  );
  const likedSet = new Set((likesRes.data ?? []).map((l) => l.post_id));

  return posts.map<SocialPost>((p) => ({
    ...p,
    author: authors.get(p.author_id) ?? null,
    likedByMe: likedSet.has(p.id),
    media: mediaRows
      .filter((m) => m.post_id === p.id)
      .map((m) => ({
        id: m.id,
        kind: m.kind === "video" ? "video" : "photo",
        mime_type: m.mime_type,
        url: signed.get(m.storage_path) ?? null,
      })),
  }));
}

export function useFeed() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["feed", user?.id ?? null],
    queryFn: () => fetchPosts({ viewerId: user?.id ?? null }),
  });
}

export function useUserPosts(authorId: string | null | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-posts", authorId ?? null, user?.id ?? null],
    queryFn: () => fetchPosts({ authorId: authorId as string, viewerId: user?.id ?? null }),
    enabled: !!authorId,
  });
}

export function useProfileByHandle(handle: string | null | undefined) {
  return useQuery({
    queryKey: ["profile-by-handle", handle?.toLowerCase() ?? null],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, handle, display_name, bio, avatar_url, cover_url")
        .ilike("handle", handle as string)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const [hydrated] = await hydrateProfiles([data as ProfileRow]);
      return hydrated ?? null;
    },
    enabled: !!handle,
  });
}

export function useProfileDirectory(term: string) {
  return useQuery({
    queryKey: ["profile-directory", term.trim().toLowerCase()],
    queryFn: async () => {
      let query = supabase
        .from("profiles")
        .select("id, handle, display_name, bio, avatar_url, cover_url")
        .order("created_at", { ascending: false })
        .limit(30);
      const t = term.trim();
      if (t) query = query.or(`handle.ilike.%${t}%,display_name.ilike.%${t}%`);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return hydrateProfiles((data ?? []) as ProfileRow[]);
    },
  });
}

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

export function mediaKindOf(file: File): "photo" | "video" | null {
  if (file.type.startsWith("image/")) return "photo";
  if (file.type.startsWith("video/")) return "video";
  return null;
}

export function validateMediaFile(file: File): string | null {
  const kind = mediaKindOf(file);
  if (!kind) return "Only photos and videos can be attached.";
  if (kind === "photo" && file.size > MAX_IMAGE_BYTES) return "Photos must be under 15 MB.";
  if (kind === "video" && file.size > MAX_VIDEO_BYTES) return "Videos must be under 200 MB.";
  return null;
}

function extOf(file: File) {
  const fromName = file.name.split(".").pop();
  if (fromName && fromName.length <= 5) return fromName.toLowerCase();
  return file.type.startsWith("video/") ? "mp4" : "jpg";
}

export function useCreatePost() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      body: string;
      files: File[];
      visibility?: "public" | "followers" | "private";
      onProgress?: (done: number, total: number) => void;
    }) => {
      if (!user) throw new Error("Please log in to post on FaceWorld.");
      if (!input.body.trim() && input.files.length === 0)
        throw new Error("Write something or attach a photo/video.");

      for (const file of input.files) {
        const problem = validateMediaFile(file);
        if (problem) throw new Error(problem);
      }

      const { data: post, error } = await supabase
        .from("posts")
        .insert({
          author_id: user.id,
          body: input.body.trim(),
          visibility: input.visibility ?? "public",
        })
        .select("id")
        .single();
      if (error || !post) {
        console.error("FACEWORLD_POST_INSERT_ERROR", {
          message: error?.message,
          code: error?.code,
          details: error?.details,
          hint: error?.hint,
        });
        throw new Error(
          [
            error?.message ?? "Could not save your post.",
            error?.code ? `code=${error.code}` : "",
            error?.details ? `details=${error.details}` : "",
            error?.hint ? `hint=${error.hint}` : "",
          ]
            .filter(Boolean)
            .join(" | "),
        );
      }

      const uploaded: string[] = [];
      try {
        for (const [i, file] of input.files.entries()) {
          const path = `${user.id}/${post.id}/${Date.now()}-${i}.${extOf(file)}`;
          const up = await supabase.storage
            .from("post-media")
            .upload(path, file, { contentType: file.type, upsert: false });
          if (up.error) throw new Error(`Upload failed: ${up.error.message}`);
          uploaded.push(path);
          const ins = await supabase.from("post_media").insert({
            post_id: post.id,
            author_id: user.id,
            kind: mediaKindOf(file) ?? "photo",
            storage_path: path,
            mime_type: file.type,
            byte_size: file.size,
            position: i,
          });
          if (ins.error) throw new Error(ins.error.message);
          input.onProgress?.(i + 1, input.files.length);
        }
      } catch (err) {
        // Never leave orphaned storage objects or an empty post behind.
        if (uploaded.length) await supabase.storage.from("post-media").remove(uploaded);
        await supabase.from("posts").delete().eq("id", post.id);
        throw err;
      }

      return post.id;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feed"] });
      void qc.invalidateQueries({ queryKey: ["user-posts"] });
    },
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (postId: string) => {
      const { error } = await supabase.from("posts").delete().eq("id", postId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feed"] });
      void qc.invalidateQueries({ queryKey: ["user-posts"] });
    },
  });
}

export function useToggleLike() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ postId, liked }: { postId: string; liked: boolean }) => {
      if (!user) throw new Error("Please log in to like posts.");
      if (liked) {
        const { error } = await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase
          .from("post_likes")
          .insert({ post_id: postId, user_id: user.id });
        if (error && error.code !== "23505") throw new Error(error.message);
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feed"] });
      void qc.invalidateQueries({ queryKey: ["user-posts"] });
    },
  });
}

export function useComments(postId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["comments", postId],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("id, post_id, author_id, body, created_at")
        .eq("post_id", postId)
        .eq("is_removed", false)
        .order("created_at", { ascending: true });
      if (error) throw new Error(error.message);
      const rows = data ?? [];
      const authors = await profilesByIds(rows.map((r) => r.author_id));
      return rows.map<SocialComment>((r) => ({ ...r, author: authors.get(r.author_id) ?? null }));
    },
  });
}

export function useAddComment(postId: string) {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      if (!user) throw new Error("Please log in to comment.");
      const text = body.trim();
      if (!text) throw new Error("Write a comment first.");
      const { error } = await supabase
        .from("comments")
        .insert({ post_id: postId, author_id: user.id, body: text.slice(0, 1000) });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["comments", postId] });
      void qc.invalidateQueries({ queryKey: ["feed"] });
      void qc.invalidateQueries({ queryKey: ["user-posts"] });
    },
  });
}

export function useSharePost() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ postId, channel }: { postId: string; channel?: string }) => {
      if (!user) throw new Error("Please log in to share.");
      const { error } = await supabase
        .from("post_shares")
        .insert({ post_id: postId, user_id: user.id, channel: channel ?? "link" });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feed"] });
      void qc.invalidateQueries({ queryKey: ["user-posts"] });
    },
  });
}

/* ------------------------------------------------------------------ *
 * Follows
 * ------------------------------------------------------------------ */

export function useFollowStats(profileId: string | null | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["follow-stats", profileId ?? null, user?.id ?? null],
    enabled: !!profileId,
    queryFn: async () => {
      const [followers, following, mine] = await Promise.all([
        supabase
          .from("follows")
          .select("follower_id", { count: "exact", head: true })
          .eq("following_id", profileId as string),
        supabase
          .from("follows")
          .select("following_id", { count: "exact", head: true })
          .eq("follower_id", profileId as string),
        user
          ? supabase
              .from("follows")
              .select("follower_id")
              .eq("follower_id", user.id)
              .eq("following_id", profileId as string)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      return {
        followers: followers.count ?? 0,
        following: following.count ?? 0,
        isFollowing: !!mine.data,
      };
    },
  });
}

export function useToggleFollow() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      profileId,
      isFollowing,
    }: {
      profileId: string;
      isFollowing: boolean;
    }) => {
      if (!user) throw new Error("Please log in to follow people.");
      if (user.id === profileId) throw new Error("You can't follow yourself.");
      if (isFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", user.id)
          .eq("following_id", profileId);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase
          .from("follows")
          .insert({ follower_id: user.id, following_id: profileId });
        if (error && error.code !== "23505") throw new Error(error.message);
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["follow-stats"] });
      void qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });
}

/* ------------------------------------------------------------------ *
 * Notifications
 * ------------------------------------------------------------------ */

export function useNotifications() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["notifications", user?.id ?? null],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, kind, body, post_id, actor_id, read_at, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw new Error(error.message);
      const rows = data ?? [];
      const actors = await profilesByIds(rows.map((r) => r.actor_id).filter((v): v is string => !!v));
      return rows.map<SocialNotification>((r) => ({
        id: r.id,
        kind: r.kind,
        body: r.body,
        post_id: r.post_id,
        read_at: r.read_at,
        created_at: r.created_at,
        actor: r.actor_id ? (actors.get(r.actor_id) ?? null) : null,
      }));
    },
  });
}

export function useMarkNotificationsRead() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!user) return;
      await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .is("read_at", null);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

/* ------------------------------------------------------------------ *
 * Messaging
 * ------------------------------------------------------------------ */

export type ConversationSummary = {
  id: string;
  last_message_at: string;
  other: SocialProfile | null;
  lastMessage: string | null;
  unread: number;
};

export function useConversations() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["conversations", user?.id ?? null],
    enabled: !!user,
    queryFn: async (): Promise<ConversationSummary[]> => {
      const { data: convos, error } = await supabase
        .from("conversations")
        .select("id, last_message_at")
        .order("last_message_at", { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);
      const rows = convos ?? [];
      if (!rows.length) return [];
      const ids = rows.map((c) => c.id);
      const [parts, msgs] = await Promise.all([
        supabase
          .from("conversation_participants")
          .select("conversation_id, user_id")
          .in("conversation_id", ids),
        supabase
          .from("messages")
          .select("conversation_id, body, sender_id, read_at, created_at")
          .in("conversation_id", ids)
          .order("created_at", { ascending: false }),
      ]);
      const others = (parts.data ?? []).filter((p) => p.user_id !== user?.id);
      const profiles = await profilesByIds(others.map((o) => o.user_id));
      return rows.map((c) => {
        const other = others.find((o) => o.conversation_id === c.id);
        const messages = (msgs.data ?? []).filter((m) => m.conversation_id === c.id);
        return {
          id: c.id,
          last_message_at: c.last_message_at,
          other: other ? (profiles.get(other.user_id) ?? null) : null,
          lastMessage: messages[0]?.body ?? null,
          unread: messages.filter((m) => m.sender_id !== user?.id && !m.read_at).length,
        };
      });
    },
  });
}

export function useMessages(conversationId: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["messages", conversationId],
    enabled: !!conversationId && !!user,
    refetchInterval: 8000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, sender_id, body, created_at, read_at")
        .eq("conversation_id", conversationId as string)
        .order("created_at", { ascending: true });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
}

export function useSendMessage(conversationId: string | null) {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      if (!user || !conversationId) throw new Error("Open a conversation first.");
      const text = body.trim();
      if (!text) return;
      const { error } = await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_id: user.id,
        body: text.slice(0, 2000),
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["messages", conversationId] });
      void qc.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useStartConversation() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (otherUserId: string) => {
      if (!user) throw new Error("Please log in to send messages.");
      if (user.id === otherUserId) throw new Error("You can't message yourself.");

      const { data: mine } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .eq("user_id", user.id);
      const myIds = (mine ?? []).map((m) => m.conversation_id);
      if (myIds.length) {
        const { data: shared } = await supabase
          .from("conversation_participants")
          .select("conversation_id")
          .eq("user_id", otherUserId)
          .in("conversation_id", myIds);
        const existing = shared?.[0]?.conversation_id;
        if (existing) return existing;
      }

      const { data: convo, error } = await supabase
        .from("conversations")
        .insert({ created_by: user.id })
        .select("id")
        .single();
      if (error || !convo) throw new Error(error?.message ?? "Could not start the conversation.");
      const { error: partError } = await supabase.from("conversation_participants").insert([
        { conversation_id: convo.id, user_id: user.id },
        { conversation_id: convo.id, user_id: otherUserId },
      ]);
      if (partError) throw new Error(partError.message);
      return convo.id;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["conversations"] }),
  });
}
