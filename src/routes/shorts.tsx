import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, MessageCircle, Play, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/faceworld/AppShell";
import { FwAvatar } from "@/components/faceworld/Avatar";
import { useFeed, type SocialPost } from "@/lib/social";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/shorts")({
  head: () => ({
    meta: [
      { title: "Shorts — FaceWorld 🌎" },
      {
        name: "description",
        content: "Watch video posts from FaceWorld creators.",
      },
    ],
  }),
  component: ShortsPage,
});

function ShortsPage() {
  const feed = useFeed();
  const [liked, setLiked] = useState<string[]>([]);

  const videoPosts = useMemo(
    () =>
      (feed.data ?? []).filter((post) =>
        post.media.some((media) => media.kind === "video" && media.url),
      ),
    [feed.data],
  );

  return (
    <AppShell title="Shorts" transparentHeader>
      <h1 className="sr-only">FaceWorld Shorts</h1>

      <div className="h-[calc(100vh-9.5rem)] snap-y snap-mandatory overflow-y-auto fw-no-scrollbar">
        {videoPosts.map((post) => (
          <ShortItem
            key={post.id}
            post={post}
            liked={liked.includes(post.id)}
            onLike={() =>
              setLiked((prev) =>
                prev.includes(post.id)
                  ? prev.filter((id) => id !== post.id)
                  : [...prev, post.id],
              )
            }
          />
        ))}

        {!feed.isLoading && videoPosts.length === 0 && (
          <div className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">
            No video posts yet.
          </div>
        )}
      </div>
    </AppShell>
  );
}

function ShortItem({
  post,
  liked,
  onLike,
}: {
  post: SocialPost;
  liked: boolean;
  onLike: () => void;
}) {
  const video = post.media.find((media) => media.kind === "video" && media.url);

  if (!video?.url) return null;

  const authorName = post.author?.display_name ?? "FaceWorld member";
  const authorHandle = post.author?.handle ?? "member";

  return (
    <section className="relative flex h-full snap-start items-end overflow-hidden bg-foreground">
      <video
        src={video.url}
        controls
        playsInline
        loop
        preload="metadata"
        className="absolute inset-0 h-full w-full object-contain"
      />

      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-foreground/85 to-transparent" />

      <div className="relative z-10 flex w-full items-end justify-between gap-4 p-4 text-background">
        <div className="min-w-0 space-y-2">
          <Link
            to="/profile/$handle"
            params={{ handle: authorHandle }}
            className="flex min-w-0 items-center gap-2"
          >
            <FwAvatar
              name={authorName}
              src={post.author?.avatarSignedUrl ?? null}
              size={36}
            />
            <span className="truncate text-sm font-bold">
              @{authorHandle}
            </span>
          </Link>

          {post.body && (
            <p className="text-sm leading-snug">{post.body}</p>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-center gap-4">
          <button
            aria-label="Like short"
            onClick={onLike}
            className="flex flex-col items-center gap-1 text-xs font-semibold"
          >
            <Heart
              className={cn(
                "h-7 w-7",
                liked && "fill-current text-like",
              )}
            />
            {post.like_count + (liked ? 1 : 0)}
          </button>

          <button
            aria-label="Comment on short"
            onClick={() =>
              toast("Comments", {
                description: "Open the post to join the conversation.",
              })
            }
            className="flex flex-col items-center gap-1 text-xs font-semibold"
          >
            <MessageCircle className="h-7 w-7" />
            {post.comment_count}
          </button>

          <button
            aria-label="Share short"
            onClick={() => toast.success("Short shared")}
            className="flex flex-col items-center gap-1 text-xs font-semibold"
          >
            <Send className="h-7 w-7" />
            Share
          </button>
        </div>
      </div>
    </section>
  );
}
