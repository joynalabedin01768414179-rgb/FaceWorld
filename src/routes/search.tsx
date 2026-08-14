import { createFileRoute, Link } from "@tanstack/react-router";
import { Search as SearchIcon, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/faceworld/AppShell";
import { FwAvatar } from "@/components/faceworld/Avatar";
import { PostCard } from "@/components/faceworld/PostCard";
import { compact, trending, users } from "@/lib/faceworld-data";
import { useFaceWorld } from "@/lib/faceworld-store";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search people and posts — FaceWorld 🌎" },
      {
        name: "description",
        content: "Find friends, creators, hashtags and posts across FaceWorld.",
      },
      { property: "og:title", content: "Search people and posts — FaceWorld 🌎" },
      {
        property: "og:description",
        content: "Find friends, creators, hashtags and posts across FaceWorld.",
      },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { posts, following, toggleFollow } = useFaceWorld();
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();

  const people = useMemo(
    () =>
      users.filter(
        (u) =>
          u.handle !== "you" &&
          (!query || u.name.toLowerCase().includes(query) || u.handle.includes(query)),
      ),
    [query],
  );
  const matchedPosts = useMemo(
    () => (query ? posts.filter((p) => p.text.toLowerCase().includes(query)) : []),
    [posts, query],
  );

  return (
    <AppShell title="Search">
      <div className="space-y-3 p-3">
        <h1 className="sr-only">Search FaceWorld</h1>
        <div className="fw-card flex items-center gap-2 px-4 py-3">
          <SearchIcon className="h-5 w-5 shrink-0 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search people, posts, hashtags"
            aria-label="Search people, posts, hashtags"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
          />
        </div>

        {!query && (
          <section className="fw-card p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <TrendingUp className="h-4 w-4 text-primary" /> Trending on FaceWorld
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {trending.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setQ(tag.replace("#", ""))}
                  className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-accent-foreground"
                >
                  {tag}
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="fw-card p-4">
          <h2 className="text-sm font-bold">People</h2>
          <ul className="mt-2 divide-y divide-border/70">
            {people.map((u) => (
              <li key={u.handle} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
                <Link to="/profile/$handle" params={{ handle: u.handle }}>
                  <FwAvatar handle={u.handle} size={44} />
                </Link>
                <div className="min-w-0">
                  <Link
                    to="/profile/$handle"
                    params={{ handle: u.handle }}
                    className="block truncate text-sm font-bold"
                  >
                    {u.name}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    @{u.handle} · {compact(u.followers)} followers
                  </p>
                </div>
                <button
                  onClick={() => toggleFollow(u.handle)}
                  className={
                    following.includes(u.handle)
                      ? "shrink-0 rounded-full bg-secondary px-4 py-2 text-xs font-bold text-secondary-foreground"
                      : "shrink-0 rounded-full fw-gradient px-4 py-2 text-xs font-bold text-primary-foreground"
                  }
                >
                  {following.includes(u.handle) ? "Following" : "Follow"}
                </button>
              </li>
            ))}
            {people.length === 0 && (
              <li className="py-3 text-sm text-muted-foreground">No people found.</li>
            )}
          </ul>
        </section>

        {matchedPosts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </AppShell>
  );
}
