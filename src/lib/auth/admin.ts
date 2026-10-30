import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { AdminRole } from "@/generated/prisma/enums";
import { readSession } from "@/lib/auth/session";

export type Permission = "content" | "store" | "members" | "settings" | "users";

const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  OWNER: ["content", "store", "members", "settings", "users"],
  ADMIN: ["content", "store", "members", "settings"],
  EDITOR: ["content"],
};

export function can(role: AdminRole, permission: Permission) {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export const getCurrentAdmin = cache(async () => {
  const session = await readSession("admin");
  const admin = session?.adminUser;
  if (!admin || !admin.isActive) return null;
  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    avatarUrl: admin.avatarUrl,
  };
});
export type CurrentAdmin = NonNullable<Awaited<ReturnType<typeof getCurrentAdmin>>>;

/** For pages: redirects to login (or dashboard if lacking permission). */
export async function requireAdminPage(permission?: Permission) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (permission && !can(admin.role, permission)) redirect("/admin?denied=1");
  return admin;
}

export class AuthError extends Error {}

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireAdmin(permission?: Permission) {
  const admin = await getCurrentAdmin();
  if (!admin) throw new AuthError("Your session has expired. Please sign in again.");
  if (permission && !can(admin.role, permission)) throw new AuthError("You do not have permission to do that.");
  return admin;
}
