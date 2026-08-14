import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import {
  currentUser,
  initialFollowing,
  initialPosts,
  notifications as seedNotifications,
  type Notification,
  type Post,
} from "./faceworld-data";

type Store = {
  posts: Post[];
  following: string[];
  notifications: Notification[];
  unreadCount: number;
  toggleLike: (postId: string) => void;
  addComment: (postId: string, text: string) => void;
  sharePost: (postId: string) => void;
  toggleFollow: (handle: string) => void;
  createPost: (input: { text: string; media?: Post["media"] }) => void;
  markNotificationsRead: () => void;
};

const FaceWorldContext = createContext<Store | null>(null);

export function FaceWorldProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [following, setFollowing] = useState<string[]>(initialFollowing);
  const [notifications, setNotifications] = useState<Notification[]>(seedNotifications);

  const toggleLike = useCallback((postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p,
      ),
    );
  }, []);

  const addComment = useCallback((postId: string, text: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                { id: `c-${Date.now()}`, handle: currentUser, text, time: "now" },
              ],
            }
          : p,
      ),
    );
  }, []);

  const sharePost = useCallback((postId: string) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, shares: p.shares + 1 } : p)));
  }, []);

  const toggleFollow = useCallback((handle: string) => {
    setFollowing((prev) =>
      prev.includes(handle) ? prev.filter((h) => h !== handle) : [...prev, handle],
    );
  }, []);

  const createPost = useCallback((input: { text: string; media?: Post["media"] }) => {
    setPosts((prev) => [
      {
        id: `p-${Date.now()}`,
        handle: currentUser,
        time: "now",
        text: input.text,
        media: input.media,
        likes: 0,
        liked: false,
        shares: 0,
        comments: [],
      },
      ...prev,
    ]);
  }, []);

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const value = useMemo<Store>(
    () => ({
      posts,
      following,
      notifications,
      unreadCount: notifications.filter((n) => n.unread).length,
      toggleLike,
      addComment,
      sharePost,
      toggleFollow,
      createPost,
      markNotificationsRead,
    }),
    [
      posts,
      following,
      notifications,
      toggleLike,
      addComment,
      sharePost,
      toggleFollow,
      createPost,
      markNotificationsRead,
    ],
  );

  return <FaceWorldContext.Provider value={value}>{children}</FaceWorldContext.Provider>;
}

export function useFaceWorld() {
  const ctx = useContext(FaceWorldContext);
  if (!ctx) throw new Error("useFaceWorld must be used inside FaceWorldProvider");
  return ctx;
}
