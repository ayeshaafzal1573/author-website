import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BookCard, Price } from "@/components/site/book-card";
import { BookGallery } from "@/components/site/book-gallery";
import { AddToCartButton } from "@/components/site/cart";
import { FlipBook } from "@/components/ui/flip-book";
import { ShareButtons } from "@/components/site/share-buttons";
import { Portrait } from "@/components/ui/media";
import { bookAvailability, getBookBySlug, listBooks } from "@/lib/content";
import { sanitizeRichText } from "@/lib/sanitize";
import { getSettings } from "@/lib/settings";
import { breadcrumbJsonLd, ogImage } from "@/lib/seo";
import { JsonLd } from "@/components/site/json-ld";
import { absoluteUrl, cn, formatDate, siteUrl, toNumber } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

const getBook = cache((slug: string) => getBookBySlug(slug));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = await getBook((await params).slug);
  if (!book) return { title: "Not found" };
  const title = book.seoTitle || book.title;
  const description = book.seoDescription || book.shortDescription || undefined;
  return {
    title,
    description,
    alternates: { canonical: `/books/${book.slug}` },
    openGraph: { title, description, url: `/books/${book.slug}`, images: [book.coverImageUrl || ogImage(book.title, book.shortDescription)] },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function BookPage({ params }: Props) {
  const book = await getBook((await params).slug);
  if (!book) notFound();
  const [settings, related] = await Promise.all([getSettings(), listBooks({ take: 4, where: { id: { not: book.id } } })]);
  const availability = bookAvailability(book);
  const cartBook = { id: book.id, slug: book.slug, title: book.title, price: toNumber(book.price), coverImageUrl: book.coverImageUrl, author: book.author?.name ?? null, stock: book.stock };

  const details = [
    { label: "Format", value: book.format },
    { label: "Pages", value: book.pages },
    { label: "Publisher", value: book.publisher },
    { label: "Published", value: book.publishedDate ? formatDate(book.publishedDate, { year: "numeric", month: "long" }) : null },
    { label: "ISBN", value: book.isbn },
  ].filter((d) => d.value);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: book.title,
    url: siteUrl(`/books/${book.slug}`),
    description: book.shortDescription || undefined,
    image: absoluteUrl(book.coverImageUrl),
    datePublished: book.publishedDate?.toISOString().slice(0, 10),
    author: book.author ? { "@type": "Person", name: book.author.name } : undefined,
    isbn: book.isbn || undefined,
    numberOfPages: book.pages || undefined,
    publisher: book.publisher || undefined,
    offers: {
      "@type": "Offer",
      price: toNumber(book.price).toFixed(2),
      priceCurrency: settings.currency,
      availability: availability.canBuy ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: siteUrl(`/books/${book.slug}`),
    },
  };

  return (
    <>
      <JsonLd
        data={[
          jsonLd,
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Books", path: "/books" },
            { name: book.title, path: `/books/${book.slug}` },
          ]),
        ]}
      />
      <div className="container-site pt-10">
        <nav aria-label="Breadcrumb" className="text-[0.72rem] uppercase tracking-[0.16em] text-muted">
          <Link href="/books" className="hover:text-ink">
            Books
          </Link>
          <span className="mx-2">/</span>
          <span className="text-ink">{book.title}</span>
        </nav>
      </div>

      <section className="container-site grid gap-14 pb-20 pt-10 lg:grid-cols-12 lg:gap-20">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <div className="rounded-site bg-canvas-alt px-[4%] py-[10%]">
              <FlipBook
                title={book.title}
                subtitle={book.subtitle}
                author={book.author?.name}
                publisher={book.publisher}
                cover={book.coverImageUrl}
                text={book.insideText || book.shortDescription}
                priority
                endPage={
                  <div className="flipbook__end">
                    <p className="eyebrow">End of preview</p>
                    <p className="font-serif text-[max(14px,7cqi)] leading-tight">Enjoying it?</p>
                    {availability.canBuy && <AddToCartButton book={cartBook} className="btn-primary px-4 py-2.5 text-[0.65rem]" />}
                  </div>
                }
              />
            </div>
            <p className="mt-4 text-center text-[0.68rem] uppercase tracking-[0.18em] text-muted">Click the cover to look inside</p>
            <BookGallery images={book.images} title={book.title} />
          </div>
        </div>
        <div className="lg:col-span-7">
          {book.author && <p className="eyebrow mb-5">{book.author.name}</p>}
          <h1 className="display-xl">{book.title}</h1>
          {book.subtitle && <p className="mt-4 font-serif text-2xl italic text-muted">{book.subtitle}</p>}

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-y border-line py-6">
            <Price price={book.price} compareAt={book.compareAtPrice} currency={settings.currency} className="font-serif text-3xl" />
            <span className={cn("text-[0.72rem] uppercase tracking-[0.16em]", availability.tone === "none" ? "text-danger" : availability.tone === "low" ? "text-accent" : "text-success")}>{availability.label}</span>
          </div>

          {book.shortDescription && <p className="mt-8 font-serif text-xl leading-relaxed text-ink/90">{book.shortDescription}</p>}

          <div className="mt-10 flex flex-wrap gap-4">
            {availability.canBuy ? (
              <>
                <AddToCartButton book={cartBook} className="btn-primary min-w-44" />
                <AddToCartButton book={cartBook} buyNow className="btn-secondary min-w-36" />
              </>
            ) : (
              <span className="btn-primary pointer-events-none min-w-48 opacity-40" aria-disabled>
                Unavailable
              </span>
            )}
            <Link href="/contact" className="self-center text-[0.72rem] uppercase tracking-[0.16em] text-muted hover:text-ink">
              Ask a question
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted">Cash on delivery · Shipping {settings.shippingFee > 0 ? `from ${new Intl.NumberFormat("en-US", { style: "currency", currency: settings.currency }).format(settings.shippingFee)}` : "included"}</p>

          {book.description && <div className="prose prose-editorial no-dropcap mt-14" dangerouslySetInnerHTML={{ __html: sanitizeRichText(book.description) }} />}

          {details.length > 0 && (
            <dl className="mt-14 grid grid-cols-2 gap-x-8 border-t border-line sm:grid-cols-3">
              {details.map((d) => (
                <div key={d.label} className="border-b border-line py-5">
                  <dt className="text-[0.68rem] uppercase tracking-[0.18em] text-muted">{d.label}</dt>
                  <dd className="mt-1.5 text-ink">{d.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {book.author && (
            <div className="mt-14 flex gap-6 rounded-site bg-canvas-alt p-6 sm:p-8">
              <Portrait src={book.author.portraitUrl} name={book.author.name} sizes="96px" className="aspect-square w-20 shrink-0 sm:w-24" />
              <div>
                <p className="eyebrow mb-2">About the author</p>
                <p className="font-serif text-xl">{book.author.name}</p>
                {book.author.shortBio && <p className="mt-2 line-clamp-3 text-sm text-muted">{book.author.shortBio}</p>}
                <Link href="/about" className="mt-3 inline-block text-xs uppercase tracking-[0.16em] hover:text-accent">
                  Read more →
                </Link>
              </div>
            </div>
          )}

          <div className="mt-10">
            <ShareButtons url={siteUrl(`/books/${book.slug}`)} title={book.title} />
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-line">
          <div className="container-site py-20">
            <h2 className="display-md mb-12">You may also like</h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:gap-x-10 lg:grid-cols-4">
              {related.map((b) => (
                <BookCard key={b.id} book={b} currency={settings.currency} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
