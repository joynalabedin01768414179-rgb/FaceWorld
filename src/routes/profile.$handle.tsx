import { createFileRoute, Link } from "@tanstack/react-router";
import { Grid3x3, ListIcon, PlaySquare } from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/faceworld/AppShell";
import { FwAvatar } from "@/components/faceworld/Avatar";
import { EditProfileSheet } from "@/components/faceworld/EditProfileSheet";
import { PostCard } from "@/components/faceworld/PostCard";
import { useAuth } from "@/hooks/useAuth";
import { compact, getUser } from "@/lib/faceworld-data";
import { useFwUser } from "@/lib/faceworld-identity";
import { useFaceWorld } from "@/lib/faceworld-store";
import { cn } from "@/lib/utils";


export const Route = createFileRoute("/profile/$handle")({
  head: ({ params }) => {
    const user = getUser(params.handle);
    return {
      meta: [
        { title: `${user.name} (@${user.handle}) — FaceWorld 🌎` },
        { name: "description", content: `${user.bio} See posts, shorts and followers on FaceWorld.` },
        { property: "og:title", content: `${user.name} (@${user.handle}) — FaceWorld 🌎` },
        { property: "og:description", content: user.bio },
      ],
    };
  },
  component: ProfilePage,
});

function ProfilePage() {
  const { handle } = Route.useParams();
  const { posts, following, toggleFollow } = useFaceWorld();
  const { user: authUser, profileLoading } = useAuth();
  const [tab, setTab] = useState<"posts" | "media" | "shorts">("posts");
  const [editing, setEditing] = useState(false);
  const user = useFwUser(handle);
  const isYou = user.isYou;
  const isFollowing = following.includes(user.handle);
  const userPosts = posts.filter((p) => p.handle === handle || (isYou && p.handle === "you"));
  const media = userPosts.filter((p) => p.media);
  const shorts = userPosts.filter((p) => p.media?.type === "video");
  const showSkeleton = isYou && !!authUser && profileLoading;

  return (
    <AppShell title="Profile">
      <div className="space-y-3 p-3">
        <section className="fw-card overflow-hidden">
          <div className="h-28 fw-gradient" />
          <div className="px-4 pb-4">
            <div className="-mt-9 flex items-end justify-between gap-3">
              <span className="rounded-full ring-4 ring-surface">
                <FwAvatar handle={handle} size={76} />
              </span>
              {isYou && !authUser ? (
                <Link
                  to="/auth"
                  className="mb-1 rounded-full fw-gradient px-5 py-2 text-sm font-bold text-primary-foreground"
                >
                  Log in to edit
                </Link>
              ) : (
                <button
                  onClick={() => (isYou ? setEditing(true) : toggleFollow(user.handle))}
                  className={cn(
                    "mb-1 rounded-full px-5 py-2 text-sm font-bold",
                    isYou || isFollowing
                      ? "bg-secondary text-secondary-foreground"
                      : "fw-gradient text-primary-foreground",
                  )}
                >
                  {isYou ? "Edit profile" : isFollowing ? "Following" : "Follow"}
                </button>
              )}
            </div>
            {showSkeleton ? (
              <div className="mt-3 space-y-2" aria-busy="true">
                <div className="h-6 w-40 animate-pulse rounded-full bg-secondary" />
                <div className="h-4 w-24 animate-pulse rounded-full bg-secondary" />
                <div className="h-4 w-56 animate-pulse rounded-full bg-secondary" />
              </div>
            ) : (
              <>
                <h1 className="mt-3 text-xl font-extrabold tracking-tight">{user.name}</h1>
                <p className="text-sm text-muted-foreground">@{user.handle}</p>
                {user.bio && <p className="mt-2 text-sm leading-relaxed">{user.bio}</p>}
              </>
            )}

            <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-secondary/60 p-3 text-center">
              <Stat label="Posts" value={`${userPosts.length}`} />
              <Stat label="Followers" value={compact(user.followers)} />
              <Stat label="Following" value={compact(user.following)} />
            </dl>
          </div>
        </section>

        <div className="fw-card grid grid-cols-3 overflow-hidden">
          <TabButton active={tab === "posts"} onClick={() => setTab("posts")} icon={<ListIcon className="h-4 w-4" />} label="Posts" />
          <TabButton active={tab === "media"} onClick={() => setTab("media")} icon={<Grid3x3 className="h-4 w-4" />} label="Media" />
          <TabButton active={tab === "shorts"} onClick={() => setTab("shorts")} icon={<PlaySquare className="h-4 w-4" />} label="Shorts" />
        </div>

        {tab === "posts" &&
          (userPosts.length ? (
            userPosts.map((post) => <PostCard key={post.id} post={post} />)
          ) : (
            <p className="fw-card p-6 text-center text-sm text-muted-foreground">No posts yet.</p>
          ))}

        {tab !== "posts" && (
          <div className="grid grid-cols-3 gap-2">
            {(tab === "media" ? media : shorts).map((p) => (
              <img
                key={p.id}
                src={p.media!.src}
                alt={p.text.slice(0, 60) || "Post media"}
                loading="lazy"
                className="aspect-square w-full rounded-xl object-cover"
              />
            ))}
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
