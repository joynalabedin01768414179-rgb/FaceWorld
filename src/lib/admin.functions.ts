import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireAdmin, requireOwner, logAdminAction, type AppRole } from "./admin.server";

export const getAdminContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin", {
      _user_id: context.userId,
    });
    const { data: roleRows } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    return {
      isAdmin: Boolean(isAdmin),
      roles: (roleRows ?? []).map((r) => r.role as AppRole),
    };
  });

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { roles, isOwner } = await requireAdmin(supabase, userId);

    const [profiles, roleRows, reports, settings, logs] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, handle, display_name, bio, created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase.from("user_roles").select("user_id, role"),
      supabase
        .from("reports")
        .select("id, target_type, target_id, reason, details, status, review_notes, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("platform_settings").select("key, value, description, updated_at").order("key"),
      supabase
        .from("admin_audit_logs")
        .select("id, actor_id, action, target_type, target_id, metadata, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const roleMap = new Map<string, AppRole[]>();
    for (const row of roleRows.data ?? []) {
      const list = roleMap.get(row.user_id) ?? [];
      list.push(row.role as AppRole);
      roleMap.set(row.user_id, list);
    }

    const users = (profiles.data ?? []).map((p) => ({
      ...p,
      roles: roleMap.get(p.id) ?? [],
    }));

    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const openReports = (reports.data ?? []).filter((r) => r.status === "open").length;

    return {
      viewer: { roles, isOwner, userId },
      users,
      reports: reports.data ?? [],
      settings: settings.data ?? [],
      logs: logs.data ?? [],
      stats: {
        totalUsers: users.length,
        newUsers7d: users.filter((u) => new Date(u.created_at).getTime() > weekAgo).length,
        admins: users.filter((u) => u.roles.some((r) => r === "owner" || r === "admin")).length,
        totalReports: (reports.data ?? []).length,
        openReports,
        auditEvents: (logs.data ?? []).length,
      },
    };
  });

export const updateReportStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string; status: string; reviewNotes?: string }) => data)
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("reports")
      .update({
        status: data.status,
        review_notes: data.reviewNotes ?? null,
        reviewed_by: context.userId,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await logAdminAction({
      actorId: context.userId,
      action: "report.status_changed",
      targetType: "report",
      targetId: data.id,
      metadata: { status: data.status },
    });
    return { ok: true };
  });

export const updatePlatformSetting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { key: string; value: boolean }) => data)
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("platform_settings")
      .update({ value: data.value as never, updated_by: context.userId })
      .eq("key", data.key);
    if (error) throw new Error(error.message);
    await logAdminAction({
      actorId: context.userId,
      action: "setting.updated",
      targetType: "platform_setting",
      targetId: data.key,
      metadata: { value: data.value },
    });
    return { ok: true };
  });

export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string; role: AppRole; grant: boolean }) => data)
  .handler(async ({ data, context }) => {
    await requireOwner(context.supabase, context.userId);
    if (data.role === "owner") throw new Error("The owner role cannot be changed from the app");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.grant) {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: data.userId, role: data.role }, { onConflict: "user_id,role" });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", data.role);
      if (error) throw new Error(error.message);
    }

    await logAdminAction({
      actorId: context.userId,
      action: data.grant ? "role.granted" : "role.revoked",
      targetType: "user",
      targetId: data.userId,
      metadata: { role: data.role },
    });
    return { ok: true };
  });
