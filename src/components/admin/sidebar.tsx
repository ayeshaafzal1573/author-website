"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type NavGroup = { title: string; items: Array<{ label: string; href: string; badge?: number }> };

export function AdminSidebar({ groups, siteName, user, logout }: { groups: NavGroup[]; siteName: string; user: { name: string; role: string }; logout: () => Promise<void> }) {
  const pathname = usePathname();
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const setOpen = (value: boolean) => setOpenedAt(value ? pathname : null);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/"));

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-line px-6">
        <Link href="/admin" className="font-serif text-xl">
          {siteName}
        </Link>
        <Link href="/" target="_blank" className="text-[0.65rem] uppercase tracking-[0.16em] text-muted hover:text-ink">
          View site ↗
        </Link>
      </div>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-5">
        {groups.map((group) => (
          <div key={group.title} className="mb-6">
            <p className="mb-2 px-3 text-[0.62rem] font-medium uppercase tracking-[0.2em] text-muted/80">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined} className={cn("flex items-center justify-between rounded-site px-3 py-2 text-sm transition-colors", isActive(item.href) ? "bg-ink text-canvas" : "text-ink/80 hover:bg-canvas-alt hover:text-ink")}>
                    {item.label}
                    {item.badge ? <span className={cn("min-w-5 rounded-full px-1.5 text-center text-[0.65rem] leading-5", isActive(item.href) ? "bg-canvas text-ink" : "bg-accent text-white")}>{item.badge}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line px-6 py-4">
        <Link href="/admin/profile" className="block text-sm hover:text-accent">
          {user.name}
        </Link>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-[0.65rem] uppercase tracking-[0.16em] text-muted">{user.role.toLowerCase()}</span>
          <form action={logout}>
            <button type="submit" className="text-xs text-muted hover:text-danger">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper px-4 lg:hidden">
        <Link href="/admin" className="font-serif text-lg">
          {siteName}
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="px-2 py-1 text-sm" aria-label="Open admin menu" aria-expanded={open}>
          Menu
        </button>
      </div>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-line bg-paper lg:block">{content}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} aria-label="Close menu" />
          <aside className="relative h-full w-72 max-w-[85vw] bg-paper shadow-xl">{content}</aside>
        </div>
      )}
    </>
  );
}
