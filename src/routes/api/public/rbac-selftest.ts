import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

// TEMPORARY self-test route (removed after verification).
export const Route = createFileRoute("/api/public/rbac-selftest")({
  server: {
    handlers: {
      GET: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const url = process.env["SUPABASE_URL"]!;
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
        const email = `rbac-selftest-${Date.now()}@example.com`;
        const password = `Zx9!${Math.random().toString(36).slice(2)}Aa1`;
        const out: Record<string, unknown> = {};

        const created = await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
        });
        const testId = created.data.user?.id;
        out["created"] = { ok: !!testId, error: created.error?.message };

        if (testId) {
          const anonClient = createClient(url, key, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const signIn = await anonClient.auth.signInWithPassword({ email, password });
          const token = signIn.data.session?.access_token;
          out["signIn"] = { ok: !!token, error: signIn.error?.message };

          if (token) {
            const headers = { apikey: key, Authorization: `Bearer ${token}` };
            const rpc = await fetch(`${url}/rest/v1/rpc/is_admin`, {
              method: "POST",
              headers: { ...headers, "content-type": "application/json" },
              body: JSON.stringify({ _user_id: testId }),
            });
            out["isAdmin"] = await rpc.text();
            for (const t of ["user_roles", "reports", "admin_audit_logs", "profiles"]) {
              const r = await fetch(`${url}/rest/v1/${t}?select=*`, { headers });
              out[t] = (await r.text()).slice(0, 200);
            }
          }
          const del = await supabaseAdmin.auth.admin.deleteUser(testId);
          out["cleanup"] = { deleted: !del.error, error: del.error?.message };
        }

        return new Response(JSON.stringify(out, null, 2), {
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});
