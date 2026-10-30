import { PLATFORM_LABELS, SocialIcon } from "@/components/ui/icons";
import { getSocialLinks } from "@/lib/settings";
import { cn, safeHref } from "@/lib/utils";

export async function SocialLinks({ className, withLabels = false }: { className?: string; withLabels?: boolean }) {
  const links = await getSocialLinks();
  if (!links.length) return null;
  return (
    <ul className={cn("flex flex-wrap items-center gap-5", className)}>
      {links.map((link) => (
        <li key={link.platform}>
          <a href={safeHref(link.url)} target="_blank" rel="noopener noreferrer" aria-label={PLATFORM_LABELS[link.platform]} className="flex items-center gap-2 text-muted transition-colors hover:text-accent">
            <SocialIcon platform={link.platform} className="h-[18px] w-[18px]" />
            {withLabels && <span className="text-[0.78rem] uppercase tracking-[0.16em]">{PLATFORM_LABELS[link.platform]}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
