import { Link } from "@tanstack/react-router";
import { Heart, MessageCircle, MoreHorizontal, Play, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { compact, type Post } from "@/lib/faceworld-data";
import { useFwUser } from "@/lib/faceworld-identity";
import { useFaceWorld } from "@/lib/faceworld-store";
import { cn } from "@/lib/utils";
import { FwAvatar } from "./Avatar";

export function PostCard({ post }: { post: Post }) {
  const { toggleLike, addComment, sharePost } = useFaceWorld();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const author = useFwUser(post.handle);

  return (
    <article className="fw-card overflow-hidden">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 pt-4">
        <Link to="/profile/$handle" params={{ handle: post.handle }}>
          <FwAvatar handle={post.handle} size={42} />
        </Link>
        <div className="min-w-0">
          <Link
            to="/profile/$handle"
            params={{ handle: post.handle }}
            className="block truncate text-sm font-bold"
          >
            {author.name}
          </Link>
          <p className="truncate text-xs text-muted-foreground">
            @{author.handle} · {post.time}
          </p>
        </div>
        <button
          aria-label="Post options"
          onClick={() => toast("Post options", { description: "Save, mute or report this post." })}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </header>

      {post.text && <p className="px-4 py-3 text-[15px] leading-relaxed">{post.text}</p>}

      {post.media && (
        <div className="relative bg-secondary">
          <img
            src={post.media.src}
            alt={`${author.name}'s ${post.media.type} post`}
            loading="lazy"
            className="max-h-[70vh] w-full object-cover"
          />
          {post.media.type === "video" && (
            <span className="pointer-events-none absolute inset-0 grid place-items-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-foreground/45 text-primary-foreground backdrop-blur">
                <Play className="h-6 w-6 fill-current" />
              </span>
            </span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between px-4 pt-3 text-xs text-muted-foreground">
        <span>{compact(post.likes)} likes</span>
        <span>
          {post.comments.length} comments · {compact(post.shares)} shares
        </span>
      </div>

      <div className="mt-2 grid grid-cols-3 border-t border-border/70">
        <ActionButton
          active={post.liked}
          label="Like"
          onClick={() => toggleLike(post.id)}
          icon={<Heart className={cn("h-[18px] w-[18px]", post.liked && "fill-current")} />}
        />
        <ActionButton
          label="Comment"
          onClick={() => setOpen((v) => !v)}
          icon={<MessageCircle className="h-[18px] w-[18px]" />}
        />
        <ActionButton
          label="Share"
          onClick={() => {
            sharePost(post.id);
            toast.success("Shared to your FaceWorld feed");
          }}
          icon={<Send className="h-[18px] w-[18px]" />}
        />
      </div>

      {open && (
        <div className="space-y-3 border-t border-border/70 bg-secondary/40 px-4 py-3">
          {post.comments.map((c) => (
            <CommentRow key={c.id} handle={c.handle} text={c.text} time={c.time} />
          ))}
          {post.comments.length === 0 && (
            <p className="text-sm text-muted-foreground">Be the first to comment.</p>
          )}
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              addComment(post.id, draft.trim());
              setDraft("");
            }}
          >
            <FwAvatar handle="you" size={30} />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a comment…"
              aria-label="Write a comment"
              className="min-w-0 flex-1 rounded-full border border-border bg-surface px-4 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="rounded-full fw-gradient px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Post
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

function CommentRow({ handle, text, time }: { handle: string; text: string; time: string }) {
  const u = useFwUser(handle);
  return (
    <div className="flex gap-2">
      <FwAvatar handle={handle} size={30} />
      <div className="min-w-0 rounded-2xl bg-surface px-3 py-2">
        <p className="text-xs font-bold">{u.name}</p>
        <p className="text-sm">{text}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{time}</p>
      </div>
    </div>
  );
}

function ActionButton({
  icon,
  label,
  onClick,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors active:bg-secondary",
        active ? "text-like" : "text-muted-foreground",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
