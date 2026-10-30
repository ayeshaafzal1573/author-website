import Link from "next/link";
import { LockIcon } from "@/components/ui/icons";
import { CoverImage } from "@/components/ui/media";
import type { ArticleCardData } from "@/lib/content";
import { cn, formatDate } from "@/lib/utils";

function Meta({ article }: { article: ArticleCardData }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.7rem] uppercase tracking-[0.16em] text-muted">
      {article.category && <span className="text-accent">{article.category.name}</span>}
      {article.publishedAt && <time dateTime={article.publishedAt.toISOString()}>{formatDate(article.publishedAt, { month: "short", day: "numeric", year: "numeric" })}</time>}
      <span>{article.readingTime} min read</span>
      {article.visibility === "MEMBERS" && (
        <span className="inline-flex items-center gap-1 text-ink">
          <LockIcon className="h-3 w-3" /> Members
        </span>
      )}
    </div>
  );
}

export function ArticleCard({ article, variant = "default", priority }: { article: ArticleCardData; variant?: "default" | "large" | "row"; priority?: boolean }) {
  const href = `/articles/${article.slug}`;

  if (variant === "row") {
    return (
      <article className="group grid grid-cols-[1fr_auto] gap-6 border-t border-line py-8 sm:grid-cols-[1fr_200px]">
        <div>
          <Meta article={article} />
          <h3 className="display-sm mt-3 transition-colors group-hover:text-accent">
            <Link href={href}>{article.title}</Link>
          </h3>
          {article.excerpt && <p className="mt-3 line-clamp-2 text-[0.95rem] text-muted">{article.excerpt}</p>}
        </div>
        <Link href={href} tabIndex={-1} aria-hidden>
          <CoverImage src={article.coverImageUrl} alt="" sizes="200px" className="aspect-[4/3] w-24 sm:w-full" />
        </Link>
      </article>
    );
  }

  return (
    <article className="group">
      <Link href={href} tabIndex={-1} aria-hidden className="block">
        <CoverImage
          src={article.coverImageUrl}
          alt={article.coverImageAlt || article.title}
          sizes={variant === "large" ? "(min-width: 1024px) 58vw, 100vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"}
          priority={priority}
          className={cn(variant === "large" ? "aspect-[16/11]" : "aspect-[4/3]")}
          fallbackLabel={article.category?.name}
        />
      </Link>
      <div className="mt-6">
        <Meta article={article} />
        <h3 className={cn("mt-3 transition-colors duration-300 group-hover:text-accent", variant === "large" ? "display-md" : "display-sm")}>
          <Link href={href}>{article.title}</Link>
        </h3>
        {article.excerpt && <p className={cn("mt-3 text-muted", variant === "large" ? "text-[1.02rem] line-clamp-3" : "text-[0.95rem] line-clamp-2")}>{article.excerpt}</p>}
      </div>
    </article>
  );
}
