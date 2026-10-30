import Image from "next/image";
import Link from "next/link";
import { ArticleCard } from "@/components/site/article-card";
import { BookCard, Price } from "@/components/site/book-card";
import { Carousel, CarouselSlide } from "@/components/site/carousel";
import { NewsletterForm } from "@/components/site/newsletter-form";
import { SectionHeading } from "@/components/site/section-heading";
import { SocialLinks } from "@/components/site/social-links";
import { ArrowRight } from "@/components/ui/icons";
import { Reveal } from "@/components/motion/reveal";
import { ScrollScene } from "@/components/motion/scroll-scene";
import { ScrollText } from "@/components/motion/scroll-text";
import { AddToCartButton } from "@/components/site/cart";
import { FlipBook } from "@/components/ui/flip-book";
import { Portrait } from "@/components/ui/media";
import type { ArticleCardData, BookCardData } from "@/lib/content";
import type { HomeSection } from "@/lib/settings-schema";
import type { PrimaryAuthor, SiteSettings } from "@/lib/settings";
import { formatMoney, safeHref, stripHtml, toNumber, truncate } from "@/lib/utils";

function PortraitHero({ settings, author }: { settings: SiteSettings; author: PrimaryAuthor | null }) {
  const { hero } = settings;
  const portrait = hero.portraitUrl || author?.portraitUrl;
  const name = author?.name || settings.siteName;
  return (
    <section className="container-site grid items-center gap-12 pb-20 pt-12 md:pt-20 lg:grid-cols-12 lg:gap-16 lg:pb-28">
      <div className="animate-fade-up lg:col-span-6 lg:pr-6">
        {hero.eyebrow && <p className="eyebrow mb-7">{hero.eyebrow}</p>}
        <h1 className="display-xl text-balance">{hero.heading}</h1>
        {hero.description && <p className="mt-8 max-w-lg text-[1.08rem] leading-relaxed text-muted">{hero.description}</p>}
        <div className="mt-11 flex flex-wrap items-center gap-4">
          {hero.primaryButton.label && (
            <Link href={safeHref(hero.primaryButton.href)} className="btn-primary">
              {hero.primaryButton.label}
            </Link>
          )}
          {hero.secondaryButton.label && (
            <Link href={safeHref(hero.secondaryButton.href)} className="btn-secondary">
              {hero.secondaryButton.label}
            </Link>
          )}
        </div>
      </div>
      <ScrollScene mode="pass" className="relative lg:col-span-6">
        <div className="parallax-slow relative ml-auto w-[86%] animate-fade-up sm:w-[72%] lg:w-[80%]" style={{ animationDelay: "150ms" }}>
          <Portrait src={portrait} name={name} priority sizes="(min-width: 1024px) 40vw, 80vw" className="aspect-[4/5]" />
          <span aria-hidden className="absolute -left-5 -top-5 hidden h-24 w-24 border-l border-t border-accent sm:block" />
        </div>
        {hero.secondaryImageUrl && (
          <div className="parallax-fast absolute -bottom-10 left-0 w-[38%] overflow-hidden rounded-site border-[10px] border-canvas sm:w-[32%]">
            <div className="relative aspect-square">
              <Image src={hero.secondaryImageUrl} alt="" fill sizes="(min-width: 1024px) 15vw, 35vw" className="object-cover" />
            </div>
          </div>
        )}
        <p className="mt-5 text-right text-[0.7rem] uppercase tracking-[0.24em] text-muted">{name}</p>
      </ScrollScene>
    </section>
  );
}

type FeaturedBook = (BookCardData & { description: string | null; insideText: string | null }) | null;

export function HeroSection({ settings, author, book }: { settings: SiteSettings; author: PrimaryAuthor | null; book: FeaturedBook }) {
  if (settings.hero.visual === "portrait" || !book) return <PortraitHero settings={settings} author={author} />;
  return <HeroJourney settings={settings} book={book} />;
}

