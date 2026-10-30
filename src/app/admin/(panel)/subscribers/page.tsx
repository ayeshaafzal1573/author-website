import { AddSubscriberForm, SubscriberActions } from "@/components/admin/audience-actions";
import { AdminHeader, Badge, Card, EmptyRow, FilterBar, Table, Td, Th } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/pagination";
import { subscriberWhere } from "@/lib/admin-queries";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { firstParam, formatDate, pageCount, parsePage } from "@/lib/utils";

export const metadata = { title: "Subscribers" };
const PER_PAGE = 30;

export default async function SubscribersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("members");
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = firstParam(params.status);
  const page = parsePage(params.page);
  const where = subscriberWhere(q, status);

  const [total, subscribers, active] = await Promise.all([
    prisma.subscriber.count({ where }),
    prisma.subscriber.findMany({ where, orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE }),
    prisma.subscriber.count({ where: { status: "SUBSCRIBED" } }),
  ]);
  const exportQs = new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}) }).toString();

  return (
    <>
      <AdminHeader
        title="Newsletter subscribers"
        description={`${active} active subscriber${active === 1 ? "" : "s"}`}
        actions={
          <a href={`/api/admin/subscribers/export${exportQs ? `?${exportQs}` : ""}`} className="btn-secondary">
            Export CSV
          </a>
        }
      />
      <Card className="mb-6">
        <AddSubscriberForm />
      </Card>
      <FilterBar
        action="/admin/subscribers"
        q={q}
        placeholder="Email or name…"
        filters={[{ name: "status", value: status, options: [{ value: "", label: "All" }, { value: "SUBSCRIBED", label: "Subscribed" }, { value: "UNSUBSCRIBED", label: "Unsubscribed" }] }]}
      />
      <Table minWidth={680}>
        <thead>
          <tr>
            <Th>Email</Th>
            <Th>Source</Th>
            <Th>Status</Th>
            <Th>Joined</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {subscribers.length === 0 && <EmptyRow colSpan={5}>No subscribers found.</EmptyRow>}
          {subscribers.map((s) => (
            <tr key={s.id} className="hover:bg-canvas-alt/40">
              <Td>
                {s.email}
                {s.name && <p className="text-xs text-muted">{s.name}</p>}
              </Td>
              <Td className="text-muted">{s.source || "—"}</Td>
              <Td>{s.status === "SUBSCRIBED" ? <Badge tone="green">Subscribed</Badge> : <Badge>Unsubscribed</Badge>}</Td>
              <Td className="whitespace-nowrap text-muted">{formatDate(s.createdAt, { dateStyle: "medium" })}</Td>
              <Td>
                <SubscriberActions id={s.id} status={s.status} email={s.email} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className="mt-6">
        <Pagination page={page} totalPages={pageCount(total, PER_PAGE)} basePath="/admin/subscribers" params={{ q, status }} />
      </div>
      <p className="mt-6 text-xs text-muted">Each subscriber has a personal unsubscribe link at /newsletter/unsubscribe?token=… — include it when you send newsletters from your email provider.</p>
    </>
  );
}
