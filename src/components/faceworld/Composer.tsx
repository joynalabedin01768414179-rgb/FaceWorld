import { Globe, Image as ImageIcon, Loader2, Lock, Users, Video, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useCreatePost, validateMediaFile, mediaKindOf } from "@/lib/social";
import { FwAvatar } from "./Avatar";
import { cn } from "@/lib/utils";

type Visibility = "public" | "followers" | "private";

const VISIBILITY: { value: Visibility; label: string; icon: typeof Globe }[] = [
  { value: "public", label: "Public", icon: Globe },
  { value: "followers", label: "Followers", icon: Users },
  { value: "private", label: "Only me", icon: Lock },
];

export function Composer() {
  const { user, profile, avatarUrl } = useAuth();
  const createPost = useCreatePost();
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!user) {
    return (
      <section className="fw-card flex items-center justify-between gap-3 p-4">
        <p className="text-sm text-muted-foreground">Log in to share on FaceWorld 🌎</p>
        <Link
          to="/auth"
          className="rounded-full fw-gradient px-4 py-2 text-sm font-bold text-primary-foreground"
        >
          Log in
        </Link>
      </section>
    );
  }

  function pick(next: File | null) {
    if (!next) return; // user cancelled the gallery picker
    const problem = validateMediaFile(next);
    if (problem) {
      setError(problem);
      toast.error(problem);
      return;
    }
    setError(null);
    setFile(next);
    setFocused(true);
  }

  const kind = file ? mediaKindOf(file) : null;
  const busy = createPost.isPending;
  const canPost = (!!text.trim() || !!file) && !busy;

  async function submit() {
    if (!canPost) return;
    try {
      await createPost.mutateAsync({
        body: text,
        files: file ? [file] : [],
        visibility,
      });
      setText("");
      setFile(null);
      setError(null);
      setFocused(false);
      if (photoRef.current) photoRef.current.value = "";
      if (videoRef.current) videoRef.current.value = "";
      toast.success("Posted to FaceWorld 🌎");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not publish your post.";
      setError(message);
      toast.error(message);
    }
  }

  return (
    <section className="fw-card p-4">
      <div className="flex gap-3">
        <FwAvatar name={profile?.display_name ?? "You"} src={avatarUrl} size={42} />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          placeholder="What's on your mind?"
          aria-label="Create a post"
          rows={focused || text ? 3 : 1}
          maxLength={5000}
          className="min-w-0 flex-1 resize-none bg-transparent pt-2 text-[15px] outline-none placeholder:text-muted-foreground"
        />
      </div>

      {file && preview && (
        <div className="relative mt-3 overflow-hidden rounded-2xl bg-secondary">
          {kind === "video" ? (
            <video
              src={preview}
              controls
              playsInline
              className="max-h-72 w-full bg-foreground object-contain"
            />
          ) : (
            <img src={preview} alt="Attached media preview" className="max-h-72 w-full object-cover" />
          )}
          <button
            aria-label="Remove attachment"
            onClick={() => setFile(null)}
            className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-foreground/60 text-primary-foreground"
          >
            <X className="h-4 w-4" />
          </button>
          <p className="px-3 py-2 text-[11px] text-muted-foreground">
            {file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-like/10 px-3 py-2 text-sm text-like">
          {error}
        </p>
      )}

      <input
        ref={photoRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0] ?? null)}
      />
      <input
        ref={videoRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0] ?? null)}
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <div className="flex gap-1">
          <ComposerChip
            icon={<ImageIcon className="h-4 w-4" />}
            label="Photo"
            disabled={busy}
            onClick={() => photoRef.current?.click()}
          />
          <ComposerChip
            icon={<Video className="h-4 w-4" />}
            label="Video"
            disabled={busy}
            onClick={() => videoRef.current?.click()}
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="fw-visibility">
            Who can see this post
          </label>
          <select
            id="fw-visibility"
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as Visibility)}
            className="rounded-full bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground outline-none"
          >
            {VISIBILITY.map((v) => (
              <option key={v.value} value={v.value}>
                {v.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => void submit()}
            disabled={!canPost}
            className={cn(
              "flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold text-primary-foreground transition-opacity",
              canPost ? "fw-gradient" : "bg-muted-foreground/40",
            )}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Posting…" : "Post"}
          </button>
        </div>
      </div>
    </section>
  );
}

function ComposerChip({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground disabled:opacity-50"
    >
      {icon}
      {label}
    </button>
  );
}
