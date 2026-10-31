import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { fontVariables } from "@/lib/fonts";
import { getSettings } from "@/lib/settings";
import { themeStyle } from "@/lib/theme";
import { ogImage } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

// Every page reads live CMS data from the database.
export const dynamic = "force-dynamic";

const MOTION_BOOTSTRAP = `try{var d=document.documentElement;if(d.dataset.motion!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches)d.dataset.motionReady=""}catch(e){}`;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const { seo } = settings;
  const defaultTitle = seo.defaultTitle || settings.siteName;
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: defaultTitle,
      template: (seo.titleTemplate || "%s — {site}").replace("{site}", settings.siteName),
    },
    description: seo.description || settings.tagline || undefined,
    keywords: seo.keywords ? seo.keywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined,
    icons: { icon: settings.faviconUrl || "/icon.svg" },
    alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: `${settings.siteName} — Journal` }] } },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
    openGraph: {
      siteName: settings.siteName,
      type: "website",
      title: defaultTitle,
      description: seo.description || undefined,
      images: [seo.ogImageUrl || ogImage(defaultTitle, seo.description || settings.tagline)],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { design } = await getSettings();
  return (
    <html lang="en" className={fontVariables} style={themeStyle(design)} data-button={design.buttonStyle} data-motion={design.motion} suppressHydrationWarning>
      <head>
        {/* Runs before paint so reveal animations never flash. Respects the OS "reduce motion" setting. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOTSTRAP }} />
      </head>
      <body className="min-h-screen bg-canvas">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
