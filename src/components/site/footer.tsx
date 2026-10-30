import Link from "next/link";
import { NewsletterForm } from "@/components/site/newsletter-form";
import { SocialLinks } from "@/components/site/social-links";
import { getSettings } from "@/lib/settings";
import { safeHref } from "@/lib/utils";

export async function SiteFooter() {
  const settings = await getSettings();
  const { footer } = settings;
  const year = new Date().getFullYear();
  const copyright = (footer.copyright || `© {year} ${settings.siteName}. All rights reserved.`).replace("{year}", String(year));
  const nav = settings.navigation.filter((l) => l.label && l.href);
  const extra = footer.links.filter((l) => l.label && l.href);

  if (settings.design.footerLayout === "minimal") {
    return (
      <footer className="border-t border-line">
        <div className="container-site flex flex-col items-center gap-6 py-12 text-center">
          <Link href="/" className="font-serif text-2xl">
            {settings.siteName}
          </Link>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-7 gap-y-2">
            {[...nav, ...extra].map((l) => (
              <Link key={l.href + l.label} href={safeHref(l.href)} className="text-[0.75rem] uppercase tracking-[0.16em] text-muted hover:text-ink">
                {l.label}
              </Link>
            ))}
          </nav>
          <SocialLinks />
          <p className="text-xs text-muted">{copyright}</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-line bg-canvas-alt/60">
      <div className="container-site grid gap-14 py-20 md:grid-cols-12">
        <div className="md:col-span-4">
          <Link href="/" className="font-serif text-3xl">
            {settings.siteName}
          </Link>
          {(footer.description || settings.tagline) && <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">{footer.description || settings.tagline}</p>}
          <SocialLinks className="mt-8" />
        </div>
        <div className="grid grid-cols-2 gap-8 md:col-span-4">
          <div>
            <p className="eyebrow mb-5">Explore</p>
            <ul className="space-y-3 text-sm">
              {nav.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={safeHref(l.href)} className="text-ink/80 hover:text-accent">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-5">Information</p>
            <ul className="space-y-3 text-sm">
              {extra.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={safeHref(l.href)} className="text-ink/80 hover:text-accent">
                    {l.label}
                  </Link>
                </li>
              ))}
              {settings.contactEmail && (
                <li>
                  <a href={`mailto:${settings.contactEmail}`} className="break-all text-ink/80 hover:text-accent">
                    {settings.contactEmail}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
        {footer.showNewsletter && (
          <div className="md:col-span-4">
            <p className="eyebrow mb-5">Newsletter</p>
            <p className="mb-4 font-serif text-xl leading-snug">Letters from the desk, once a month.</p>
            <NewsletterForm source="footer" />
          </div>
        )}
      </div>
      <div className="border-t border-line">
        <div className="container-site py-6 text-xs text-muted">
          <p>{copyright}</p>
        </div>
      </div>
    </footer>
  );
}
