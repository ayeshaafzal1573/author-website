import type { Metadata } from "next";
import { BookCard } from "@/components/site/book-card";
import { Carousel, CarouselSlide } from "@/components/site/carousel";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { listBooks } from "@/lib/content";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { alternates: { canonical: "/books" }, title: "Books", description: "Books available to order." };

export default async function BooksPage() {
  const [settings, books] = await Promise.all([getSettings(), listBooks()]);
  const featured = books.filter((b) => b.featured);

  return (
    <>
      <PageHeader eyebrow="Bookshop" title="The books" description="Signed and shipped with care. Pay with cash on delivery." />
      <div className="container-site pb-24">
        {books.length === 0 ? (
          <EmptyState title="The shelf is being arranged" description="Books will be available here soon." />
        ) : (
          <>
            {featured.length > 1 && (
              <section className="mb-24">
                <p className="eyebrow mb-8">Featured</p>
                <Carousel label="Featured books">
                  {featured.map((book) => (
                    <CarouselSlide key={book.id}>
                      <BookCard book={book} currency={settings.currency} />
                    </CarouselSlide>
                  ))}
                </Carousel>
              </section>
            )}
            <section>
              {featured.length > 1 && <p className="eyebrow mb-8 border-t border-line pt-14">All titles</p>}
              <div className="grid grid-cols-2 gap-x-6 gap-y-14 sm:gap-x-10 lg:grid-cols-4">
                {books.map((book) => (
                  <BookCard key={book.id} book={book} currency={settings.currency} />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </>
  );
}
