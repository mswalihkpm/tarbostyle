import { NextRequest, NextResponse } from "next/server";
import {
  clearAdminSessionCookie,
  ensureMainAdminExists,
  getAdminFromCookies,
  setAdminSessionCookie,
  verifyPassword,
} from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET() {
  const admin = await getAdminFromCookies();
  if (!admin) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, admin });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`admin-login:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again in 15 minutes." },
      { status: 429 }
    );
  }

  if (!isSupabaseConfigured()) {
    const { username, password } = await req.json();
    const expectedUser = process.env.ADMIN_DEFAULT_USERNAME || "naeemen";
    const expectedPass = process.env.ADMIN_DEFAULT_PASSWORD || "78989";
    if (String(username ?? "").trim() === expectedUser && String(password ?? "") === expectedPass) {
      setAdminSessionCookie("local-main-admin", expectedUser);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  try {
    await ensureMainAdminExists();
    const { username, password } = await req.json();
    const cleanUser = String(username ?? "").trim();
    const cleanPass = String(password ?? "");

    if (!cleanUser || !cleanPass) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      );
    }

    const sb = getSupabaseServer();
    const { data: admin } = await sb
      .from("admin_accounts")
      .select("*")
      .eq("username", cleanUser)
      .maybeSingle();

    if (!admin) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    if (!admin.is_active) {
      return NextResponse.json({ error: "Account is disabled." }, { status: 403 });
    }

    if (admin.locked_until && new Date(admin.locked_until).getTime() > Date.now()) {
      return NextResponse.json(
        { error: "Account temporarily locked due to failed attempts. Try again later." },
        { status: 423 }
      );
    }

    const ok = verifyPassword(cleanPass, admin.password_hash);
    if (!ok) {
      const attempts = Number(admin.failed_attempts ?? 0) + 1;
      const lockedUntil =
        attempts >= 5 ? new Date(Date.now() + 15 * 60_000).toISOString() : null;
      await sb
        .from("admin_accounts")
        .update({ failed_attempts: attempts, locked_until: lockedUntil })
        .eq("id", admin.id);

      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    await sb
      .from("admin_accounts")
      .update({ failed_attempts: 0, locked_until: null })
      .eq("id", admin.id);

    setAdminSessionCookie(admin.id, admin.username);

    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: "ADMIN_LOGIN",
      entity_type: "admin_account",
      entity_id: admin.id,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}

export async function DELETE() {
  clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
