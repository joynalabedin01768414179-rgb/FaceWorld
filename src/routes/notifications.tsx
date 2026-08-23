import { createFileRoute, Link } from "@tanstack/react-router";
import { AtSign, Heart, MessageCircle, UserPlus } from "lucide-react";
import { useEffect } from "react";
import { AppShell } from "@/components/faceworld/AppShell";
import { FwAvatar } from "@/components/faceworld/Avatar";
import { useNotifications, useMarkNotificationsRead } from "@/lib/social";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — FaceWorld 🌎" },
      {
        name: "description",
        content: "See who liked, commented, followed or mentioned you on FaceWorld.",
      },
      { property: "og:title", content: "Notifications — FaceWorld 🌎" },
      {
        property: "og:description",
        content: "See who liked, commented, followed or mentioned you on FaceWorld.",
      },
    ],
  }),
  component: NotificationsPage,
});

const icons: Record<string, typeof Heart> = {
  like: Heart,
  comment: MessageCircle,
  follow: UserPlus,
  mention: AtSign,
};

function NotificationsPage() {
  const notifications = useNotifications();
  const markNotificationsRead = useMarkNotificationsRead();

  useEffect(() => {
    const t = setTimeout(() => markNotificationsRead.mutate(), 1200);
    return () => clearTimeout(t);
  }, [markNotificationsRead]);

  return (
    <AppShell title="Notifications">
      <div className="space-y-3 p-3">
        <h1 className="sr-only">Your FaceWorld notifications</h1>
        <ul className="fw-card divide-y divide-border/70 overflow-hidden">
          {(notifications.data ?? []).map((n) => {
            const Icon = icons[n.kind] ?? AtSign;
            return (
              <li key={n.id}>
                <Link
                  to="/profile/$handle"
                  params={{ handle: n.actor?.handle ?? "member" }}
                  className={cn(
                    "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-3",
                    !n.read_at && "bg-brand-soft/60",
                  )}
                >
                  <span className="relative shrink-0">
                    <FwAvatar name={n.actor?.display_name ?? n.actor?.handle ?? "Someone"} src={n.actor?.avatarSignedUrl ?? null} size={44} />
                    <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full fw-gradient text-primary-foreground ring-2 ring-surface">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm">
                      <strong className="font-bold">{n.actor?.display_name ?? n.actor?.handle ?? "Someone"}</strong> {n.body ?? ""}
                    </span>
                    <span className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString()}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </AppShell>
  );
}
