import type { SocialPlatform } from "@/generated/prisma/enums";

type IconProps = { className?: string };

const paths: Record<SocialPlatform, React.ReactNode> = {
  INSTAGRAM: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" />
    </>
  ),
  FACEBOOK: <path fill="currentColor" d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z" />,
  LINKEDIN: (
    <path fill="currentColor" d="M6.9 8.8H3.8V20h3.1V8.8zM5.3 4a1.8 1.8 0 100 3.6 1.8 1.8 0 000-3.6zM20.2 13.6c0-3-1.6-4.9-4.2-4.9-1.5 0-2.4.8-2.8 1.5V8.8h-3V20h3.1v-5.8c0-1.5.6-2.6 2-2.6 1.3 0 1.8 1 1.8 2.6V20h3.1v-6.4z" />
  ),
  YOUTUBE: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path fill="currentColor" d="M10 9.3v5.4l4.7-2.7L10 9.3z" />
    </>
  ),
  X: <path fill="currentColor" d="M17.3 3.5h3l-6.6 7.5 7.8 9.5h-6.1l-4.8-6-5.5 6h-3l7.1-8L1.8 3.5h6.2l4.3 5.5 5-5.5zm-1 15.3h1.7L7.2 5.1H5.4l10.9 13.7z" />,
  TIKTOK: (
    <path fill="currentColor" d="M16.6 3h-3v12.2a2.7 2.7 0 11-2.7-2.7c.3 0 .5 0 .8.1V9.5h-.8a5.8 5.8 0 105.8 5.7V9.1a7.3 7.3 0 004.3 1.4V7.4a4.4 4.4 0 01-4.4-4.4z" />
  ),
};

export const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  INSTAGRAM: "Instagram",
  FACEBOOK: "Facebook",
  LINKEDIN: "LinkedIn",
  YOUTUBE: "YouTube",
  X: "X",
  TIKTOK: "TikTok",
};

export function SocialIcon({ platform, className = "h-4 w-4" }: { platform: SocialPlatform } & IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      {paths[platform]}
    </svg>
  );
}

export function ArrowRight({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M4 12h16m-6-6 6 6-6 6" />
    </svg>
  );
}

export function LockIcon({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.4">
      <rect x="5" y="11" width="14" height="9" rx="1.5" />
      <path d="M8 11V8a4 4 0 118 0v3" />
    </svg>
  );
}
