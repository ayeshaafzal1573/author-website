"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function MobileNav({ links, account }: { links: Array<{ label: string; href: string }>; account: { label: string; href: string } }) {
  const pathname = usePathname();
  // Storing the path the menu was opened on closes it automatically on navigation.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const setOpen = (value: boolean | ((v: boolean) => boolean)) => setOpenedAt((typeof value === "function" ? value(open) : value) ? pathname : null);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenedAt(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)} className="relative z-50 flex h-10 w-10 flex-col items-center justify-center gap-[5px]">
        <span className={`block h-px w-6 bg-ink transition-transform duration-300 ${open ? "translate-y-[3px] rotate-45" : ""}`} />
        <span className={`block h-px w-6 bg-ink transition-transform duration-300 ${open ? "-translate-y-[3px] -rotate-45" : ""}`} />
      </button>
      <div id="mobile-menu" hidden={!open} className="fixed inset-0 z-40 bg-canvas">
        <nav aria-label="Mobile" className="container-site flex h-full flex-col justify-center gap-6 pb-16">
          {links.map((link) => (
            <Link key={link.href + link.label} href={link.href} className="font-serif text-4xl text-ink hover:text-accent">
              {link.label}
            </Link>
          ))}
          <div className="rule mt-6 pt-6">
            <Link href={account.href} className="eyebrow">
              {account.label}
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}
