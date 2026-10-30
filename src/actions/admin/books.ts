"use server";

import { invalidate, TAGS } from "@/lib/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkbox, fail, guard, intField, money, ok, optionalInt, optionalMoney, optionalText, parseForm, requiredText, slugField, urlOrPath, type ActionResult } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/admin";
import { sanitizeRichText } from "@/lib/sanitize";
import { getPrimaryAuthor } from "@/lib/settings";
import { slugify } from "@/lib/utils";

const galleryItem = z.object({ url: z.string().min(1).max(500), alt: z.string().max(200).optional().default("") });

const bookSchema = z.object({
  title: requiredText(200, "Title"),
  slug: slugField,
  subtitle: optionalText(200),
  shortDescription: optionalText(600),
  description: z.string().max(200_000).optional(),
  insideText: z.string().max(12_000).optional(),
  coverImageUrl: urlOrPath,
  price: money,
  compareAtPrice: optionalMoney,
  stock: intField(0, 1_000_000),
  purchasable: checkbox,
  isPublished: checkbox,
  featured: checkbox,
  format: optionalText(60),
  pages: optionalInt,
  isbn: optionalText(40),
  publisher: optionalText(120),
  publishedDate: z.string().optional(),
  sortOrder: intField(0, 9999).optional(),
  seoTitle: optionalText(120),
  seoDescription: optionalText(320),
  gallery: z.string().optional(),
});

export async function saveBook(id: string | null, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("store");
    const { data, error } = parseForm(bookSchema, formData);
    if (error) return error;
    if (data.compareAtPrice !== undefined && data.compareAtPrice > 0 && data.compareAtPrice <= data.price) {
      return fail("The 'compare at' price should be higher than the price.", { compareAtPrice: ["Must be higher than the price"] });
    }

    let slug = data.slug || slugify(data.title);
    if (!data.slug) {
      const root = slug;
      for (let i = 2; await prisma.book.findFirst({ where: { slug, NOT: id ? { id } : undefined } }); i++) slug = `${root}-${i}`;
    } else if (await prisma.book.findFirst({ where: { slug, NOT: id ? { id } : undefined } })) {
      return fail("Another book already uses this URL slug.", { slug: ["Slug already in use"] });
    }

    let gallery: Array<{ url: string; alt: string }> = [];
    try {
      gallery = z.array(galleryItem).max(12).parse(JSON.parse(data.gallery || "[]")).filter((g) => g.url);
    } catch {
      return fail("Gallery images are invalid.");
    }

    const publishedDate = data.publishedDate ? new Date(data.publishedDate) : null;
    const payload = {
      title: data.title,
      slug,
      subtitle: data.subtitle,
      shortDescription: data.shortDescription,
      description: data.description ? sanitizeRichText(data.description) : null,
      insideText: data.insideText?.trim() || null,
      coverImageUrl: data.coverImageUrl || null,
      price: data.price,
      compareAtPrice: data.compareAtPrice || null,
      stock: data.stock,
      purchasable: data.purchasable,
      isPublished: data.isPublished,
      featured: data.featured,
      format: data.format,
      pages: data.pages ?? null,
      isbn: data.isbn,
      publisher: data.publisher,
      publishedDate: publishedDate && !Number.isNaN(publishedDate.getTime()) ? publishedDate : null,
      sortOrder: data.sortOrder ?? 0,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
    };
    const images = gallery.map((g, i) => ({ url: g.url, alt: g.alt || null, sortOrder: i }));

    if (id) {
      await prisma.$transaction([prisma.bookImage.deleteMany({ where: { bookId: id } }), prisma.book.update({ where: { id }, data: { ...payload, images: { create: images } } })]);
      invalidate(TAGS.books);
      return ok("Book saved.");
    }
    const author = await getPrimaryAuthor();
    const created = await prisma.book.create({ data: { ...payload, authorId: author?.id, images: { create: images } } });
    invalidate(TAGS.books);
    return ok("Book added.", { redirectTo: `/admin/books/${created.id}` });
  });
}

export async function deleteBook(id: string): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("store");
    // Order history keeps a snapshot of title and price, so deleting a book never breaks past orders.
    await prisma.book.delete({ where: { id } });
    invalidate(TAGS.books);
    return ok("Book deleted.", { redirectTo: "/admin/books" });
  });
}

export async function adjustStock(id: string, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("store");
    const parsed = intField(0, 1_000_000).safeParse(formData.get("stock"));
    if (!parsed.success) return fail("Enter a valid stock quantity.");
    await prisma.book.update({ where: { id }, data: { stock: parsed.data } });
    invalidate(TAGS.books);
    return ok("Stock updated.");
  });
}
