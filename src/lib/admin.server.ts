import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type ScopedClient = SupabaseClient<Database>;

/**
 * Server-side authorization gate. Uses the caller's own RLS-scoped client and the
 * security-definer `is_admin` function so a normal user can never pass this check.
 */
export async function requireAdmin(supabase: ScopedClient, userId: string) {
  const { data: isAdmin, error } = await supabase.rpc("is_admin", { _user_id: userId });
  if (error) throw new Error("Authorization check failed");
  if (!isAdmin) throw new Error("Forbidden: admin access required");

  const { data: roleRows } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const roles = (roleRows ?? []).map((r) => r.role as AppRole);
  return { roles, isOwner: roles.includes("owner") };
}

export async function requireOwner(supabase: ScopedClient, userId: string) {
  const ctx = await requireAdmin(supabase, userId);
  if (!ctx.isOwner) throw new Error("Forbidden: owner access required");
  return ctx;
}

export async function logAdminAction(input: {
  actorId: string;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("admin_audit_logs").insert({
    actor_id: input.actorId,
    action: input.action,
    target_type: input.targetType ?? null,
    target_id: input.targetId ?? null,
    metadata: (input.metadata ?? {}) as never,
  });
}
