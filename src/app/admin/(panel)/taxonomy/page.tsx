import { CategoryManager, TagManager } from "@/components/admin/taxonomy-forms";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";

export const metadata = { title: "Categories & tags" };

export default async function TaxonomyPage() {
  await requireAdminPage("content");
  const [categories, tags] = await Promise.all([
    prisma.articleCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { articles: true } } } }),
    prisma.articleTag.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { articles: true } } } }),
  ]);
  return (
    <>
      <AdminHeader title="Categories & tags" description="Organise the journal. Categories appear as filters on the articles page." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Categories">
          <CategoryManager categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, description: c.description, sortOrder: c.sortOrder, count: c._count.articles }))} />
        </Card>
        <Card title="Tags">
          <TagManager tags={tags.map((t) => ({ id: t.id, name: t.name, slug: t.slug, count: t._count.articles }))} />
        </Card>
      </div>
    </>
  );
}
