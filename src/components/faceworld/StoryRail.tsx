import { Plus } from "lucide-react";
import { toast } from "sonner";
import { getUser, stories } from "@/lib/faceworld-data";
import { FwAvatar } from "./Avatar";

export function StoryRail() {
  return (
    <section aria-label="Stories" className="fw-card px-3 py-3">
      <div className="flex gap-3 overflow-x-auto fw-no-scrollbar">
        {stories.map((story) => {
          const user = getUser(story.handle);
          const isYou = story.handle === "you";
          return (
            <button
              key={story.id}
              onClick={() =>
                toast(isYou ? "Add to your story" : `${user.name}'s story`, {
                  description: isYou
                    ? "Share a photo or video that disappears in 24 hours."
                    : "Tap and hold to pause · swipe for the next story.",
                })
              }
              className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
            >
              <span className="relative">
                <FwAvatar handle={story.handle} size={58} ring={!story.seen} />
                {isYou && (
                  <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full fw-gradient text-primary-foreground ring-2 ring-surface">
                    <Plus className="h-3 w-3" />
                  </span>
                )}
              </span>
              <span className="w-full truncate text-center text-[11px] font-medium text-muted-foreground">
                {isYou ? "Your story" : user.name.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
