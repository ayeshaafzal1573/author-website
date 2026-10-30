"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkbox, emailField, fail, guard, ok, parseForm, passwordField, requiredText, type ActionResult } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/admin";
import { hashPassword } from "@/lib/auth/password";
import { clearSessionCache, destroyAllSessions } from "@/lib/auth/session";

const roleField = z.enum(["OWNER", "ADMIN", "EDITOR"]);

const createSchema = z.object({ name: requiredText(120, "Name"), email: emailField, role: roleField, password: passwordField });

export async function createAdminUser(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("users");
    const { data, error } = parseForm(createSchema, formData);
    if (error) return error;
    if (await prisma.adminUser.findUnique({ where: { email: data.email } })) return fail("An admin with this email already exists.", { email: ["Already in use"] });
    await prisma.adminUser.create({ data: { name: data.name, email: data.email, role: data.role, passwordHash: await hashPassword(data.password) } });
    return ok(`${data.name} can now sign in.`);
  });
}

async function remainingOwners(excludingId: string) {
  return prisma.adminUser.count({ where: { role: "OWNER", isActive: true, NOT: { id: excludingId } } });
}

const updateSchema = z.object({ role: roleField, isActive: checkbox, password: z.union([z.literal(""), passwordField]).optional() });

export async function updateAdminUser(id: string, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const current = await requireAdmin("users");
    const { data, error } = parseForm(updateSchema, formData);
    if (error) return error;
    const target = await prisma.adminUser.findUnique({ where: { id } });
    if (!target) return fail("User not found.");
    if (id === current.id && (data.role !== target.role || !data.isActive)) return fail("You cannot change your own role or deactivate yourself.");
    if (target.role === "OWNER" && (data.role !== "OWNER" || !data.isActive) && (await remainingOwners(id)) === 0) return fail("At least one active owner is required.");

    await prisma.adminUser.update({
      where: { id },
      data: { role: data.role, isActive: data.isActive, ...(data.password ? { passwordHash: await hashPassword(data.password) } : {}) },
    });
    if (!data.isActive || data.password) await destroyAllSessions({ adminUserId: id });
    clearSessionCache();
    return ok("User updated.");
  });
}

export async function deleteAdminUser(id: string): Promise<ActionResult> {
  return guard(async () => {
    const current = await requireAdmin("users");
    if (id === current.id) return fail("You cannot delete your own account.");
    const target = await prisma.adminUser.findUnique({ where: { id } });
    if (!target) return fail("User not found.");
    if (target.role === "OWNER" && (await remainingOwners(id)) === 0) return fail("At least one active owner is required.");
    await prisma.adminUser.delete({ where: { id } });
    clearSessionCache();
    return ok("User removed.");
  });
}
