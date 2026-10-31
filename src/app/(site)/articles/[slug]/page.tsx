import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArticleCard } from "@/components/site/article-card";
import { ShareButtons } from "@/components/site/share-buttons";
import { LockIcon } from "@/components/ui/icons";
import { CoverImage } from "@/components/ui/media";
import { getCurrentAdmin } from "@/lib/auth/admin";
import { getCurrentMember } from "@/lib/auth/member";
import { getArticleBySlug, getRelatedArticles } from "@/lib/content";
import { getActiveMembership } from "@/lib/memberships";
import { sanitizeRichText } from "@/lib/sanitize";
import { breadcrumbJsonLd, ogImage } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { JsonLd } from "@/components/site/json-ld";
import { absoluteUrl, formatDate, siteUrl } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

const getArticle = cache(async (slug: string) => {
  const article = await getArticleBySlug(slug);
  if (!article) return null;
  const isLive = article.status !== "DRAFT" && article.publishedAt && article.publishedAt <= new Date();
  if (isLive) return { article, preview: false };
  // Admins can preview drafts and scheduled pieces.
  return (await getCurrentAdmin()) ? { article, preview: true } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await getArticle(slug);
  if (!found) return { title: "Not found" };
  const { article } = found;
  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.excerpt || undefined;
  return {
    title,
    description,
    alternates: { canonical: `/articles/${article.slug}` },
    robots: found.preview ? { index: false } : undefined,
    openGraph: {
      type: "article",
      title,
      description,
      url: `/articles/${article.slug}`,
      publishedTime: article.publishedAt?.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      authors: article.author ? [article.author.name] : undefined,
      tags: article.tags.map((t) => t.name),
      images: [article.coverImageUrl || ogImage(article.title, article.excerpt)],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const found = await getArticle(slug);
  if (!found) notFound();
  const { article, preview } = found;

  const member = await getCurrentMember();
  const [membership, admin] = await Promise.all([getActiveMembership(member?.id), getCurrentAdmin()]);
  const locked = article.visibility === "MEMBERS" && !membership && !admin;

  const related = await getRelatedArticles(article.id, article.categoryId, article.tags.map((t) => t.id));

  const settings = await getSettings();
  const url = siteUrl(`/articles/${article.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    url,
    image: [absoluteUrl(article.coverImageUrl) ?? siteUrl(ogImage(article.title, article.excerpt))],
    publisher: { "@type": "Organization", name: settings.siteName, url: siteUrl("/") },
    keywords: article.tags.map((t) => t.name).join(", ") || undefined,
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    author: article.author ? { "@type": "Person", name: article.author.name } : undefined,
    isAccessibleForFree: article.visibility === "FREE",
    mainEntityOfPage: url,
  };

  return (
    <article>
      <JsonLd
        data={[
          jsonLd,
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Journal", path: "/articles" },
            { name: article.title, path: `/articles/${article.slug}` },
          ]),
        ]}
      />
      {preview && (
        <div className="bg-accent px-4 py-2 text-center text-xs uppercase tracking-[0.16em] text-white">
          Preview — this article is {article.status === "DRAFT" ? "a draft" : `scheduled for ${formatDate(article.publishedAt, { dateStyle: "medium", timeStyle: "short" })}`}
        </div>
      )}
      <header className="container-narrow pb-12 pt-16 text-center md:pt-24">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[0.72rem] uppercase tracking-[0.18em] text-muted">
          {article.category && (
            <Link href={`/articles?category=${article.category.slug}`} className="text-accent hover:text-ink">
              {article.category.name}
            </Link>
          )}
          {article.publishedAt && <time dateTime={article.publishedAt.toISOString()}>{formatDate(article.publishedAt)}</time>}
          <span>{article.readingTime} min read</span>
          {article.visibility === "MEMBERS" && (
            <span className="inline-flex items-center gap-1.5 text-ink">
              <LockIcon className="h-3 w-3" /> Members
            </span>
          )}
        </div>
        <h1 className="display-xl mt-7 text-balance">{article.title}</h1>
        {article.excerpt && <p className="mx-auto mt-7 max-w-xl font-serif text-xl italic leading-relaxed text-muted">{article.excerpt}</p>}
        {article.author && <p className="mt-8 text-[0.75rem] uppercase tracking-[0.2em] text-ink">By {article.author.name}</p>}
      </header>

      {article.coverImageUrl && (
        <div className="container-site mb-16 md:mb-20">
          <CoverImage src={article.coverImageUrl} alt={article.coverImageAlt || article.title} sizes="(min-width: 1240px) 1140px, 100vw" priority className="aspect-[16/9]" />
        </div>
      )}

      <div className="container-narrow">
        {locked ? (
          <div className="relative">
            <div className="border border-line bg-paper px-6 py-14 text-center sm:px-12" style={{ borderRadius: "var(--radius)" }}>
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-line text-accent">
                <LockIcon className="h-5 w-5" />
              </span>
              <h2 className="display-md mt-6">This essay is for members</h2>
              <p className="mx-auto mt-4 max-w-md text-muted">Become a member to read this piece and the full archive of members-only writing.</p>
              <div className="mt-9 flex flex-wrap justify-center gap-4">
                <Link href="/membership" className="btn-primary">
                  See membership plans
                </Link>
                {!member && (
                  <Link href={`/account/login?next=/articles/${article.slug}`} className="btn-secondary">
                    Sign in
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="prose prose-editorial" dangerouslySetInnerHTML={{ __html: sanitizeRichText(article.content) }} />
        )}

        <footer className="mt-16 space-y-8 border-t border-line pt-8">
          {article.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {article.tags.map((tag) => (
                <li key={tag.id}>
                  <Link href={`/articles?tag=${tag.slug}`} className="inline-block border border-line px-3 py-1 text-xs text-muted transition-colors hover:border-ink hover:text-ink" style={{ borderRadius: "var(--radius)" }}>
                    #{tag.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ShareButtons url={url} title={article.title} />
        </footer>
      </div>

      {related.length > 0 && (
        <section className="mt-24 border-t border-line">
          <div className="container-site py-20">
            <h2 className="display-md mb-12">Continue reading</h2>
            <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <ArticleCard key={r.id} article={r} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
