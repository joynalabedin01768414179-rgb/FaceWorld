import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useProfileDirectory } from "@/lib/social";
import { FwAvatar } from "./Avatar";

/** Real FaceWorld members, newest first — no demo directory. */
export function StoryRail() {
  const { profile, avatarUrl, user } = useAuth();
  const directory = useProfileDirectory("");
  const others = (directory.data ?? []).filter((p) => p.id !== user?.id).slice(0, 12);

  return (
    <section aria-label="People on FaceWorld" className="fw-card px-3 py-3">
      <div className="flex gap-3 overflow-x-auto fw-no-scrollbar">
        {user && (
          <Link
            to="/profile/$handle"
            params={{ handle: profile?.handle ?? "you" }}
            className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
          >
            <span className="relative">
              <FwAvatar name={profile?.display_name ?? "You"} src={avatarUrl} size={58} ring />
              <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full fw-gradient text-primary-foreground ring-2 ring-surface">
                <Plus className="h-3 w-3" />
              </span>
            </span>
            <span className="w-full truncate text-center text-[11px] font-semibold">You</span>
          </Link>
        )}
        {others.map((p) => (
          <Link
            key={p.id}
            to="/profile/$handle"
            params={{ handle: p.handle }}
            className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
          >
            <FwAvatar name={p.display_name} src={p.avatarSignedUrl} size={58} ring />
            <span className="w-full truncate text-center text-[11px] font-semibold">
              {p.display_name}
            </span>
          </Link>
        ))}
        {!user && others.length === 0 && (
          <p className="px-2 py-4 text-sm text-muted-foreground">No members yet.</p>
        )}
      </div>
    </section>
  );
}
