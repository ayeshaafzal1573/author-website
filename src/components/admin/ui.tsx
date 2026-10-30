import Link from "next/link";
import { cn } from "@/lib/utils";

export function AdminHeader({ title, description, actions, back }: { title: string; description?: string; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {back && (
          <Link href={back.href} className="mb-3 inline-block text-xs text-muted hover:text-ink">
            ← {back.label}
          </Link>
        )}
        <h1 className="font-serif text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ title, description, children, className, actions }: { title?: string; description?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn("rounded-site border border-line bg-paper", className)}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="text-sm font-medium">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

const TONES: Record<string, string> = {
  green: "bg-success/10 text-success",
  amber: "bg-accent/15 text-[#7a6343]",
  red: "bg-danger/10 text-danger",
  gray: "bg-canvas-alt text-muted",
  ink: "bg-ink text-canvas",
  blue: "bg-[#e6ecf2] text-[#3c5a78]",
};

export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: keyof typeof TONES }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.68rem] font-medium uppercase tracking-[0.08em]", TONES[tone])}>{children}</span>;
}

export const ORDER_STATUS_TONE = { PENDING: "amber", CONFIRMED: "blue", PROCESSING: "blue", SHIPPED: "ink", DELIVERED: "green", CANCELLED: "red" } as const;
export const MEMBERSHIP_STATUS_TONE = { PENDING_PAYMENT: "amber", ACTIVE: "green", EXPIRED: "gray", CANCELLED: "red" } as const;
export const PAYMENT_STATUS_TONE = { PENDING: "amber", PAID: "green", REJECTED: "red", REFUNDED: "gray" } as const;

export function humanize(value: string) {
  return value.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

/** `bare` drops the frame when the table already sits inside a Card. */
export function Table({ children, minWidth = 640, bare = false }: { children: React.ReactNode; minWidth?: number; bare?: boolean }) {
  return (
    <div className={cn("overflow-x-auto bg-paper", !bare && "rounded-site border border-line")}>
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={cn("border-b border-line bg-canvas-alt/50 px-4 py-3 text-[0.65rem] font-medium uppercase tracking-[0.14em] text-muted", className)}>{children}</th>;
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={cn("border-b border-line px-4 py-3 align-middle", className)}>{children}</td>;
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-14 text-center text-sm text-muted">
        {children}
      </td>
    </tr>
  );
}

/** GET form for search + filters; works without JavaScript. */
export function FilterBar({ action, q, placeholder = "Search…", filters = [], children }: { action: string; q?: string; placeholder?: string; filters?: Array<{ name: string; value?: string; options: Array<{ value: string; label: string }> }>; children?: React.ReactNode }) {
  return (
    <form action={action} className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
      <input name="q" defaultValue={q} placeholder={placeholder} aria-label="Search" className="field max-w-sm py-2 text-sm" />
      {filters.map((f) => (
        <select key={f.name} name={f.name} defaultValue={f.value ?? ""} aria-label={f.name} className="field w-auto py-2 text-sm">
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ))}
      <button type="submit" className="rounded-site border border-ink px-4 py-2 text-xs uppercase tracking-[0.14em] hover:bg-ink hover:text-canvas">
        Apply
      </button>
      {children}
    </form>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: React.ReactNode; hint?: string; href?: string }) {
  const body = (
    <>
      <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 font-serif text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="block rounded-site border border-line bg-paper p-5 transition-colors hover:border-ink">
      {body}
    </Link>
  ) : (
    <div className="rounded-site border border-line bg-paper p-5">{body}</div>
  );
}
