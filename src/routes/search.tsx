import { createFileRoute, Link } from "@tanstack/react-router";
import { Search as SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/faceworld/AppShell";
import { FwAvatar } from "@/components/faceworld/Avatar";
import { PostCard } from "@/components/faceworld/PostCard";
import { useProfileDirectory, useFeed } from "@/lib/social";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search people and posts — FaceWorld 🌎" },
      {
        name: "description",
        content: "Find people and posts across FaceWorld.",
      },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();

  const directory = useProfileDirectory(query);
  const feed = useFeed();

  const people = useMemo(() => {
    return (directory.data ?? []).filter((p) => p.id !== user?.id);
  }, [directory.data, user?.id]);

  const matchedPosts = useMemo(() => {
    if (!query) return [];
    return (feed.data ?? []).filter((p) => {
      const body = p.body?.toLowerCase() ?? "";
      const name = p.author?.display_name?.toLowerCase() ?? "";
      const handle = p.author?.handle?.toLowerCase() ?? "";
      return (
        body.includes(query) ||
        name.includes(query) ||
        handle.includes(query)
      );
    });
  }, [feed.data, query]);

  return (
    <AppShell title="Search">
      <div className="space-y-3 p-3">
        <h1 className="sr-only">Search FaceWorld</h1>

        <div className="fw-card flex items-center gap-2 px-4 py-3">
          <SearchIcon className="h-5 w-5 shrink-0 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search people and posts"
            aria-label="Search people and posts"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
          />
        </div>

        {query && (
          <>
            <section className="fw-card p-4">
              <h2 className="text-sm font-bold">People</h2>

              <ul className="mt-2 divide-y divide-border/70">
                {people.map((p) => (
                  <li
                    key={p.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-3"
                  >
                    <Link
                      to="/profile/$handle"
                      params={{ handle: p.handle }}
                    >
                      <FwAvatar
                        name={p.display_name}
                        src={p.avatarSignedUrl}
                        size={44}
                      />
                    </Link>

                    <div className="min-w-0">
                      <Link
                        to="/profile/$handle"
                        params={{ handle: p.handle }}
                        className="block truncate text-sm font-bold"
                      >
                        {p.display_name}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        @{p.handle}
                      </p>
                    </div>
                  </li>
                ))}

                {!directory.isLoading && people.length === 0 && (
                  <li className="py-3 text-sm text-muted-foreground">
                    No people found.
                  </li>
                )}
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="px-1 text-sm font-bold">Posts</h2>

              {matchedPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}

              {!feed.isLoading && matchedPosts.length === 0 && (
                <div className="fw-card p-4 text-sm text-muted-foreground">
                  No posts found.
                </div>
              )}
            </section>
          </>
        )}

        {!query && (
          <div className="fw-card p-5 text-center text-sm text-muted-foreground">
            Search real FaceWorld members and posts.
          </div>
        )}
      </div>
    </AppShell>
  );
}
