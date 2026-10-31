import { publishedArticleWhere } from "@/lib/content";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** RSS 2.0 feed of the 30 most recent published articles. */
export async function GET() {
  const [settings, articles] = await Promise.all([
    getSettings(),
    prisma.article.findMany({
      where: publishedArticleWhere(),
      orderBy: { publishedAt: "desc" },
      take: 30,
      select: { slug: true, title: true, excerpt: true, publishedAt: true, author: { select: { name: true } } },
    }),
  ]);

  const items = articles
    .map((a) => {
      const url = siteUrl(`/articles/${a.slug}`);
      return `    <item>
      <title>${escape(a.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      ${a.publishedAt ? `<pubDate>${a.publishedAt.toUTCString()}</pubDate>` : ""}
      ${a.author ? `<dc:creator>${escape(a.author.name)}</dc:creator>` : ""}
      ${a.excerpt ? `<description>${escape(a.excerpt)}</description>` : ""}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escape(settings.siteName)}</title>
    <link>${siteUrl("/")}</link>
    <description>${escape(settings.seo.description || settings.tagline || settings.siteName)}</description>
    <language>en</language>
    <atom:link href="${siteUrl("/feed.xml")}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600, s-maxage=600" } });
}
