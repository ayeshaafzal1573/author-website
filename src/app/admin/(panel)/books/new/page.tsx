import { BookForm } from "@/components/admin/book-form";
import { AdminHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Add book" };

export default async function NewBookPage() {
  await requireAdminPage("store");
  const settings = await getSettings();
  return (
    <>
      <AdminHeader title="Add book" back={{ href: "/admin/books", label: "Books" }} />
      <BookForm
        currency={settings.currency}
        values={{ title: "", slug: "", subtitle: "", shortDescription: "", description: "", insideText: "", coverImageUrl: "", price: "", compareAtPrice: "", stock: 0, purchasable: true, isPublished: true, featured: false, format: "", pages: "", isbn: "", publisher: "", publishedDate: "", sortOrder: 0, seoTitle: "", seoDescription: "", gallery: [] }}
      />
    </>
  );
}
