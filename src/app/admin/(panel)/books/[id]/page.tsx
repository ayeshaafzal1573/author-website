import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteBook } from "@/actions/admin/books";
import { BookForm } from "@/components/admin/book-form";
import { AdminHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Edit book" };

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("store");
  const { id } = await params;
  const [book, settings] = await Promise.all([prisma.book.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } } } }), getSettings()]);
  if (!book) notFound();

  return (
    <>
      <AdminHeader
        title={book.title}
        back={{ href: "/admin/books", label: "Books" }}
        actions={
          <>
            {book.isPublished && (
              <Link href={`/books/${book.slug}`} target="_blank" className="btn-secondary">
                View ↗
              </Link>
            )}
            <ConfirmButton action={deleteBook.bind(null, book.id)} title="Delete book?" description="Past orders keep their records." confirmLabel="Delete">
              Delete
            </ConfirmButton>
          </>
        }
      />
      <BookForm
        key={book.updatedAt.toISOString()}
        currency={settings.currency}
        values={{
          id: book.id,
          title: book.title,
          slug: book.slug,
          subtitle: book.subtitle ?? "",
          shortDescription: book.shortDescription ?? "",
          description: book.description ?? "",
          insideText: book.insideText ?? "",
          coverImageUrl: book.coverImageUrl ?? "",
          price: book.price.toString(),
          compareAtPrice: book.compareAtPrice?.toString() ?? "",
          stock: book.stock,
          purchasable: book.purchasable,
          isPublished: book.isPublished,
          featured: book.featured,
          format: book.format ?? "",
          pages: book.pages?.toString() ?? "",
          isbn: book.isbn ?? "",
          publisher: book.publisher ?? "",
          publishedDate: book.publishedDate ? book.publishedDate.toISOString().slice(0, 10) : "",
          sortOrder: book.sortOrder,
          seoTitle: book.seoTitle ?? "",
          seoDescription: book.seoDescription ?? "",
          gallery: book.images.map((i) => ({ url: i.url, alt: i.alt ?? "" })),
        }}
      />
    </>
  );
}
