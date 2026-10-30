import Link from "next/link";
import { Book3D } from "@/components/ui/book-3d";
import { bookAvailability, type BookCardData } from "@/lib/content";
import { formatMoney, toNumber } from "@/lib/utils";

export function Price({ price, compareAt, currency, className }: { price: unknown; compareAt?: unknown; currency: string; className?: string }) {
  const p = toNumber(price as number);
  const c = compareAt ? toNumber(compareAt as number) : 0;
  return (
    <span className={className}>
      <span>{formatMoney(p, currency)}</span>
      {c > p && <span className="ml-2 text-muted line-through decoration-1">{formatMoney(c, currency)}</span>}
    </span>
  );
}

export function BookCard({ book, currency }: { book: BookCardData; currency: string }) {
  const availability = bookAvailability(book);
  return (
    <article className="group">
      <Link href={`/books/${book.slug}`} className="block">
        <div className="rounded-site bg-canvas-alt px-[14%] py-[12%] transition-colors duration-500 group-hover:bg-line/60">
          <Book3D src={book.coverImageUrl} title={book.title} author={book.author?.name} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 40vw, 70vw" className="book3d--card" />
        </div>
        <div className="mt-5">
          <h3 className="font-serif text-xl leading-snug transition-colors group-hover:text-accent">{book.title}</h3>
          {book.subtitle && <p className="mt-1 line-clamp-1 text-sm text-muted">{book.subtitle}</p>}
          <div className="mt-3 flex items-center justify-between text-sm">
            <Price price={book.price} compareAt={book.compareAtPrice} currency={currency} />
            <span className={availability.canBuy ? "text-[0.7rem] uppercase tracking-[0.14em] text-muted" : "text-[0.7rem] uppercase tracking-[0.14em] text-danger/80"}>{availability.label}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}
