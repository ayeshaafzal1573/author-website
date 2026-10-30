"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { emailField, fail, guard, ok, parseForm, passwordField, requiredText, type ActionResult } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/admin";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/lib/auth/password";
import { clearSessionCache, createSession, destroyAllSessions, destroySession, purgeExpiredSessions } from "@/lib/auth/session";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({ email: emailField, password: z.string().min(1, "Enter your password").max(200) });

export async function loginAdmin(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { data, error } = parseForm(loginSchema, formData);
    if (error) return error;
    const ip = await clientIp();
    const key = `${ip}:${data.email}`;
    const perAccount = await rateLimit("admin-login", 5, 15 * 60 * 1000, key);
    const perIp = await rateLimit("admin-login-ip", 25, 15 * 60 * 1000, ip);
    if (!perAccount.ok || !perIp.ok) return fail("Too many sign-in attempts. Please wait 15 minutes and try again.");

    const admin = await prisma.adminUser.findUnique({ where: { email: data.email } });
    if (!admin || !admin.isActive) {
      await burnPasswordCheck(data.password);
      return fail("Incorrect email or password.");
    }
    if (!(await verifyPassword(data.password, admin.passwordHash))) return fail("Incorrect email or password.");

    resetRateLimit("admin-login", key);
    await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
    await createSession("admin", admin.id);
    await purgeExpiredSessions();
    return ok("Signed in.", { redirectTo: "/admin" });
  });
}

export async function logoutAdmin() {
  await destroySession("admin");
  redirect("/admin/login");
}

const profileSchema = z.object({ name: requiredText(120, "Name"), email: emailField, avatarUrl: z.string().max(500).optional() });

export async function updateAdminProfile(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const admin = await requireAdmin();
    const { data, error } = parseForm(profileSchema, formData);
    if (error) return error;
    await prisma.adminUser.update({ where: { id: admin.id }, data: { name: data.name, email: data.email, avatarUrl: data.avatarUrl || null } });
    clearSessionCache();
    return ok("Profile updated.");
  });
}

const passwordSchema = z
  .object({ current: z.string().min(1, "Enter your current password"), password: passwordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

export async function changeAdminPassword(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const admin = await requireAdmin();
    const { data, error } = parseForm(passwordSchema, formData);
    if (error) return error;
    const record = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
    if (!(await verifyPassword(data.current, record.passwordHash))) return fail("Your current password is incorrect.", { current: ["Incorrect password"] });
    await prisma.adminUser.update({ where: { id: admin.id }, data: { passwordHash: await hashPassword(data.password) } });
    // Sign out every other device.
    await destroyAllSessions({ adminUserId: admin.id }, "admin");
    return ok("Password changed. Other sessions have been signed out.");
  });
}
