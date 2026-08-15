import { useEffect, useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const schema = z.object({
  display_name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be under 60 characters"),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters")
    .max(24, "Username must be under 24 characters")
    .regex(/^[a-z0-9_.]+$/, "Use only letters, numbers, dot or underscore"),
  bio: z.string().trim().max(200, "Bio must be under 200 characters"),
});

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function EditProfileSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user, profile, avatarUrl, refreshProfile } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDisplayName(profile?.display_name ?? "");
    setHandle(profile?.handle ?? "");
    setBio(profile?.bio ?? "");
    setFile(null);
    setPreview(null);
    setError(null);
  }, [open, profile]);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pickFile(next: File | null) {
    if (!next) return;
    if (!next.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (next.size > MAX_IMAGE_BYTES) {
      setError("Image must be smaller than 5 MB.");
      return;
    }
    setError(null);
    setFile(next);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !profile) return;
    const parsed = schema.safeParse({ display_name: displayName, handle, bio });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your details.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      let avatarPath = profile.avatar_url;

      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${user.id}/avatar-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(path, file, { upsert: true, contentType: file.type });
        if (uploadError) throw new Error(uploadError.message);
        avatarPath = path;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          display_name: parsed.data.display_name,
          handle: parsed.data.handle,
          bio: parsed.data.bio || null,
          avatar_url: avatarPath,
        })
        .eq("id", user.id);

      if (updateError) {
        throw new Error(
          updateError.code === "23505" || /duplicate|unique/i.test(updateError.message)
            ? "That username is already taken."
            : updateError.message,
        );
      }

      await refreshProfile();
      toast.success("Profile updated");
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  const shownImage = preview ?? avatarUrl;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-md rounded-3xl p-0 sm:max-w-md">
        <DialogHeader className="px-5 pt-5 text-left">
          <DialogTitle className="text-lg font-extrabold tracking-tight">Edit profile</DialogTitle>
          <DialogDescription className="text-sm">
            Update how you appear across FaceWorld 🌎
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 px-5 pb-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative rounded-full ring-2 ring-border"
              aria-label="Change profile picture"
            >
              {shownImage ? (
                <img
                  src={shownImage}
                  alt="Profile picture preview"
                  className="h-20 w-20 rounded-full object-cover"
                />
              ) : (
                <span className="grid h-20 w-20 place-items-center rounded-full fw-gradient text-2xl font-bold text-primary-foreground">
                  {(profile?.display_name ?? "F").slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground">
                <Camera className="h-4 w-4" />
              </span>
            </button>
            <p className="text-sm text-muted-foreground">
              Tap the photo to pick a new picture from your gallery.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <Field label="Display name">
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={60}
              autoComplete="name"
              className={inputClass}
            />
          </Field>

          <Field label="Username">
            <div className="flex items-center gap-1 rounded-2xl border border-border bg-surface px-3 focus-within:border-primary">
              <span className="text-sm text-muted-foreground">@</span>
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value.toLowerCase())}
                maxLength={24}
                autoCapitalize="none"
                autoComplete="username"
                className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
              />
            </div>
          </Field>

          <Field label="Bio">
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={200}
              className={cn(inputClass, "resize-none")}
            />
            <p className="mt-1 text-right text-[11px] text-muted-foreground">{bio.length}/200</p>
          </Field>

          {error && (
            <p role="alert" className="rounded-2xl bg-like/10 px-3 py-2 text-sm text-like">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex-1 rounded-full bg-secondary py-3 text-sm font-bold text-secondary-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-full fw-gradient py-3 text-sm font-bold text-primary-foreground disabled:opacity-70"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const inputClass =
  "w-full rounded-2xl border border-border bg-surface px-3 py-3 text-sm outline-none focus:border-primary";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
