"use client";

import { useToast } from "@/components/ui/toast";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const { toast } = useToast();
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const targets = [
    { label: "X", href: `https://x.com/intent/post?url=${u}&text=${t}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: "Email", href: `mailto:?subject=${t}&body=${u}` },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied to clipboard");
    } catch {
      toast("Could not copy the link", "error");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <span className="eyebrow text-muted">Share</span>
      {targets.map((s) => (
        <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="link-underline text-[0.78rem] uppercase tracking-[0.14em] text-ink hover:text-accent">
          {s.label}
        </a>
      ))}
      <button type="button" onClick={copy} className="link-underline text-[0.78rem] uppercase tracking-[0.14em] text-ink hover:text-accent">
        Copy link
      </button>
    </div>
  );
}
