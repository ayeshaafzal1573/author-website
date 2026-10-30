import Image from "next/image";
import Link from "next/link";
import { CartLink } from "@/components/site/cart";
import { MobileNav } from "@/components/site/mobile-nav";
import { getCurrentMember } from "@/lib/auth/member";
import { getSettings } from "@/lib/settings";
import { safeHref } from "@/lib/utils";

export async function SiteHeader() {
  const [settings, member] = await Promise.all([getSettings(), getCurrentMember()]);
  const links = settings.navigation.filter((l) => l.label && l.href).map((l) => ({ label: l.label, href: safeHref(l.href) }));
  const account = member ? { label: "My account", href: "/account" } : { label: "Sign in", href: "/account/login" };
  const centered = settings.design.headerLayout === "centered";

  const brand = (
    <Link href="/" className="flex items-center gap-3" aria-label={`${settings.siteName} — home`}>
      {settings.logoUrl ? (
        <Image src={settings.logoUrl} alt={settings.siteName} width={160} height={40} className="h-9 w-auto object-contain" priority />
      ) : (
        <span className="font-serif text-[1.55rem] leading-none tracking-tight text-ink">{settings.siteName}</span>
      )}
    </Link>
  );

  const nav = (
    <nav aria-label="Primary" className="hidden items-center gap-9 lg:flex">
      {links.map((link) => (
        <Link key={link.href + link.label} href={link.href} className="link-underline text-[0.78rem] uppercase tracking-[0.16em] text-ink/80 hover:text-ink">
          {link.label}
        </Link>
      ))}
    </nav>
  );

  const accountLink = (
    <Link href={account.href} className="hidden text-[0.78rem] uppercase tracking-[0.16em] text-muted hover:text-ink lg:inline">
      {account.label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/95 backdrop-blur-sm">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:bg-paper focus:px-3 focus:py-2">
        Skip to content
      </a>
      {centered ? (
        <div className="container-site">
          <div className="flex h-20 items-center justify-between lg:justify-center">
            <span className="hidden w-40 lg:block" />
            <div className="lg:flex-1 lg:text-center [&>a]:lg:inline-flex">{brand}</div>
            <div className="hidden w-40 items-center justify-end gap-7 lg:flex">
              {accountLink}
              <CartLink />
            </div>
            <div className="flex items-center gap-5 lg:hidden">
              <CartLink />
              <MobileNav links={links} account={account} />
            </div>
          </div>
          <div className="hidden justify-center border-t border-line/70 py-3.5 lg:flex">{nav}</div>
        </div>
      ) : (
        <div className="container-site flex h-20 items-center justify-between gap-8">
          {brand}
          <div className="flex items-center gap-10">
            {nav}
            {accountLink}
            <CartLink />
            <MobileNav links={links} account={account} />
          </div>
        </div>
      )}
    </header>
  );
}
