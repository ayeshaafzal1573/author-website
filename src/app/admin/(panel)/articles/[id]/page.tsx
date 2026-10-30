import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteArticle } from "@/actions/admin/content";
import { ArticleForm } from "@/components/admin/article-form";
import { AdminHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Edit article" };

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("content");
  const { id } = await params;
  const [article, categories] = await Promise.all([
    prisma.article.findUnique({ where: { id }, include: { tags: true } }),
    prisma.articleCategory.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!article) notFound();

  return (
    <>
      <AdminHeader
        title="Edit article"
        description={`Last saved ${formatDateTime(article.updatedAt)}`}
        back={{ href: "/admin/articles", label: "Articles" }}
        actions={
          <>
            <Link href={`/articles/${article.slug}`} target="_blank" className="btn-secondary">
              {article.status === "DRAFT" ? "Preview" : "View"} ↗
            </Link>
            <ConfirmButton action={deleteArticle.bind(null, article.id)} title="Delete article?" description="This cannot be undone." confirmLabel="Delete">
              Delete
            </ConfirmButton>
          </>
        }
      />
      <ArticleForm
        key={article.updatedAt.toISOString()}
        categories={categories}
        values={{
          id: article.id,
          title: article.title,
          slug: article.slug,
          excerpt: article.excerpt ?? "",
          content: article.content,
          coverImageUrl: article.coverImageUrl ?? "",
          coverImageAlt: article.coverImageAlt ?? "",
          status: article.status,
          publishedAt: article.publishedAt?.toISOString() ?? null,
          visibility: article.visibility,
          featured: article.featured,
          categoryId: article.categoryId ?? "",
          tags: article.tags.map((t) => t.name).join(", "),
          seoTitle: article.seoTitle ?? "",
          seoDescription: article.seoDescription ?? "",
        }}
      />
    </>
  );
}
