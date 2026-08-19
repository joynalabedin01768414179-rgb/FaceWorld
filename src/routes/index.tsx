import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/faceworld/AppShell";
import { Composer } from "@/components/faceworld/Composer";
import { PostCard } from "@/components/faceworld/PostCard";
import { StoryRail } from "@/components/faceworld/StoryRail";
import { useFeed } from "@/lib/social";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FaceWorld 🌎 — Your social home feed" },
      {
        name: "description",
        content:
          "FaceWorld is a mobile-first social network: share text, photo and video posts, stories, shorts, and keep up with friends.",
      },
      { property: "og:title", content: "FaceWorld 🌎 — Your social home feed" },
      {
        property: "og:description",
        content: "Share posts, stories and shorts with friends on FaceWorld.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomeFeed,
});

function HomeFeed() {
  const feed = useFeed();

  return (
    <AppShell>
      <h1 className="sr-only">FaceWorld home feed</h1>
      <div className="space-y-3 p-3">
        <StoryRail />
        <Composer />

        {feed.isLoading && (
          <p className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your feed…
          </p>
        )}
        {feed.isError && (
          <p role="alert" className="fw-card p-4 text-sm text-like">
            Could not load the feed. Pull down to retry.
          </p>
        )}

        {(feed.data ?? []).map((post) => (
          <PostCard key={post.id} post={post} />
        ))}

        {!feed.isLoading && (feed.data ?? []).length === 0 && (
          <p className="fw-card p-6 text-center text-sm text-muted-foreground">
            No posts yet — be the first to post on FaceWorld 🌎
          </p>
        )}

        {(feed.data ?? []).length > 0 && (
          <p className="py-6 text-center text-xs text-muted-foreground">
            You're all caught up on FaceWorld 🌎
          </p>
        )}
      </div>
    </AppShell>
  );
}
