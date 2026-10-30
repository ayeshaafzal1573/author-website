import { ArticleForm } from "@/components/admin/article-form";
import { AdminHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";

export const metadata = { title: "New article" };

export default async function NewArticlePage() {
  await requireAdminPage("content");
  const categories = await prisma.articleCategory.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <AdminHeader title="New article" back={{ href: "/admin/articles", label: "Articles" }} />
      <ArticleForm
        categories={categories}
        values={{ title: "", slug: "", excerpt: "", content: "", coverImageUrl: "", coverImageAlt: "", status: "DRAFT", publishedAt: null, visibility: "FREE", featured: false, categoryId: "", tags: "", seoTitle: "", seoDescription: "" }}
      />
    </>
  );
}
