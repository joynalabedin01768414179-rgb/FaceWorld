import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in or sign up — FaceWorld 🌎" },
      {
        name: "description",
        content:
          "Create your FaceWorld account or log in with email and password to see your feed, stories and shorts.",
      },
      { property: "og:title", content: "Sign in or sign up — FaceWorld 🌎" },
      {
        property: "og:description",
        content: "Join FaceWorld — a mobile-first social network for feeds, stories and shorts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

type Mode = "login" | "signup" | "forgot";

const emailSchema = z.string().trim().email("Enter a valid email address").max(255);
const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(72);

/** Turns Supabase auth errors into guidance the user can act on. */
function authErrorMessage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("weak") || m.includes("pwned"))
    return "That password has appeared in known data breaches. Please choose a different one.";
  if (m.includes("email not confirmed"))
    return "Your email isn't confirmed yet. Use “Resend confirmation email” below.";
  if (m.includes("invalid login credentials"))
    return "Email or password is incorrect. If you forgot it, use “Forgot password?”.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "That email already has a FaceWorld account — log in or reset your password instead.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Please wait a few minutes and try again.";
  return message;
}
const nameSchema = z.string().trim().min(2, "Name must be at least 2 characters").max(60);
const handleSchema = z
  .string()
  .trim()
  .min(3, "Handle must be at least 3 characters")
  .max(24)
  .regex(/^[a-z0-9_]+$/, "Handle can use lowercase letters, numbers and underscores only");

function AuthPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<null | "confirm" | "reset">(null);
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) void navigate({ to: "/", replace: true });
  }, [loading, user, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const parsedEmail = emailSchema.safeParse(email);
      if (!parsedEmail.success) {
        toast.error(parsedEmail.error.issues[0]?.message ?? "Invalid email");
        return;
      }

      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(parsedEmail.data, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSent("reset");
        toast.success("Password reset link sent");
        return;
      }

      const parsedPassword = passwordSchema.safeParse(password);
      if (!parsedPassword.success) {
        toast.error(parsedPassword.error.issues[0]?.message ?? "Invalid password");
        return;
      }

      if (mode === "signup") {
        const parsedName = nameSchema.safeParse(name);
        if (!parsedName.success) {
          toast.error(parsedName.error.issues[0]?.message ?? "Invalid name");
          return;
        }
        const parsedHandle = handleSchema.safeParse(handle.toLowerCase());
        if (!parsedHandle.success) {
          toast.error(parsedHandle.error.issues[0]?.message ?? "Invalid handle");
          return;
        }
        const { error } = await supabase.auth.signUp({
          email: parsedEmail.data,
          password: parsedPassword.data,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: parsedName.data, handle: parsedHandle.data },
          },
        });
        if (error) throw error;
        setSent("confirm");
        toast.success("Account created — check your email to confirm");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: parsedEmail.data,
        password: parsedPassword.data,
      });
      if (error) throw error;
      toast.success("Welcome back to FaceWorld 🌎");
      void navigate({ to: "/", replace: true });
    } catch (error) {
      toast.error(
        error instanceof Error ? authErrorMessage(error.message) : "Something went wrong",
      );
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) {
      toast.error("Enter your email address first");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: parsedEmail.data,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      toast.success("Confirmation email sent — check your inbox and spam folder");
    } catch (error) {
      toast.error(
        error instanceof Error ? authErrorMessage(error.message) : "Could not send email",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-7 text-center">
        <img
          src="/faceworld-logo.png"
          alt="FaceWorld"
          className="mx-auto h-14 w-14 rounded-2xl object-contain"
        />
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-primary">FaceWorld</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "signup"
            ? "Create your account to join the world."
            : mode === "forgot"
              ? "We'll email you a reset link."
              : "Log in to see your feed."}
        </p>
      </div>

      <div className="rounded-2xl border border-border/70 bg-surface p-5 [box-shadow:var(--shadow-nav)]">
        {sent ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-foreground">
              {sent === "confirm"
                ? `We sent a confirmation link to ${email}. Click it to activate your FaceWorld account, then log in.`
                : `If ${email} is registered with FaceWorld, a password reset link is on its way. Open it on this device, set a new password, then log back into the same account.`}
            </p>
            <p className="text-xs text-muted-foreground">
              Nothing yet? Check your spam folder — the link is valid for 1 hour.
            </p>
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                setSent(null);
                setMode("login");
              }}
            >
              Back to login
            </Button>
          </div>
        ) : (
          <>
            {mode !== "forgot" && (
              <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-secondary p-1 text-sm font-semibold">
                {(["login", "signup"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={
                      mode === m
                        ? "rounded-full bg-background py-2 text-primary"
                        : "rounded-full py-2 text-muted-foreground"
                    }
                  >
                    {m === "login" ? "Log in" : "Sign up"}
                  </button>
                ))}
              </div>
            )}

            <form className="space-y-4" onSubmit={onSubmit}>
              {mode === "signup" && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Full name</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Joynal Abedin"
                      autoComplete="name"
                      maxLength={60}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="handle">Handle</Label>
                    <Input
                      id="handle"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value.toLowerCase())}
                      placeholder="joynal"
                      autoComplete="username"
                      maxLength={24}
                    />
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={255}
                />
              </div>

              {mode !== "forgot" && (
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    maxLength={72}
                  />
                </div>
              )}

              <Button type="submit" disabled={busy} className="h-11 w-full text-base font-semibold">
                {busy
                  ? "Please wait…"
                  : mode === "signup"
                    ? "Create account"
                    : mode === "forgot"
                      ? "Send reset link"
                      : "Log in"}
              </Button>
            </form>

            <div className="mt-4 text-center text-sm">
              {mode === "forgot" ? (
                <button
                  type="button"
                  className="font-semibold text-primary"
                  onClick={() => setMode("login")}
                >
                  Back to login
                </button>
              ) : (
                <button
                  type="button"
                  className="font-semibold text-primary"
                  onClick={() => setMode("forgot")}
                >
                  Forgot password?
                </button>
              )}
            </div>

            {mode === "login" && (
              <div className="mt-2 text-center text-xs">
                <button
                  type="button"
                  disabled={busy}
                  className="text-muted-foreground underline"
                  onClick={() => void resendConfirmation()}
                >
                  Resend confirmation email
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <Link to="/" className="mt-6 text-center text-xs text-muted-foreground">
        Continue browsing FaceWorld
      </Link>
    </div>
  );
}
