import { createFileRoute, Link } from "@tanstack/react-router";
import { Grid3x3, ListIcon, Loader2, MessageSquare, PlaySquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/faceworld/AppShell";
import { FwAvatar } from "@/components/faceworld/Avatar";
import { EditProfileSheet } from "@/components/faceworld/EditProfileSheet";
import { PostCard } from "@/components/faceworld/PostCard";
import { useAuth } from "@/hooks/useAuth";
import { compact } from "@/lib/format";
import {
  useFollowStats,
  useProfileByHandle,
  useStartConversation,
  useToggleFollow,
  useUserPosts,
} from "@/lib/social";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/profile/$handle")({
  head: ({ params }) => ({
    meta: [
      { title: `@${params.handle} — FaceWorld 🌎` },
      {
        name: "description",
        content: `See @${params.handle}'s posts, photos and shorts on FaceWorld.`,
      },
      { property: "og:title", content: `@${params.handle} — FaceWorld 🌎` },
      {
        property: "og:description",
        content: `See @${params.handle}'s posts, photos and shorts on FaceWorld.`,
      },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { handle } = Route.useParams();
  const { user, profile: myProfile, avatarUrl } = useAuth();
  const [tab, setTab] = useState<"posts" | "media" | "shorts">("posts");
  const [editing, setEditing] = useState(false);

  const wantsSelf = handle === "you" || handle.toLowerCase() === myProfile?.handle?.toLowerCase();
  const remote = useProfileByHandle(wantsSelf ? null : handle);
  const startConversation = useStartConversation();

  const shown = wantsSelf
    ? myProfile
      ? {
          id: myProfile.id,
          handle: myProfile.handle,
          display_name: myProfile.display_name,
          bio: myProfile.bio,
          avatarSignedUrl: avatarUrl,
          coverSignedUrl: null as string | null,
        }
      : null
    : remote.data
      ? {
          id: remote.data.id,
          handle: remote.data.handle,
          display_name: remote.data.display_name,
          bio: remote.data.bio,
          avatarSignedUrl: remote.data.avatarSignedUrl,
          coverSignedUrl: remote.data.coverSignedUrl,
        }
      : null;

  const posts = useUserPosts(shown?.id);
  const stats = useFollowStats(shown?.id);
  const toggleFollow = useToggleFollow();
  const isYou = !!shown && shown.id === user?.id;
  const userPosts = posts.data ?? [];
  const media = userPosts.filter((p) => p.media.some((m) => m.kind === "photo"));
  const shorts = userPosts.filter((p) => p.media.some((m) => m.kind === "video"));
  const loadingProfile = wantsSelf ? !!user && !myProfile : remote.isLoading;

  if (!loadingProfile && !shown) {
    return (
      <AppShell title="Profile">
        <div className="p-6">
          <p className="fw-card p-6 text-center text-sm text-muted-foreground">
            {wantsSelf ? (
              <>
                Log in to see your FaceWorld profile.{" "}
                <Link to="/auth" className="font-semibold text-primary">
                  Log in
                </Link>
              </>
            ) : (
              <>No FaceWorld member found with @{handle}.</>
            )}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Profile">
      <div className="space-y-3 p-3">
        <section className="fw-card overflow-hidden">
          {shown?.coverSignedUrl ? (
            <img src={shown.coverSignedUrl} alt="Cover photo" className="h-28 w-full object-cover" />
          ) : (
            <div className="h-28 fw-gradient" />
          )}
          <div className="px-4 pb-4">
            <div className="-mt-9 flex items-end justify-between gap-3">
              <span className="rounded-full ring-4 ring-surface">
                <FwAvatar
                  name={shown?.display_name ?? "FaceWorld"}
                  src={shown?.avatarSignedUrl ?? null}
                  size={76}
                />
              </span>
              {isYou ? (
                <button
                  onClick={() => setEditing(true)}
                  className="mb-1 rounded-full bg-secondary px-5 py-2 text-sm font-bold text-secondary-foreground"
                >
                  Edit profile
                </button>
              ) : !user ? (
                <Link
                  to="/auth"
                  className="mb-1 rounded-full fw-gradient px-5 py-2 text-sm font-bold text-primary-foreground"
                >
                  Log in to follow
                </Link>
              ) : (
                <div className="mb-1 flex gap-2">
                  <button
                    aria-label="Message"
                    onClick={() =>
                      shown &&
                      startConversation.mutate(shown.id, {
                        onSuccess: (id) => {
                          void window.location.assign(`/messages?c=${id}`);
                        },
                        onError: (e) => toast.error(e.message),
                      })
                    }
                    className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-secondary-foreground"
                  >
                    <MessageSquare className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() =>
                      shown &&
                      toggleFollow.mutate(
                        { profileId: shown.id, isFollowing: !!stats.data?.isFollowing },
                        { onError: (e) => toast.error(e.message) },
                      )
                    }
                    className={cn(
                      "rounded-full px-5 py-2 text-sm font-bold",
                      stats.data?.isFollowing
                        ? "bg-secondary text-secondary-foreground"
                        : "fw-gradient text-primary-foreground",
                    )}
                  >
                    {stats.data?.isFollowing ? "Following" : "Follow"}
                  </button>
                </div>
              )}
            </div>

            {loadingProfile ? (
              <div className="mt-3 space-y-2" aria-busy="true">
                <div className="h-6 w-40 animate-pulse rounded-full bg-secondary" />
                <div className="h-4 w-24 animate-pulse rounded-full bg-secondary" />
              </div>
            ) : (
              <>
                <h1 className="mt-3 text-xl font-extrabold tracking-tight">
                  {shown?.display_name}
                </h1>
                <p className="text-sm text-muted-foreground">@{shown?.handle}</p>
                {shown?.bio && <p className="mt-2 text-sm leading-relaxed">{shown.bio}</p>}
              </>
            )}

            <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-secondary/60 p-3 text-center">
              <Stat label="Posts" value={`${userPosts.length}`} />
              <Stat label="Followers" value={compact(stats.data?.followers ?? 0)} />
              <Stat label="Following" value={compact(stats.data?.following ?? 0)} />
            </dl>
          </div>
        </section>

        <div className="fw-card grid grid-cols-3 overflow-hidden">
          <TabButton active={tab === "posts"} onClick={() => setTab("posts")} icon={<ListIcon className="h-4 w-4" />} label="Posts" />
          <TabButton active={tab === "media"} onClick={() => setTab("media")} icon={<Grid3x3 className="h-4 w-4" />} label="Media" />
          <TabButton active={tab === "shorts"} onClick={() => setTab("shorts")} icon={<PlaySquare className="h-4 w-4" />} label="Shorts" />
        </div>

        {posts.isLoading && (
          <p className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading posts…
          </p>
        )}

        {tab === "posts" &&
          !posts.isLoading &&
          (userPosts.length ? (
            userPosts.map((post) => <PostCard key={post.id} post={post} />)
          ) : (
            <p className="fw-card p-6 text-center text-sm text-muted-foreground">No posts yet.</p>
          ))}

        {tab !== "posts" && !posts.isLoading && (
          <div className="grid grid-cols-3 gap-2">
            {(tab === "media" ? media : shorts).map((p) => {
              const m = p.media.find((x) => (tab === "media" ? x.kind === "photo" : x.kind === "video"));
              if (!m?.url) return null;
              return tab === "media" ? (
                <img
                  key={p.id}
                  src={m.url}
                  alt={p.body.slice(0, 60) || "Post media"}
                  loading="lazy"
                  className="aspect-square w-full rounded-xl object-cover"
                />
              ) : (
                <video
                  key={p.id}
                  src={m.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-square w-full rounded-xl bg-foreground object-cover"
                />
              );
            })}
            {(tab === "media" ? media : shorts).length === 0 && (
              <p className="col-span-3 fw-card p-6 text-center text-sm text-muted-foreground">
                Nothing here yet.
              </p>
            )}
          </div>
        )}
      </div>
      <EditProfileSheet open={editing} onOpenChange={setEditing} />
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-base font-extrabold">{value}</dd>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-2 py-3 text-sm font-semibold",
        active ? "border-b-2 border-primary text-primary" : "text-muted-foreground",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