/** Scroll-driven hero: the featured book floats on the right, glides down-left, then opens and turns its pages. */
function HeroJourney({ settings, book }: { settings: SiteSettings; book: NonNullable<FeaturedBook> }) {
  const { hero } = settings;
  const blurb = book.shortDescription || truncate(stripHtml(book.description || ""), 260);
  const canBuy = book.purchasable && book.stock > 0;
  return (
    <ScrollScene className="hero-journey relative h-[300vh]">
      <div className="hero-journey__stage sticky top-20 h-[calc(100svh-5rem)] overflow-hidden">
        <div className="container-site relative h-full">
          <div className="hero-journey__text absolute inset-x-5 top-[8%] z-10 sm:inset-x-8 lg:inset-x-auto lg:left-12 lg:top-1/2 lg:w-[44%]">
            {hero.eyebrow && <p className="eyebrow mb-6 animate-fade-up">{hero.eyebrow}</p>}
            <h1 className="display-xl animate-fade-up text-balance">{hero.heading}</h1>
            {hero.description && (
              <p className="mt-7 hidden max-w-lg animate-fade-up text-[1.06rem] leading-relaxed text-muted sm:block" style={{ animationDelay: "120ms" }}>
                {hero.description}
              </p>
            )}
            <div className="mt-9 flex animate-fade-up flex-wrap items-center gap-4" style={{ animationDelay: "220ms" }}>
              {hero.primaryButton.label && (
                <Link href={safeHref(hero.primaryButton.href)} className="btn-primary">
                  {hero.primaryButton.label}
                </Link>
              )}
              {hero.secondaryButton.label && (
                <Link href={safeHref(hero.secondaryButton.href)} className="btn-secondary hidden sm:inline-flex">
                  {hero.secondaryButton.label}
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="hero-journey__book absolute left-1/2 top-1/2 w-[min(92vw,58vh)] lg:w-[min(50vw,78vh,760px)]">
          <div className="hero-journey__float">
            <div className="hero-journey__tilt">
              <FlipBook mode="scroll" title={book.title} subtitle={book.subtitle} author={book.author?.name} cover={book.coverImageUrl} text={book.insideText || book.shortDescription} priority />
            </div>
          </div>
          <div aria-hidden className="mx-auto mt-2 h-6 w-1/2 rounded-[50%] bg-ink/15 blur-xl" />
        </div>

        <div className="hero-journey__panel absolute inset-x-5 bottom-[6%] z-10 text-center lg:inset-x-auto lg:bottom-auto lg:right-12 lg:top-1/2 lg:w-[26%] lg:text-left">
          <p className="eyebrow mb-4">The new novel</p>
          <h2 className="display-md">{book.title}</h2>
          {blurb && <p className="mt-4 hidden text-[0.98rem] leading-relaxed text-muted lg:block">{blurb}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            {canBuy && <AddToCartButton book={{ id: book.id, slug: book.slug, title: book.title, price: Number(book.price), coverImageUrl: book.coverImageUrl, author: book.author?.name ?? null, stock: book.stock }} className="btn-primary" />}
            <Link href={`/books/${book.slug}`} className="btn-secondary">
              Read a preview
            </Link>
          </div>
        </div>

        <p className="hero-journey__hint absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-[0.66rem] uppercase tracking-[0.3em] text-muted lg:block">Scroll to open ↓</p>
      </div>
    </ScrollScene>
  );
}

export function FeaturedArticlesSection({ section, articles }: { section: HomeSection; articles: ArticleCardData[] }) {
  if (!articles.length) return null;
  const [lead, ...rest] = articles;
  return (
    <section className="container-site py-20 md:py-28">
      <Reveal>
        <SectionHeading eyebrow={section.eyebrow} title={section.title} subtitle={section.subtitle} link={{ label: "All essays", href: "/articles" }} />
      </Reveal>
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-7">
          <ArticleCard article={lead} variant="large" />
        </Reveal>
        <div className="lg:col-span-5">
          {rest.slice(0, 3).map((article, i) => (
            <Reveal key={article.id} delay={120 + i * 110}>
              <ArticleCard article={article} variant="row" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LatestArticlesSection({ section, articles }: { section: HomeSection; articles: ArticleCardData[] }) {
  if (!articles.length) return null;
  return (
    <section className="border-t border-line">
      <div className="container-site py-20 md:py-28">
        <Reveal>
          <SectionHeading eyebrow={section.eyebrow} title={section.title} subtitle={section.subtitle} link={{ label: "View the journal", href: "/articles" }} />
        </Reveal>
        <div className="grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, i) => (
            <Reveal key={article.id} delay={(i % 3) * 120}>
              <ArticleCard article={article} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FeaturedBookSection({ section, book, currency }: { section: HomeSection; book: FeaturedBook; currency: string }) {
  if (!book) return null;
  const blurb = book.shortDescription || truncate(stripHtml(book.description || ""), 320);
  const canBuy = book.purchasable && book.stock > 0;
  return (
    <section className="bg-canvas-alt" aria-label={`Featured book: ${book.title}`}>
      <div className="container-site grid items-center gap-14 py-20 md:py-28 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-7">
          <FlipBook
            title={book.title}
            subtitle={book.subtitle}
            author={book.author?.name}
            cover={book.coverImageUrl}
            text={book.insideText || book.shortDescription}
            endPage={
              <div className="flipbook__end">
                <p className="eyebrow">End of preview</p>
                <p className="font-serif text-[max(14px,7cqi)] leading-tight">Keep reading {book.title}</p>
                <Link href={`/books/${book.slug}`} className="btn-primary px-4 py-2.5 text-[0.65rem]">
                  Get the book
                </Link>
              </div>
            }
          />
        </Reveal>
        <Reveal className="lg:col-span-5" delay={150}>
          {section.eyebrow && <p className="eyebrow mb-6">{section.eyebrow}</p>}
          <h2 className="display-lg">{section.title || "Read the first pages"}</h2>
          <p className="mt-3 font-serif text-2xl italic text-muted">{book.title}</p>
          {(section.subtitle || blurb) && <p className="mt-7 max-w-xl text-[1.05rem] leading-relaxed text-muted">{section.subtitle || blurb}</p>}
          <p className="mt-5 text-xs uppercase tracking-[0.18em] text-accent">Click the cover to open · click a page to turn it</p>
          <div className="mt-10 flex flex-wrap items-center gap-5">
            {canBuy && <AddToCartButton book={{ id: book.id, slug: book.slug, title: book.title, price: Number(book.price), coverImageUrl: book.coverImageUrl, author: book.author?.name ?? null, stock: book.stock }} className="btn-primary" />}
            <Link href={`/books/${book.slug}`} className="btn-secondary">
              Details
            </Link>
            <Price price={book.price} compareAt={book.compareAtPrice} currency={currency} className="font-serif text-2xl" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function BookCarouselSection({ section, books, currency }: { section: HomeSection; books: BookCardData[]; currency: string }) {
  if (!books.length) return null;
  return (
    <section className="container-site py-20 md:py-28">
      <Reveal>
        <SectionHeading eyebrow={section.eyebrow} title={section.title} subtitle={section.subtitle} link={{ label: "Visit the bookshop", href: "/books" }} />
      </Reveal>
      <Carousel label={section.title || "Books"}>
        {books.map((book) => (
          <CarouselSlide key={book.id}>
            <BookCard book={book} currency={currency} />
          </CarouselSlide>
        ))}
      </Carousel>
    </section>
  );
}

export function AuthorIntroSection({ section, author }: { section: HomeSection; author: PrimaryAuthor | null }) {
  if (!author) return null;
  return (
    <section className="border-t border-line">
      <div className="container-site grid items-center gap-14 py-20 md:py-28 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <Portrait src={author.portraitUrl} name={author.name} sizes="(min-width: 1024px) 34vw, 90vw" className="aspect-[4/5] max-w-md" />
        </Reveal>
        <div className="lg:col-span-6 lg:col-start-7">
          <Reveal delay={120}>
            {section.eyebrow && <p className="eyebrow mb-6">{section.eyebrow}</p>}
            <h2 className="display-lg">{section.title || author.name}</h2>
            {author.tagline && <p className="mt-4 font-serif text-xl italic text-muted">{author.tagline}</p>}
          </Reveal>
          {(section.subtitle || author.shortBio) && <ScrollText text={section.subtitle || author.shortBio || ""} className="mt-8 font-serif text-[1.45rem] leading-[1.55] text-ink md:text-[1.7rem]" />}
          <Link href="/about" className="group mt-10 inline-flex items-center gap-2 text-[0.75rem] uppercase tracking-[0.18em] hover:text-accent">
            Read the full story
            <span className="transition-transform group-hover:translate-x-1">
              <ArrowRight />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function NewsletterSection({ section }: { section: HomeSection }) {
  return (
    <section className="bg-ink text-canvas">
      <div className="container-site grid gap-10 py-20 md:py-24 lg:grid-cols-12 lg:items-end">
        <Reveal className="lg:col-span-6">
          {section.eyebrow && <p className="eyebrow mb-5">{section.eyebrow}</p>}
          <h2 className="display-lg">{section.title}</h2>
          {section.subtitle && <p className="mt-5 max-w-md text-canvas/70">{section.subtitle}</p>}
        </Reveal>
        <Reveal className="lg:col-span-5 lg:col-start-8" delay={150}>
          <NewsletterForm source="homepage" dark />
        </Reveal>
      </div>
    </section>
  );
}

export function MembershipSection({ section, plans, currency }: { section: HomeSection; plans: Array<{ id: string; name: string; price: unknown; interval: "MONTH" | "YEAR" }>; currency: string }) {
  if (!plans.length) return null;
  const lowest = plans.reduce((min, p) => (toNumber(p.price as number) < toNumber(min.price as number) ? p : min), plans[0]);
  return (
    <section className="container-site py-20 md:py-28">
      <Reveal className="rounded-site border border-line px-6 py-16 text-center sm:px-12 md:py-20">
        {section.eyebrow && <p className="eyebrow mb-5">{section.eyebrow}</p>}
        <h2 className="display-lg mx-auto max-w-2xl">{section.title}</h2>
        {section.subtitle && <p className="mx-auto mt-6 max-w-xl text-muted">{section.subtitle}</p>}
        <p className="mt-8 font-serif text-xl italic text-muted">
          From {formatMoney(toNumber(lowest.price as number), currency)} / {lowest.interval === "YEAR" ? "year" : "month"}
        </p>
        <Link href="/membership" className="btn-primary mt-10">
          View membership plans
        </Link>
      </Reveal>
    </section>
  );
}

export function SocialSection({ section }: { section: HomeSection }) {
  return (
    <section className="border-t border-line">
      <div className="container-site flex flex-col items-center gap-7 py-16 text-center">
        {section.eyebrow && <p className="eyebrow">{section.eyebrow}</p>}
        {section.title && <h2 className="display-md">{section.title}</h2>}
        {section.subtitle && <p className="max-w-lg text-muted">{section.subtitle}</p>}
        <SocialLinks withLabels className="justify-center gap-x-10" />
      </div>
    </section>
  );
}
