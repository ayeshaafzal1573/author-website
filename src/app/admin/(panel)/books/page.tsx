import Link from "next/link";
import { deleteBook } from "@/actions/admin/books";
import { StockInput } from "@/components/admin/stock-input";
import { AdminHeader, Badge, EmptyRow, FilterBar, Table, Td, Th } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { BookCover } from "@/components/ui/media";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { firstParam, formatMoney } from "@/lib/utils";

export const metadata = { title: "Books" };

export default async function AdminBooksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("store");
  const params = await searchParams;
  const q = firstParam(params.q);
  const filter = firstParam(params.filter);
  const where: Prisma.BookWhereInput = {};
  if (q) where.title = { contains: q, mode: "insensitive" };
  if (filter === "low") where.stock = { lte: 5 };
  if (filter === "hidden") where.isPublished = false;
  if (filter === "featured") where.featured = true;

  const [books, settings] = await Promise.all([
    prisma.book.findMany({ where, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], include: { _count: { select: { orderItems: true } } } }),
    getSettings(),
  ]);

  return (
    <>
      <AdminHeader
        title="Books"
        description="Manage titles, prices and stock."
        actions={
          <Link href="/admin/books/new" className="btn-primary">
            Add book
          </Link>
        }
      />
      <FilterBar
        action="/admin/books"
        q={q}
        placeholder="Search titles…"
        filters={[
          {
            name: "filter",
            value: filter,
            options: [
              { value: "", label: "All books" },
              { value: "low", label: "Low stock (≤ 5)" },
              { value: "featured", label: "Featured" },
              { value: "hidden", label: "Unpublished" },
            ],
          },
        ]}
      />
      <Table minWidth={820}>
        <thead>
          <tr>
            <Th>Book</Th>
            <Th>Price</Th>
            <Th>Stock</Th>
            <Th>Status</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {books.length === 0 && <EmptyRow colSpan={5}>{q || filter ? "No books match." : "No books yet — add your first title."}</EmptyRow>}
          {books.map((b) => (
            <tr key={b.id} className="hover:bg-canvas-alt/40">
              <Td>
                <div className="flex items-center gap-4">
                  <BookCover src={b.coverImageUrl} title={b.title} sizes="40px" className="w-10 shrink-0 shadow-none" />
                  <div>
                    <Link href={`/admin/books/${b.id}`} className="font-medium hover:text-accent">
                      {b.title}
                    </Link>
                    <p className="text-xs text-muted">{b._count.orderItems} order line{b._count.orderItems === 1 ? "" : "s"}</p>
                  </div>
                </div>
              </Td>
              <Td className="whitespace-nowrap">{formatMoney(b.price, settings.currency)}</Td>
              <Td>
                <div className="flex items-center gap-2">
                  <StockInput bookId={b.id} stock={b.stock} />
                  {b.stock <= 5 && <Badge tone={b.stock === 0 ? "red" : "amber"}>{b.stock === 0 ? "Out" : "Low"}</Badge>}
                </div>
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1.5">
                  {b.isPublished ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}
                  {!b.purchasable && <Badge tone="red">Not for sale</Badge>}
                  {b.featured && <Badge tone="ink">Featured</Badge>}
                </div>
              </Td>
              <Td className="whitespace-nowrap text-right">
                <div className="flex justify-end gap-4">
                  <Link href={`/admin/books/${b.id}`} className="text-sm hover:text-accent">
                    Edit
                  </Link>
                  <ConfirmButton action={deleteBook.bind(null, b.id)} title="Delete book?" description={`“${b.title}” will be removed. Past orders keep their records.`} confirmLabel="Delete">
                    Delete
                  </ConfirmButton>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
