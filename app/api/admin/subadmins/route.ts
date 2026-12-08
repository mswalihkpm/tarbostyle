import { NextRequest, NextResponse } from "next/server";
import { hashPassword, requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const current = await requireAdmin(undefined, true);
    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        admins: [
          {
            id: current.id,
            username: current.username,
            full_name: current.fullName,
            is_main_admin: true,
            is_active: true,
            permissions: current.permissions,
          },
        ],
      });
    }
    const sb = getSupabaseServer();
    const [{ data: accounts }, { data: perms }] = await Promise.all([
      sb
        .from("admin_accounts")
        .select("id, username, full_name, is_main_admin, is_active, created_at")
        .order("created_at", { ascending: true }),
      sb.from("admin_permissions").select("*"),
    ]);

    return NextResponse.json({
      admins: (accounts ?? []).map((a) => ({
        ...a,
        permissions: (perms ?? [])
          .filter((p) => p.admin_id === a.id)
          .map((p) => p.permission_key),
      })),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const main = await requireAdmin(undefined, true);
    const { username, password, fullName, permissions } = await req.json();

    if (!username || !password || !fullName) {
      return NextResponse.json(
        { error: "Username, password, and full name are required" },
        { status: 400 }
      );
    }

    const sb = getSupabaseServer();
    const { data: created, error } = await sb
      .from("admin_accounts")
      .insert({
        username: String(username).trim(),
        password_hash: hashPassword(String(password)),
        full_name: String(fullName).trim(),
        is_main_admin: false,
        is_active: true,
      })
      .select("id, username, full_name, is_main_admin, is_active")
      .single();

    if (error || !created) {
      return NextResponse.json(
        { error: error?.message || "Failed to create sub-admin" },
        { status: 400 }
      );
    }

    if (Array.isArray(permissions) && permissions.length > 0) {
      await sb.from("admin_permissions").insert(
        permissions.map((p: string) => ({
          admin_id: created.id,
          permission_key: p,
        }))
      );
    }

    await sb.from("audit_logs").insert({
      admin_id: main.id,
      admin_username: main.username,
      action: "CREATE_SUBADMIN",
      entity_type: "admin_account",
      entity_id: created.id,
      details: { username: created.username, permissions },
    });

    return NextResponse.json({ admin: created });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const main = await requireAdmin(undefined, true);
    const { id, is_active, permissions, password } = await req.json();
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    const sb = getSupabaseServer();
    const { data: target } = await sb
      .from("admin_accounts")
      .select("is_main_admin, username")
      .eq("id", id)
      .single();

    if (!target) return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    if (target.is_main_admin && is_active === false) {
      return NextResponse.json(
        { error: "Main Admin cannot be disabled." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    if (is_active !== undefined && !target.is_main_admin) {
      updates.is_active = Boolean(is_active);
    }
    if (password) {
      updates.password_hash = hashPassword(String(password));
    }
    if (Object.keys(updates).length > 0) {
      await sb.from("admin_accounts").update(updates).eq("id", id);
    }

    if (Array.isArray(permissions) && !target.is_main_admin) {
      await sb.from("admin_permissions").delete().eq("admin_id", id);
      if (permissions.length > 0) {
        await sb.from("admin_permissions").insert(
          permissions.map((p: string) => ({
            admin_id: id,
            permission_key: p,
          }))
        );
      }
    }

    await sb.from("audit_logs").insert({
      admin_id: main.id,
      admin_username: main.username,
      action: "UPDATE_SUBADMIN",
      entity_type: "admin_account",
      entity_id: id,
      details: { username: target.username, permissions, is_active },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const main = await requireAdmin(undefined, true);
    const { id } = await req.json();
    const sb = getSupabaseServer();

    const { data: target } = await sb
      .from("admin_accounts")
      .select("is_main_admin, username")
      .eq("id", id)
      .single();

    if (!target) return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    if (target.is_main_admin) {
      return NextResponse.json(
        { error: "Main Admin account is protected and cannot be deleted." },
        { status: 403 }
      );
    }

    await sb.from("admin_accounts").delete().eq("id", id);
    await sb.from("audit_logs").insert({
      admin_id: main.id,
      admin_username: main.username,
      action: "DELETE_SUBADMIN",
      entity_type: "admin_account",
      entity_id: id,
      details: { username: target.username },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
