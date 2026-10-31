import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/site/article-card";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { searchArticles } from "@/lib/content";
import { cn, firstParam, pageCount, parsePage } from "@/lib/utils";

export const metadata: Metadata = { alternates: { canonical: "/articles" }, title: "Journal", description: "Essays, notes and reflections." };

const PER_PAGE = 9;

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const q = firstParam(params.q).slice(0, 100);
  const category = firstParam(params.category);
  const tag = firstParam(params.tag);
  const page = parsePage(params.page);

  const { categories, total, articles, activeTag } = await searchArticles({ q, category, tag, page, perPage: PER_PAGE });

  const showLead = page === 1 && !q && !category && !tag && articles.length > 3;
  const [lead, ...rest] = articles;
  const hrefFor = (slug?: string) => {
    const s = new URLSearchParams();
    if (slug) s.set("category", slug);
    if (q) s.set("q", q);
    const qs = s.toString();
    return qs ? `/articles?${qs}` : "/articles";
  };

  return (
    <>
      <PageHeader eyebrow="The Journal" title="Essays & notes" description="Writing on books, craft and the slow work of paying attention." />

      <div className="container-site">
        <div className="flex flex-col gap-6 border-y border-line py-5 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Categories" className="no-scrollbar -mx-5 flex gap-7 overflow-x-auto px-5 lg:mx-0 lg:px-0">
            {[{ name: "All", slug: "" }, ...categories].map((c) => (
              <Link
                key={c.slug || "all"}
                href={hrefFor(c.slug || undefined)}
                aria-current={category === c.slug ? "page" : undefined}
                className={cn("shrink-0 text-[0.75rem] uppercase tracking-[0.16em] transition-colors", category === c.slug ? "text-ink underline decoration-accent underline-offset-8" : "text-muted hover:text-ink")}
              >
                {c.name}
              </Link>
            ))}
          </nav>
          <form action="/articles" role="search" className="flex items-center gap-3 lg:w-80">
            {category && <input type="hidden" name="category" value={category} />}
            <label htmlFor="article-search" className="sr-only">
              Search articles
            </label>
            <input id="article-search" name="q" defaultValue={q} placeholder="Search the journal" className="w-full border-0 border-b border-line bg-transparent py-2 text-sm placeholder:text-muted/70 focus:border-ink focus:outline-none" />
            <button type="submit" className="text-[0.72rem] uppercase tracking-[0.16em] text-ink hover:text-accent">
              Search
            </button>
          </form>
        </div>

        {(q || activeTag) && (
          <p className="mt-8 text-sm text-muted">
            {total} result{total === 1 ? "" : "s"}
            {q && (
              <>
                {" "}
                for <span className="text-ink">“{q}”</span>
              </>
            )}
            {activeTag && (
              <>
                {" "}
                tagged <span className="text-ink">#{activeTag.name}</span>
              </>
            )}
            {" · "}
            <Link href="/articles" className="underline underline-offset-4 hover:text-ink">
              Clear
            </Link>
          </p>
        )}

        <div className="py-14 md:py-20">
          {articles.length === 0 ? (
            <EmptyState title="Nothing here yet" description={q ? "No essays match your search. Try a different word." : "New writing will appear here soon."} action={q || category || tag ? { label: "View all essays", href: "/articles" } : undefined} />
          ) : (
            <>
              {showLead && (
                <div className="mb-20">
                  <ArticleCard article={lead} variant="large" priority />
                </div>
              )}
              <div className="grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
                {(showLead ? rest : articles).map((article, i) => (
                  <ArticleCard key={article.id} article={article} priority={!showLead && i < 3} />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="pb-20">
          <Pagination page={page} totalPages={pageCount(total, PER_PAGE)} basePath="/articles" params={{ q, category, tag }} />
        </div>
      </div>
    </>
  );
}
