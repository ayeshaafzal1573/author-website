import { MessageActions } from "@/components/admin/audience-actions";
import { AdminHeader, Badge } from "@/components/admin/ui";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { formatDateTime, pageCount, parsePage } from "@/lib/utils";

export const metadata = { title: "Messages" };
const PER_PAGE = 20;

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdminPage("members");
  const page = parsePage((await searchParams).page);
  const [total, messages] = await Promise.all([
    prisma.contactMessage.count(),
    prisma.contactMessage.findMany({ orderBy: [{ isRead: "asc" }, { createdAt: "desc" }], take: PER_PAGE, skip: (page - 1) * PER_PAGE }),
  ]);
  return (
    <>
      <AdminHeader title="Messages" description="Submissions from the contact form." />
      {messages.length === 0 ? (
        <EmptyState title="No messages yet" description="Messages sent through the contact page will appear here." />
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id} className={`border bg-paper p-5 ${m.isRead ? "border-line" : "border-accent/60"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {!m.isRead && <Badge tone="amber">New</Badge>} {m.subject || "(no subject)"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {m.name} ·{" "}
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "Your message"}`)}`} className="text-ink hover:text-accent">
                      {m.email}
                    </a>{" "}
                    · {formatDateTime(m.createdAt)}
                  </p>
                </div>
                <MessageActions id={m.id} isRead={m.isRead} />
              </div>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6">
        <Pagination page={page} totalPages={pageCount(total, PER_PAGE)} basePath="/admin/messages" />
      </div>
    </>
  );
}
