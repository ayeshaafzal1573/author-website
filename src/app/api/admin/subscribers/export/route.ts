import type { NextRequest } from "next/server";
import { can, getCurrentAdmin } from "@/lib/auth/admin";
import { csvResponse, toCsv } from "@/lib/csv";
import { prisma } from "@/lib/db";
import { subscriberWhere } from "@/lib/admin-queries";

export async function GET(request: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin || !can(admin.role, "members")) return new Response("Forbidden", { status: 403 });
  const params = request.nextUrl.searchParams;
  const subscribers = await prisma.subscriber.findMany({ where: subscriberWhere(params.get("q") || "", params.get("status") || ""), orderBy: { createdAt: "desc" }, take: 100_000 });
  const csv = toCsv(
    ["Email", "Name", "Status", "Source", "Subscribed at"],
    subscribers.map((s) => [s.email, s.name, s.status, s.source, s.createdAt]),
  );
  return csvResponse(`subscribers-${new Date().toISOString().slice(0, 10)}.csv`, csv);
}
