import Link from "next/link";
import { cn } from "@/lib/utils";

export function Pagination({ page, totalPages, basePath, params = {} }: { page: number; totalPages: number; basePath: string; params?: Record<string, string | undefined> }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) search.set(k, v);
    if (p > 1) search.set("page", String(p));
    const qs = search.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1 text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className="px-3 py-2 text-muted hover:text-ink">
          ← Previous
        </Link>
      ) : (
        <span className="px-3 py-2 text-muted/40">← Previous</span>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-2 text-muted">…</span>}
          <Link
            href={href(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn("min-w-9 px-3 py-2 text-center transition-colors", p === page ? "border-b border-ink text-ink" : "text-muted hover:text-ink")}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < totalPages ? (
        <Link href={href(page + 1)} className="px-3 py-2 text-muted hover:text-ink">
          Next →
        </Link>
      ) : (
        <span className="px-3 py-2 text-muted/40">Next →</span>
      )}
    </nav>
  );
}
