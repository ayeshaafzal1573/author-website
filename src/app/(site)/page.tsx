import type { Metadata } from "next";
import { Fragment } from "react";
import {
  AuthorIntroSection,
  BookCarouselSection,
  FeaturedArticlesSection,
  FeaturedBookSection,
  HeroSection,
  LatestArticlesSection,
  MembershipSection,
  NewsletterSection,
  SocialSection,
} from "@/components/site/home-sections";
import { getActivePlans, getFeaturedBook, listArticles, listBooks } from "@/lib/content";
import { getPrimaryAuthor, getSettings, getSocialLinks } from "@/lib/settings";
import { JsonLd } from "@/components/site/json-ld";
import { absoluteUrl, siteUrl } from "@/lib/utils";
import type { SectionKey } from "@/lib/settings-schema";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const settings = await getSettings();
  const visible = new Set<SectionKey>(settings.sections.filter((s) => s.visible).map((s) => s.key));

  const [author, featured, latest, featuredBook, books, plans, social] = await Promise.all([
    getPrimaryAuthor(),
    visible.has("featuredArticles") ? listArticles({ take: 4, where: { featured: true } }) : [],
    visible.has("latestArticles") ? listArticles({ take: 6 }) : [],
    visible.has("featuredBook") || visible.has("hero") ? getFeaturedBook() : null,
    visible.has("bookCarousel") ? listBooks({ take: 12 }) : [],
    visible.has("membership") ? getActivePlans() : [],
    visible.has("social") ? getSocialLinks() : [],
  ]);

  // Avoid showing the same essays twice when both article sections are on.
  const featuredIds = new Set(featured.map((a) => a.id));
  const latestFiltered = featured.length ? latest.filter((a) => !featuredIds.has(a.id)).slice(0, 3) : latest.slice(0, 6);

  const render = (key: SectionKey) => {
    const section = settings.sections.find((s) => s.key === key)!;
    switch (key) {
      case "hero":
        return <HeroSection settings={settings} author={author} book={featuredBook} />;
      case "featuredArticles":
        return <FeaturedArticlesSection section={section} articles={featured} />;
      case "latestArticles":
        return <LatestArticlesSection section={section} articles={latestFiltered} />;
      case "featuredBook":
        return <FeaturedBookSection section={section} book={featuredBook} currency={settings.currency} />;
      case "bookCarousel":
        return <BookCarouselSection section={section} books={books} currency={settings.currency} />;
      case "authorIntro":
        return <AuthorIntroSection section={section} author={author} />;
      case "newsletter":
        return <NewsletterSection section={section} />;
      case "membership":
        return <MembershipSection section={section} plans={plans} currency={settings.currency} />;
      case "social":
        return social.length ? <SocialSection section={section} /> : null;
    }
  };

  // Structured data: the site plus the author, linked to their social profiles (helps Google's knowledge panel).
  const profiles = (await getSocialLinks()).map((l) => l.url);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: settings.siteName,
      url: siteUrl("/"),
      description: settings.seo.description || settings.tagline || undefined,
      ...(author ? { author: { "@type": "Person", name: author.name } } : {}),
    },
    ...(author
      ? [
          {
            "@context": "https://schema.org",
            "@type": "Person",
            name: author.name,
            url: siteUrl("/about"),
            description: author.shortBio || author.tagline || undefined,
            image: absoluteUrl(author.portraitUrl),
            jobTitle: author.tagline || undefined,
            sameAs: profiles.length ? profiles : undefined,
          },
        ]
      : []),
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      {settings.sections
        .filter((s) => s.visible)
        .map((s) => (
          <Fragment key={s.key}>{render(s.key)}</Fragment>
        ))}
    </>
  );
}
