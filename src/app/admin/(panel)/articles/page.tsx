import Link from "next/link";
import { deleteArticle } from "@/actions/admin/content";
import { AdminHeader, Badge, EmptyRow, FilterBar, Table, Td, Th } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Pagination } from "@/components/ui/pagination";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { firstParam, formatDate, pageCount, parsePage } from "@/lib/utils";

export const metadata = { title: "Articles" };
const PER_PAGE = 20;

export default async function AdminArticlesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("content");
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = firstParam(params.status);
  const categoryId = firstParam(params.category);
  const page = parsePage(params.page);

  const where: Prisma.ArticleWhereInput = {};
  if (q) where.title = { contains: q, mode: "insensitive" };
  if (status === "DRAFT" || status === "PUBLISHED" || status === "SCHEDULED") where.status = status;
  if (status === "FEATURED") where.featured = true;
  if (status === "MEMBERS") where.visibility = "MEMBERS";
  if (categoryId) where.categoryId = categoryId;

  const [total, articles, categories] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({ where, orderBy: [{ updatedAt: "desc" }], take: PER_PAGE, skip: (page - 1) * PER_PAGE, include: { category: true } }),
    prisma.articleCategory.findMany({ orderBy: { name: "asc" } }),
  ]);
  const now = new Date();

  return (
    <>
      <AdminHeader
        title="Articles"
        description={`${total} article${total === 1 ? "" : "s"}`}
        actions={
          <Link href="/admin/articles/new" className="btn-primary">
            New article
          </Link>
        }
      />
      <FilterBar
        action="/admin/articles"
        q={q}
        placeholder="Search titles…"
        filters={[
          {
            name: "status",
            value: status,
            options: [
              { value: "", label: "All statuses" },
              { value: "PUBLISHED", label: "Published" },
              { value: "SCHEDULED", label: "Scheduled" },
              { value: "DRAFT", label: "Drafts" },
              { value: "FEATURED", label: "Featured" },
              { value: "MEMBERS", label: "Members only" },
            ],
          },
          { name: "category", value: categoryId, options: [{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c.id, label: c.name }))] },
        ]}
      />
      <Table minWidth={760}>
        <thead>
          <tr>
            <Th>Title</Th>
            <Th>Status</Th>
            <Th>Category</Th>
            <Th>Date</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {articles.length === 0 && <EmptyRow colSpan={5}>{q || status || categoryId ? "No articles match these filters." : "No articles yet — write your first one."}</EmptyRow>}
          {articles.map((a) => {
            const scheduled = a.status !== "DRAFT" && a.publishedAt && a.publishedAt > now;
            return (
              <tr key={a.id} className="hover:bg-canvas-alt/40">
                <Td>
                  <Link href={`/admin/articles/${a.id}`} className="font-medium hover:text-accent">
                    {a.title}
                  </Link>
                  <div className="mt-1 flex gap-1.5">
                    {a.featured && <Badge tone="ink">Featured</Badge>}
                    {a.visibility === "MEMBERS" && <Badge tone="amber">Members</Badge>}
                  </div>
                </Td>
                <Td>{a.status === "DRAFT" ? <Badge>Draft</Badge> : scheduled ? <Badge tone="blue">Scheduled</Badge> : <Badge tone="green">Published</Badge>}</Td>
                <Td className="text-muted">{a.category?.name ?? "—"}</Td>
                <Td className="whitespace-nowrap text-muted">{formatDate(a.publishedAt ?? a.updatedAt, { dateStyle: "medium" })}</Td>
                <Td className="whitespace-nowrap text-right">
                  <div className="flex justify-end gap-4">
                    <Link href={`/articles/${a.slug}`} target="_blank" className="text-sm text-muted hover:text-ink">
                      {a.status === "DRAFT" || scheduled ? "Preview" : "View"}
                    </Link>
                    <Link href={`/admin/articles/${a.id}`} className="text-sm hover:text-accent">
                      Edit
                    </Link>
                    <ConfirmButton action={deleteArticle.bind(null, a.id)} title="Delete article?" description={`“${a.title}” will be permanently deleted.`} confirmLabel="Delete">
                      Delete
                    </ConfirmButton>
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      <div className="mt-6">
        <Pagination page={page} totalPages={pageCount(total, PER_PAGE)} basePath="/admin/articles" params={{ q, status, category: categoryId }} />
      </div>
    </>
  );
}
