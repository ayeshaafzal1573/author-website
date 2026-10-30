"use server";

import { prisma } from "@/lib/db";
import { guard, ok, fail, type ActionResult } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/admin";
import { deleteFile } from "@/lib/storage";

export async function deleteMedia(id: string): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("content");
    const asset = await prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) return fail("File not found.");
    await deleteFile(asset.storageKey);
    await prisma.mediaAsset.delete({ where: { id } });
    return ok("File deleted. Pages still referencing it will show a placeholder.");
  });
}
