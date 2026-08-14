import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, MessageCircle, Music2, Play, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/faceworld/AppShell";
import { FwAvatar } from "@/components/faceworld/Avatar";
import { compact, getUser, reels } from "@/lib/faceworld-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/shorts")({
  head: () => ({
    meta: [
      { title: "Shorts — FaceWorld 🌎" },
      {
        name: "description",
        content: "Swipe through FaceWorld Shorts: quick vertical videos from creators you follow.",
      },
      { property: "og:title", content: "Shorts — FaceWorld 🌎" },
      {
        property: "og:description",
        content: "Swipe through quick vertical videos from FaceWorld creators.",
      },
    ],
  }),
  component: ShortsPage,
});

function ShortsPage() {
  const [liked, setLiked] = useState<string[]>([]);

  return (
    <AppShell title="Shorts" transparentHeader>
      <h1 className="sr-only">FaceWorld Shorts</h1>
      <div className="h-[calc(100vh-9.5rem)] snap-y snap-mandatory overflow-y-auto fw-no-scrollbar">
        {reels.map((reel) => {
          const user = getUser(reel.handle);
          const isLiked = liked.includes(reel.id);
          return (
            <section
              key={reel.id}
              className="relative flex h-full snap-start items-end overflow-hidden bg-foreground"
            >
              <img
                src={reel.poster}
                alt={`${user.name}: ${reel.caption}`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-95"
              />
              <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-foreground/85 to-transparent" />
              <button
                aria-label="Play short"
                onClick={() => toast("Playing short", { description: reel.soundtrack })}
                className="absolute inset-0 grid place-items-center"
              >
                <span className="grid h-16 w-16 place-items-center rounded-full bg-background/25 text-background backdrop-blur">
                  <Play className="h-7 w-7 fill-current" />
                </span>
              </button>

              <div className="relative z-10 flex w-full items-end justify-between gap-4 p-4">
                <div className="min-w-0 space-y-2 text-background">
                  <Link
                    to="/profile/$handle"
                    params={{ handle: reel.handle }}
                    className="flex min-w-0 items-center gap-2"
                  >
                    <FwAvatar handle={reel.handle} size={36} />
                    <span className="truncate text-sm font-bold">@{user.handle}</span>
                  </Link>
                  <p className="text-sm leading-snug">{reel.caption}</p>
                  <p className="flex items-center gap-1.5 text-xs opacity-85">
                    <Music2 className="h-3.5 w-3.5" /> {reel.soundtrack}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-center gap-4 text-background">
                  <button
                    aria-label="Like short"
                    onClick={() =>
                      setLiked((prev) =>
                        prev.includes(reel.id)
                          ? prev.filter((id) => id !== reel.id)
                          : [...prev, reel.id],
                      )
                    }
                    className="flex flex-col items-center gap-1 text-xs font-semibold"
                  >
                    <Heart
                      className={cn("h-7 w-7", isLiked && "fill-current text-like")}
                    />
                    {compact(reel.likes + (isLiked ? 1 : 0))}
                  </button>
                  <button
                    aria-label="Comment on short"
                    onClick={() => toast("Comments", { description: "Join the conversation." })}
                    className="flex flex-col items-center gap-1 text-xs font-semibold"
                  >
                    <MessageCircle className="h-7 w-7" />
                    {compact(reel.comments)}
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
        })}
      </div>
    </AppShell>
  );
}
