import { Image, Video, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useFaceWorld } from "@/lib/faceworld-store";
import { FwAvatar } from "./Avatar";
import postFriends from "@/assets/post-friends.jpg";
import reelSkate from "@/assets/reel-skate.jpg";
import { cn } from "@/lib/utils";

type Attachment = { type: "photo" | "video"; src: string } | null;

export function Composer() {
  const { createPost } = useFaceWorld();
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<Attachment>(null);
  const [focused, setFocused] = useState(false);

  function submit() {
    if (!text.trim() && !attachment) return;
    createPost({ text: text.trim(), ...(attachment ? { media: attachment } : {}) });
    setText("");
    setAttachment(null);
    setFocused(false);
    toast.success("Posted to FaceWorld 🌎");
  }

  return (
    <section className="fw-card p-4">
      <div className="flex gap-3">
        <FwAvatar handle="you" size={42} />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          placeholder="What's on your mind?"
          aria-label="Create a post"
          rows={focused || text ? 3 : 1}
          className="min-w-0 flex-1 resize-none bg-transparent pt-2 text-[15px] outline-none placeholder:text-muted-foreground"
        />
      </div>

      {attachment && (
        <div className="relative mt-3 overflow-hidden rounded-2xl">
          <img
            src={attachment.src}
            alt="Attached media preview"
            loading="lazy"
            className="h-44 w-full object-cover"
          />
          <button
            aria-label="Remove attachment"
            onClick={() => setAttachment(null)}
            className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-foreground/50 text-primary-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
        <div className="flex gap-1">
          <ComposerChip
            icon={<Image className="h-4 w-4" />}
            label="Photo"
            onClick={() => setAttachment({ type: "photo", src: postFriends })}
          />
          <ComposerChip
            icon={<Video className="h-4 w-4" />}
            label="Video"
            onClick={() => setAttachment({ type: "video", src: reelSkate })}
          />
        </div>
        <button
          onClick={submit}
          disabled={!text.trim() && !attachment}
          className={cn(
            "rounded-full px-5 py-2 text-sm font-bold text-primary-foreground transition-opacity",
            !text.trim() && !attachment ? "bg-muted-foreground/40" : "fw-gradient",
          )}
        >
          Post
        </button>
      </div>
    </section>
  );
}

function ComposerChip({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground"
    >
      {icon}
      {label}
    </button>
  );
}
