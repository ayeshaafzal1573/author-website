import Link from "next/link";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: { label: string; href: string } }) {
  return (
    <div className="rounded-site border border-dashed border-line px-6 py-16 text-center">
      <p className="font-serif text-2xl text-ink">{title}</p>
      {description && <p className="mx-auto mt-3 max-w-md text-sm text-muted">{description}</p>}
      {action && (
        <Link href={action.href} className="btn-secondary mt-8">
          {action.label}
        </Link>
      )}
    </div>
  );
}
