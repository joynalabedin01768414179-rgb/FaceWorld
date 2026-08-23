import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, Home, LogOut, PlaySquare, Search, Shield, User } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useNotifications } from "@/lib/social";
import { useAuth } from "@/hooks/useAuth";
import { getAdminContext } from "@/lib/admin.functions";
import { FwAvatar } from "./Avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";


const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/search", label: "Search", icon: Search },
  { to: "/shorts", label: "Shorts", icon: PlaySquare },
  { to: "/notifications", label: "Alerts", icon: Bell },
  { to: "/profile/$handle", label: "Profile", icon: User },
] as const;

export function AppShell({
  children,
  title,
  transparentHeader = false,
}: {
  children: ReactNode;
  title?: string;
  transparentHeader?: boolean;
}) {
  const notifications = useNotifications();
  const unreadCount = notifications.data?.filter((n) => !n.read_at).length ?? 0;
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, profile, avatarUrl, signOut } = useAuth();
  const navigate = useNavigate();
  const fetchAdminContext = useServerFn(getAdminContext);
  const adminContext = useQuery({
    queryKey: ["admin-context", user?.id ?? null],
    queryFn: () => fetchAdminContext(),
    enabled: !!user,
    retry: false,
  });


  async function handleSignOut() {
    await signOut();
    toast.success("Logged out of FaceWorld");
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col bg-background">
      <header
        className={cn(
          "sticky top-0 z-30 border-b border-border/70 backdrop-blur-lg",
          transparentHeader ? "bg-background/60" : "bg-surface/85",
        )}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <img
              src="/faceworld-logo.png"
              alt="FaceWorld"
              className="h-9 w-9 shrink-0 rounded-xl object-contain"
            />
            <span className="truncate text-xl font-extrabold tracking-tight text-primary">
              {title ?? "FaceWorld"}
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/search"
              aria-label="Search FaceWorld"
              className="grid h-9 w-9 place-items-center rounded-full bg-secondary text-secondary-foreground"
            >
              <Search className="h-[18px] w-[18px]" />
            </Link>
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative grid h-9 w-9 place-items-center rounded-full bg-secondary text-secondary-foreground"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-like px-1 text-[10px] font-bold text-primary-foreground">
                  {unreadCount}
                </span>
              )}
            </Link>
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger aria-label="Your account">
                  <FwAvatar name={profile?.display_name ?? profile?.handle ?? "FaceWorld"} src={avatarUrl} size={34} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">
                    {profile?.display_name ?? user.email}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile/$handle" params={{ handle: "you" }}>
                      <User className="mr-2 h-4 w-4" /> Your profile
                    </Link>
                  </DropdownMenuItem>
                  {adminContext.data?.isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link to="/admin">
                        <Shield className="mr-2 h-4 w-4" /> Admin dashboard
                      </Link>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem onSelect={() => void handleSignOut()}>
                    <LogOut className="mr-2 h-4 w-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                to="/auth"
                className="rounded-full bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24">{children}</main>

      <nav className="fixed bottom-0 left-1/2 z-40 w-full max-w-2xl -translate-x-1/2 border-t border-border/70 bg-surface/95 backdrop-blur-lg [box-shadow:var(--shadow-nav)]">
        <ul className="grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
          {tabs.map(({ to, label, icon: Icon }) => {
            const active =
              to === "/" ? pathname === "/" : pathname.startsWith(to.replace("/$handle", ""));
            return (
              <li key={to}>
                <Link
                  to={to}
                  params={{ handle: "you" }}
                  className={cn(
                    "flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-8 w-12 place-items-center rounded-full transition-colors",
                      active && "bg-brand-soft",
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
