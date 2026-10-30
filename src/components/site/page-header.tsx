export function PageHeader({ eyebrow, title, description, children }: { eyebrow?: string; title: string; description?: string; children?: React.ReactNode }) {
  return (
    <header className="container-site pb-14 pt-16 md:pb-20 md:pt-24">
      <div className="max-w-3xl animate-fade-up">
        {eyebrow && <p className="eyebrow mb-6">{eyebrow}</p>}
        <h1 className="display-xl">{title}</h1>
        {description && <p className="mt-7 max-w-2xl text-[1.08rem] leading-relaxed text-muted">{description}</p>}
      </div>
      {children}
    </header>
  );
}
