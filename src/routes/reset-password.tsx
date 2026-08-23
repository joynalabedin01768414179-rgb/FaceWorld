import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — FaceWorld 🌎" },
      {
        name: "description",
        content: "Choose a new password for your FaceWorld account and get back to your feed.",
      },
      { property: "og:title", content: "Reset your password — FaceWorld 🌎" },
      {
        property: "og:description",
        content: "Set a new FaceWorld password from your recovery link.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be 72 characters or fewer");

type LinkState = "checking" | "ready" | "invalid";

/**
 * Establishes the recovery session from the email link. Supabase may deliver it
 * as a PKCE `?code=`, as `#access_token=...&type=recovery`, or as an error in
 * either place when the link has expired.
 */
async function consumeRecoveryLink(): Promise<boolean> {
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
  const errorDescription =
    url.searchParams.get("error_description") ?? hash.get("error_description");
  if (errorDescription) return false;

  const code = url.searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return false;
  }

  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");
  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) return false;
  }

  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [linkState, setLinkState] = useState<LinkState>("checking");
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    // The Supabase client also emits PASSWORD_RECOVERY once it parses the URL.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!cancelled && session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN")) {
        setLinkState("ready");
      }
    });

    void (async () => {
      const ok = await consumeRecoveryLink();
      if (!cancelled) setLinkState(ok ? "ready" : "invalid");
      if (ok) {
        // Keep the tokens out of the address bar / history.
        window.history.replaceState({}, "", window.location.pathname);
      }
    })();

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid password");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: parsed.data });
      if (error) {
        if (error.message.toLowerCase().includes("weak") || error.message.includes("pwned")) {
          throw new Error(
            "That password has appeared in known data breaches. Please pick a different one.",
          );
        }
        if (error.message.toLowerCase().includes("session")) {
          setLinkState("invalid");
          throw new Error("Your reset link expired. Request a new one and try again.");
        }
        throw error;
      }
      // Sign out so the user proves the new password works on the same account.
      await supabase.auth.signOut();
      toast.success("Password updated 🎉 Log in with your new password.");
      void navigate({ to: "/auth", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update password");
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
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-primary">New password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Set a new password for your FaceWorld account.
        </p>
      </div>

      <div className="rounded-2xl border border-border/70 bg-surface p-5 [box-shadow:var(--shadow-nav)]">
        {linkState === "checking" && (
          <p className="py-6 text-center text-sm text-muted-foreground">Checking your link…</p>
        )}

        {linkState === "invalid" && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-foreground">
              This password reset link is invalid or has expired. Request a fresh link from the
              login page — your account and all your data stay exactly as they are.
            </p>
            <Button asChild variant="secondary" className="w-full">
              <Link to="/auth">Back to login</Link>
            </Button>
          </div>
        )}

        {linkState === "ready" && (
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="password">New password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                maxLength={72}
              />
              <p className="text-xs text-muted-foreground">
                At least 8 characters. Avoid passwords you have used on other sites.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm">Confirm password</Label>
              <Input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                maxLength={72}
              />
            </div>
            <Button type="submit" disabled={busy} className="h-11 w-full text-base font-semibold">
              {busy ? "Updating…" : "Update password"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
