import postFriends from "@/assets/post-friends.jpg";
import postCoffee from "@/assets/post-coffee.jpg";
import reelSkate from "@/assets/reel-skate.jpg";
import reelCook from "@/assets/reel-cook.jpg";

export type User = {
  handle: string;
  name: string;
  bio: string;
  tint: string;
  followers: number;
  following: number;
};

export type Comment = {
  id: string;
  handle: string;
  text: string;
  time: string;
};

export type Post = {
  id: string;
  handle: string;
  time: string;
  text: string;
  media?: { type: "photo" | "video"; src: string } | undefined;
  likes: number;
  liked: boolean;
  shares: number;
  comments: Comment[];
};

export type Story = { id: string; handle: string; seen: boolean };

export type Reel = {
  id: string;
  handle: string;
  poster: string;
  caption: string;
  likes: number;
  comments: number;
  soundtrack: string;
};

export type Notification = {
  id: string;
  handle: string;
  kind: "like" | "comment" | "follow" | "mention";
  text: string;
  time: string;
  unread: boolean;
};

export const currentUser = "you";

export const users: User[] = [
  {
    handle: "you",
    name: "Joynal Abedin",
    bio: "Building things on FaceWorld 🌎 · Dhaka",
    tint: "var(--fw-tint-1)",
    followers: 1284,
    following: 312,
  },
  {
    handle: "amelia",
    name: "Amelia Rahman",
    bio: "Photographer. Rooftop sunsets are my religion.",
    tint: "var(--fw-tint-2)",
    followers: 24500,
    following: 480,
  },
  {
    handle: "devkabir",
    name: "Kabir Hossain",
    bio: "Frontend dev · coffee-powered",
    tint: "var(--fw-tint-3)",
    followers: 8210,
    following: 190,
  },
  {
    handle: "maya",
    name: "Maya Sultana",
    bio: "Street food hunter 🍜 Short videos daily",
    tint: "var(--fw-tint-4)",
    followers: 61200,
    following: 233,
  },
  {
    handle: "arif",
    name: "Arif Chowdhury",
    bio: "Skateboards & city noise",
    tint: "var(--fw-tint-5)",
    followers: 4120,
    following: 640,
  },
];

export const initialFollowing: string[] = ["amelia", "devkabir"];

export const initialPosts: Post[] = [
  {
    id: "p1",
    handle: "amelia",
    time: "12m",
    text: "Golden hour with the whole crew on the rooftop. Some evenings just refuse to end. 🌇",
    media: { type: "photo", src: postFriends },
    likes: 1842,
    liked: false,
    shares: 64,
    comments: [
      { id: "c1", handle: "maya", text: "This light is unreal 😍", time: "8m" },
      { id: "c2", handle: "arif", text: "Invite me next time!", time: "5m" },
    ],
  },
  {
    id: "p2",
    handle: "devkabir",
    time: "1h",
    text: "Shipped a redesign, drank four coffees, regret nothing. What's everyone building this week?",
    media: { type: "photo", src: postCoffee },
    likes: 623,
    liked: true,
    shares: 12,
    comments: [{ id: "c3", handle: "you", text: "Clean setup 🔥", time: "40m" }],
  },
  {
    id: "p3",
    handle: "maya",
    time: "3h",
    text: "New short: 60 seconds of noodle chaos. Watch it in FaceWorld Shorts 🍜",
    media: { type: "video", src: reelCook },
    likes: 9120,
    liked: false,
    shares: 480,
    comments: [{ id: "c4", handle: "amelia", text: "Making this tonight", time: "2h" }],
  },
  {
    id: "p4",
    handle: "arif",
    time: "5h",
    text: "Landed it on the eleventh try. The plaza crowd went wild. 🛹",
    media: { type: "video", src: reelSkate },
    likes: 3310,
    liked: false,
    shares: 88,
    comments: [],
  },
];

export const stories: Story[] = [
  { id: "s0", handle: "you", seen: false },
  { id: "s1", handle: "amelia", seen: false },
  { id: "s2", handle: "maya", seen: false },
  { id: "s3", handle: "devkabir", seen: true },
  { id: "s4", handle: "arif", seen: true },
];

export const reels: Reel[] = [
  {
    id: "r1",
    handle: "arif",
    poster: reelSkate,
    caption: "Plaza lines, no bails. 🛹 #shorts",
    likes: 12400,
    comments: 318,
    soundtrack: "City Noise — Loop 04",
  },
  {
    id: "r2",
    handle: "maya",
    poster: reelCook,
    caption: "Wok tossing 101 🍜 sound on!",
    likes: 48200,
    comments: 1204,
    soundtrack: "Kitchen Beat — Maya",
  },
];

export const notifications: Notification[] = [
  {
    id: "n1",
    handle: "amelia",
    kind: "like",
    text: "liked your post about the new design system.",
    time: "4m",
    unread: true,
  },
  {
    id: "n2",
    handle: "maya",
    kind: "follow",
    text: "started following you.",
    time: "22m",
    unread: true,
  },
  {
    id: "n3",
    handle: "devkabir",
    kind: "comment",
    text: "commented: “this is exactly what I needed today”",
    time: "1h",
    unread: true,
  },
  {
    id: "n4",
    handle: "arif",
    kind: "mention",
    text: "mentioned you in a comment on a short video.",
    time: "6h",
    unread: false,
  },
];

export const trending = [
  "#FaceWorldShorts",
  "#GoldenHour",
  "#DhakaEats",
  "#BuildInPublic",
  "#SkateLife",
];

export function getUser(handle: string): User {
  return users.find((u) => u.handle === handle) ?? (users[0] as User);
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function compact(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return `${n}`;
}
