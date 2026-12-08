import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { getSupabaseServer, isSupabaseConfigured } from "./supabase-server";
import { AdminPermissionKey, AdminSessionUser } from "./types";

const SESSION_COOKIE = "votex_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "votex-dev-fallback-secret-change-in-prod"
  );
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

interface TokenPayload {
  id: string;
  username: string;
  exp: number;
}

export function signSessionToken(payload: TokenPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return null;
    const expected = crypto
      .createHmac("sha256", getSessionSecret())
      .update(data)
      .digest("base64url");
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf-8")
    ) as TokenPayload;
    if (!parsed.exp || Date.now() / 1000 > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function ensureMainAdminExists(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const sb = getSupabaseServer();
  const { count } = await sb
    .from("admin_accounts")
    .select("id", { count: "exact", head: true });

  if ((count ?? 0) === 0) {
    const defaultUser = process.env.ADMIN_DEFAULT_USERNAME || "admin";
    const defaultPass = process.env.ADMIN_DEFAULT_PASSWORD || "VotexAdmin@2026";
    await sb.from("admin_accounts").insert({
      username: defaultUser,
      password_hash: hashPassword(defaultPass),
      full_name: "Main Administrator",
      is_main_admin: true,
      is_active: true,
    });
  }
}

export async function getAdminFromCookies(): Promise<AdminSessionUser | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  if (!isSupabaseConfigured()) {
    return {
      id: payload.id,
      username: payload.username,
      fullName: "Main Administrator (Local Preview)",
      isMainAdmin: true,
      permissions: [
        "products",
        "categories",
        "stock",
        "orders",
        "customers",
        "reviews",
        "coupons",
        "content",
        "reports",
        "backups",
      ],
    };
  }

  const sb = getSupabaseServer();
  const { data: admin } = await sb
    .from("admin_accounts")
    .select("id, username, full_name, is_main_admin, is_active")
    .eq("id", payload.id)
    .maybeSingle();

  if (!admin || !admin.is_active) return null;

  let permissions: AdminPermissionKey[] = [];
  if (admin.is_main_admin) {
    permissions = [
      "products",
      "categories",
      "stock",
      "orders",
      "customers",
      "reviews",
      "coupons",
      "content",
      "reports",
      "backups",
    ];
  } else {
    const { data: perms } = await sb
      .from("admin_permissions")
      .select("permission_key")
      .eq("admin_id", admin.id);
    permissions = (perms ?? []).map(
      (p) => p.permission_key as AdminPermissionKey
    );
  }

  return {
    id: admin.id,
    username: admin.username,
    fullName: admin.full_name,
    isMainAdmin: Boolean(admin.is_main_admin),
    permissions,
  };
}

export async function requireAdmin(
  requiredPermission?: AdminPermissionKey,
  requireMainAdmin = false
): Promise<AdminSessionUser> {
  const admin = await getAdminFromCookies();
  if (!admin) {
    throw new Error("UNAUTHORIZED");
  }
  if (requireMainAdmin && !admin.isMainAdmin) {
    throw new Error("FORBIDDEN");
  }
  if (
    requiredPermission &&
    !admin.isMainAdmin &&
    !admin.permissions.includes(requiredPermission)
  ) {
    throw new Error("FORBIDDEN");
  }
  return admin;
}

export function setAdminSessionCookie(adminId: string, username: string): void {
  const token = signSessionToken({
    id: adminId,
    username,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearAdminSessionCookie(): void {
  cookies().delete(SESSION_COOKIE);
}
