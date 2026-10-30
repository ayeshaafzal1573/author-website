import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/db";

export const ADMIN_COOKIE = "admin_session";
export const MEMBER_COOKIE = "member_session";

const ADMIN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const MEMBER_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

type Kind = "admin" | "member";

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function requestMeta() {
  const h = await headers();
  return {
    ipAddress: (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "").trim() || null,
    userAgent: h.get("user-agent")?.slice(0, 300) || null,
  };
}

export async function createSession(kind: Kind, subjectId: string) {
  const token = randomBytes(32).toString("base64url");
  const ttl = kind === "admin" ? ADMIN_TTL_MS : MEMBER_TTL_MS;
  const expiresAt = new Date(Date.now() + ttl);
  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      expiresAt,
      ...(kind === "admin" ? { adminUserId: subjectId } : { memberId: subjectId }),
      ...(await requestMeta()),
    },
  });
  const store = await cookies();
  store.set(kind === "admin" ? ADMIN_COOKIE : MEMBER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/*
 * Validated sessions are remembered for a short time so each click doesn't need a database round trip.
 * Logout, password changes, deactivation and profile edits clear this cache immediately (on this server).
 */
const SESSION_CACHE_MS = 30_000;
type CachedSession = NonNullable<Awaited<ReturnType<typeof loadSession>>>;
const sessionCache = new Map<string, { session: CachedSession; until: number }>();

function loadSession(tokenHash: string, kind: Kind) {
  return prisma.session.findUnique({
    where: { tokenHash },
    include: { adminUser: kind === "admin", member: kind === "member" },
  });
}

export function clearSessionCache() {
  sessionCache.clear();
}

export async function readSession(kind: Kind) {
  const store = await cookies();
  const token = store.get(kind === "admin" ? ADMIN_COOKIE : MEMBER_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = Date.now();
  const hit = sessionCache.get(`${kind}:${tokenHash}`);
  if (hit && hit.until > now && hit.session.expiresAt.getTime() > now) return hit.session;

  const session = await loadSession(tokenHash, kind);
  if (!session || session.expiresAt.getTime() < now) {
    sessionCache.delete(`${kind}:${tokenHash}`);
    return null;
  }
  if (sessionCache.size > 5000) sessionCache.clear();
  sessionCache.set(`${kind}:${tokenHash}`, { session, until: now + SESSION_CACHE_MS });
  return session;
}

export async function destroySession(kind: Kind) {
  const store = await cookies();
  const name = kind === "admin" ? ADMIN_COOKIE : MEMBER_COOKIE;
  const token = store.get(name)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  clearSessionCache();
  store.delete(name);
}

export async function destroyAllSessions(where: { adminUserId?: string; memberId?: string }, exceptCurrent?: Kind) {
  let keep: string | undefined;
  if (exceptCurrent) {
    const token = (await cookies()).get(exceptCurrent === "admin" ? ADMIN_COOKIE : MEMBER_COOKIE)?.value;
    keep = token ? hashToken(token) : undefined;
  }
  await prisma.session.deleteMany({ where: { ...where, ...(keep ? { NOT: { tokenHash: keep } } : {}) } });
  clearSessionCache();
}

export async function purgeExpiredSessions() {
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}
