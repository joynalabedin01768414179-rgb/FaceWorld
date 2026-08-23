import { Link } from "@tanstack/react-router";
import { Globe, Heart, Loader2, Lock, MessageCircle, MoreHorizontal, Send, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { compact } from "@/lib/format";
import {
  timeAgo,
  useAddComment,
  useComments,
  useDeletePost,
  useSharePost,
  useToggleLike,
  type SocialPost,
} from "@/lib/social";
import { cn } from "@/lib/utils";
import { FwAvatar } from "./Avatar";

export function PostCard({ post }: { post: SocialPost }) {
  const { user, profile, avatarUrl } = useAuth();
  const toggleLike = useToggleLike();
  const sharePost = useSharePost();
  const deletePost = useDeletePost();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const comments = useComments(post.id, open);
  const addComment = useAddComment(post.id);

  const authorName = post.author?.display_name ?? "FaceWorld member";
  const authorHandle = post.author?.handle ?? "member";
  const isMine = user?.id === post.author_id;
  const VisibilityIcon =
    post.visibility === "private" ? Lock : post.visibility === "followers" ? Users : Globe;

  return (
    <article className="fw-card overflow-hidden">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 pt-4">
        <Link to="/profile/$handle" params={{ handle: authorHandle }}>
          <FwAvatar name={authorName} src={post.author?.avatarSignedUrl ?? null} size={42} />
        </Link>
        <div className="min-w-0">
          <Link
            to="/profile/$handle"
            params={{ handle: authorHandle }}
            className="block truncate text-sm font-bold"
          >
            {authorName}
          </Link>
          <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            @{authorHandle} · {timeAgo(post.created_at)}
            <VisibilityIcon className="h-3 w-3" aria-label={post.visibility} />
          </p>
        </div>
        <button
          aria-label="Post options"
          onClick={() => {
            if (isMine) {
              if (confirm("Delete this post?")) {
                deletePost.mutate(post.id, {
                  onSuccess: () => toast.success("Post deleted"),
                  onError: (e) => toast.error(e.message),
                });
              }
              return;
            }
            toast("Post options", { description: "Save, mute or report this post." });
          }}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </header>

      {post.body && <p className="px-4 py-3 text-[15px] leading-relaxed">{post.body}</p>}

      {post.media.map((m) =>
        m.url ? (
          <div key={m.id} className="bg-secondary">
            {m.kind === "video" ? (
              <video
                src={m.url}
                controls
                playsInline
                preload="metadata"
                className="max-h-[70vh] w-full bg-foreground object-contain"
              />
            ) : (
              <img
                src={m.url}
                alt={`${authorName}'s photo post`}
                loading="lazy"
                className="max-h-[70vh] w-full object-cover"
              />
            )}
          </div>
        ) : null,
      )}

      <div className="flex items-center justify-between px-4 pt-3 text-xs text-muted-foreground">
        <span>{compact(post.like_count)} likes</span>
        <span>
          {post.comment_count} comments · {compact(post.share_count)} shares
        </span>
      </div>

      <div className="mt-2 grid grid-cols-3 border-t border-border/70">
        <ActionButton
          active={post.likedByMe}
          label="Like"
          onClick={() =>
            toggleLike.mutate(
              { postId: post.id, liked: post.likedByMe },
              { onError: (e) => toast.error(e.message) },
            )
          }
          icon={<Heart className={cn("h-[18px] w-[18px]", post.likedByMe && "fill-current")} />}
        />
        <ActionButton
          label="Comment"
          onClick={() => setOpen((v) => !v)}
          icon={<MessageCircle className="h-[18px] w-[18px]" />}
        />
        <ActionButton
          label="Share"
          onClick={() =>
            sharePost.mutate(
              { postId: post.id, channel: "link" },
              {
                onSuccess: () => {
                  void navigator.clipboard
                    ?.writeText(`${window.location.origin}/profile/${authorHandle}`)
                    .catch(() => undefined);
                  toast.success("Shared — link copied");
                },
                onError: (e) => toast.error(e.message),
              },
            )
          }
          icon={<Send className="h-[18px] w-[18px]" />}
        />
      </div>

      {open && (
        <div className="space-y-3 border-t border-border/70 bg-secondary/40 px-4 py-3">
          {comments.isLoading && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading comments…
            </p>
          )}
          {(comments.data ?? []).map((c) => (
            <div key={c.id} className="flex gap-2">
              <FwAvatar
                name={c.author?.display_name ?? "Member"}
                src={c.author?.avatarSignedUrl ?? null}
                size={30}
              />
              <div className="min-w-0 rounded-2xl bg-surface px-3 py-2">
                <p className="text-xs font-bold">{c.author?.display_name ?? "FaceWorld member"}</p>
                <p className="text-sm">{c.body}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{timeAgo(c.created_at)}</p>
              </div>
            </div>
          ))}
          {!comments.isLoading && (comments.data ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">Be the first to comment.</p>
          )}

          {user ? (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                addComment.mutate(draft, {
                  onSuccess: () => setDraft(""),
                  onError: (err) => toast.error(err.message),
                });
              }}
            >
              <FwAvatar name={profile?.display_name ?? "You"} src={avatarUrl} size={30} />
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a comment…"
                aria-label="Write a comment"
                className="min-w-0 flex-1 rounded-full border border-border bg-surface px-4 py-2 text-sm outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={addComment.isPending}
                className="rounded-full fw-gradient px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {addComment.isPending ? "…" : "Post"}
              </button>
            </form>
          ) : (
            <Link to="/auth" className="text-sm font-semibold text-primary">
              Log in to comment
            </Link>
          )}
        </div>
      )}
    </article>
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
