import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/faceworld/AppShell";
import { Composer } from "@/components/faceworld/Composer";
import { PostCard } from "@/components/faceworld/PostCard";
import { StoryRail } from "@/components/faceworld/StoryRail";
import { useFaceWorld } from "@/lib/faceworld-store";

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
    ],
  }),
  component: HomeFeed,
});

function HomeFeed() {
  const { posts } = useFaceWorld();

  return (
    <AppShell>
      <h1 className="sr-only">FaceWorld home feed</h1>
      <div className="space-y-3 p-3">
        <StoryRail />
        <Composer />
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
        <p className="py-6 text-center text-xs text-muted-foreground">
          You're all caught up on FaceWorld 🌎
        </p>
      </div>
    </AppShell>
  );
}
