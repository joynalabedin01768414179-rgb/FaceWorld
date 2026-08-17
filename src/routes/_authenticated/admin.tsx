import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  Activity,
  BarChart3,
  Bell,
  FileWarning,
  MessageSquare,
  Settings,
  ShieldAlert,
  StickyNote,
  Users,
} from "lucide-react";
import {
  getAdminOverview,
  setUserRole,
  updatePlatformSetting,
  updateReportStatus,
} from "@/lib/admin.functions";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — FaceWorld 🌎" },
      {
        name: "description",
        content:
          "Owner and admin control centre for FaceWorld: users, moderation, reports, platform statistics, settings and security logs.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Admin Dashboard — FaceWorld 🌎" },
      {
        property: "og:description",
        content: "Role-protected FaceWorld admin control centre.",
      },
    ],
  }),
  component: AdminDashboard,
});

const sections = [
  { id: "users", label: "Users", icon: Users },
  { id: "posts", label: "Posts", icon: StickyNote },
  { id: "reports", label: "Reports", icon: FileWarning },
  { id: "comments", label: "Comments", icon: MessageSquare },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "stats", label: "Statistics", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "logs", label: "Security logs", icon: Activity },
] as const;

type SectionId = (typeof sections)[number]["id"];

function AdminDashboard() {
  const fetchOverview = useServerFn(getAdminOverview);
  const [section, setSection] = useState<SectionId>("users");
  const queryClient = useQueryClient();

  const overview = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => fetchOverview(),
    retry: false,
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });

  const saveSetting = useMutation({
    mutationFn: useServerFn(updatePlatformSetting),
    onSuccess: () => {
      toast.success("Setting saved");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveReport = useMutation({
    mutationFn: useServerFn(updateReportStatus),
    onSuccess: () => {
      toast.success("Report updated");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveRole = useMutation({
    mutationFn: useServerFn(setUserRole),
    onSuccess: () => {
      toast.success("Role updated");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (overview.isError) {
    const forbidden = /forbidden/i.test((overview.error as Error).message);
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
          <ShieldAlert className="h-7 w-7 text-muted-foreground" />
        </span>
        <h1 className="text-xl font-bold">
          {forbidden ? "Admins only" : "Couldn't load the dashboard"}
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          {forbidden
            ? "This area is restricted to FaceWorld owners and admins. Your account doesn't have that permission."
            : (overview.error as Error).message}
        </p>
        <Link to="/" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
          Back to FaceWorld
        </Link>
      </div>
    );
  }

  const data = overview.data;

  return (
    <div className="mx-auto min-h-screen w-full max-w-2xl bg-background pb-16">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-surface/90 px-4 py-3 backdrop-blur-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold tracking-tight text-primary">
              Admin Dashboard
            </h1>
            <p className="truncate text-xs text-muted-foreground">
              {data ? `Signed in as ${data.viewer.roles.join(", ") || "admin"}` : "Checking access…"}
            </p>
          </div>
          <Link
            to="/"
            className="shrink-0 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground"
          >
            Exit
          </Link>
        </div>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSection(id)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                section === id
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="space-y-3 p-4">
        {overview.isPending && (
          <>
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </>
        )}

        {data && section === "users" && (
          <section className="space-y-2">
            <SectionTitle title="Users" hint={`${data.stats.totalUsers} accounts`} />
            {data.users.map((u) => {
              const isOwnerRow = u.roles.includes("owner");
              const isAdminRow = u.roles.includes("admin");
              return (
                <div key={u.id} className="fw-card p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{u.display_name}</p>
                      <p className="truncate text-xs text-muted-foreground">@{u.handle}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {(u.roles.length ? u.roles : ["user"]).map((r) => (
                          <span
                            key={r}
                            className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase text-primary"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                    {data.viewer.isOwner && !isOwnerRow && (
                      <Button
                        size="sm"
                        variant={isAdminRow ? "outline" : "default"}
                        disabled={saveRole.isPending}
                        onClick={() =>
                          saveRole.mutate({
                            data: { userId: u.id, role: "admin", grant: !isAdminRow },
                          })
                        }
                      >
                        {isAdminRow ? "Revoke admin" : "Make admin"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {data && section === "reports" && (
          <section className="space-y-2">
            <SectionTitle
              title="Reports"
              hint={`${data.stats.openReports} open / ${data.stats.totalReports} total`}
            />
            {data.reports.length === 0 && <EmptyCard text="No reports have been filed yet." />}
            {data.reports.map((r) => (
              <div key={r.id} className="fw-card space-y-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold capitalize">
                    {r.target_type} · {r.reason}
                  </p>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase">
                    {r.status}
                  </span>
                </div>
                {r.details && <p className="text-sm text-muted-foreground">{r.details}</p>}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={saveReport.isPending}
                    onClick={() => saveReport.mutate({ data: { id: r.id, status: "resolved" } })}
                  >
                    Resolve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={saveReport.isPending}
                    onClick={() => saveReport.mutate({ data: { id: r.id, status: "dismissed" } })}
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            ))}
          </section>
        )}

        {data && section === "stats" && (
          <section className="space-y-2">
            <SectionTitle title="Platform statistics" />
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Total users" value={data.stats.totalUsers} />
              <Stat label="New (7 days)" value={data.stats.newUsers7d} />
              <Stat label="Admins & owners" value={data.stats.admins} />
              <Stat label="Open reports" value={data.stats.openReports} />
              <Stat label="Total reports" value={data.stats.totalReports} />
              <Stat label="Recent admin events" value={data.stats.auditEvents} />
            </div>
          </section>
        )}

        {data && section === "settings" && (
          <section className="space-y-2">
            <SectionTitle title="Platform settings" />
            {data.settings.map((s) => (
              <div key={s.key} className="fw-card flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{s.key.replaceAll("_", " ")}</p>
                  <p className="truncate text-xs text-muted-foreground">{s.description}</p>
                </div>
                <Switch
                  checked={s.value === true}
                  disabled={saveSetting.isPending}
                  onCheckedChange={(next) =>
                    saveSetting.mutate({ data: { key: s.key, value: next } })
                  }
                />
              </div>
            ))}
          </section>
        )}

        {data && section === "logs" && (
          <section className="space-y-2">
            <SectionTitle title="Admin activity & security logs" />
            {data.logs.length === 0 && <EmptyCard text="No admin actions recorded yet." />}
            {data.logs.map((l) => (
              <div key={l.id} className="fw-card p-3">
                <p className="text-sm font-semibold">{l.action}</p>
                <p className="text-xs text-muted-foreground">
                  {l.target_type ? `${l.target_type}: ${l.target_id} · ` : ""}
                  {new Date(l.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </section>
        )}

        {data && (section === "posts" || section === "comments" || section === "notifications") && (
          <section className="space-y-2">
            <SectionTitle title={sections.find((s) => s.id === section)!.label} />
            <EmptyCard
              text={`${sections.find((s) => s.id === section)!.label} moderation is wired to the reports queue. FaceWorld ${section} still live in the app's in-session feed, so once they are persisted to the database this panel lists them for review — moderation actions already log to the security log.`}
            />
            <div className="fw-card p-3 text-sm text-muted-foreground">
              Reports about {section}:{" "}
              <span className="font-semibold text-foreground">
                {data.reports.filter((r) => r.target_type === section.replace(/s$/, "")).length}
              </span>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex items-end justify-between gap-2">
      <h2 className="text-base font-bold">{title}</h2>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="fw-card p-3">
      <p className="text-2xl font-extrabold text-primary">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function EmptyCard({ text }: { text: string }) {
  return <div className="fw-card p-3 text-sm text-muted-foreground">{text}</div>;
}
