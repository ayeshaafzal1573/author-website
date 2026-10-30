import "server-only";
import { cache } from "react";
import { cached, TAGS } from "@/lib/cache";
import { prisma } from "@/lib/db";
import {
  DEFAULT_NAVIGATION,
  designSchema,
  footerSchema,
  heroSchema,
  homepageSchema,
  navigationSchema,
  normalizeSections,
  parseJson,
  paymentsSchema,
  seoSchema,
  achievementSchema,
  publicationSchema,
} from "@/lib/settings-schema";
import { z } from "zod";
import type { SocialPlatform } from "@/generated/prisma/enums";

const loadSettingsRow = cached(
  async () => (await prisma.websiteSettings.findUnique({ where: { id: 1 } })) ?? (await prisma.websiteSettings.create({ data: { id: 1 } })),
  "settings-row",
  [TAGS.settings],
);

export const getSettings = cache(async () => {
  const row = await loadSettingsRow();

  const navigation = parseJson(navigationSchema, row.navigation, []);
  return {
    siteName: row.siteName,
    tagline: row.tagline ?? "",
    logoUrl: row.logoUrl ?? "",
    faviconUrl: row.faviconUrl ?? "",
    contactEmail: row.contactEmail ?? "",
    contactPhone: row.contactPhone ?? "",
    address: row.address ?? "",
    showLocation: row.showLocation,
    currency: row.currency,
    shippingFee: Number(row.shippingFee),
    navigation: navigation.length ? navigation : DEFAULT_NAVIGATION,
    hero: parseJson(heroSchema, row.hero),
    sections: normalizeSections(parseJson(homepageSchema, row.homepage).sections),
    footer: parseJson(footerSchema, row.footer),
    seo: parseJson(seoSchema, row.seo),
    design: parseJson(designSchema, row.design),
    payments: parseJson(paymentsSchema, row.payments),
    updatedAt: row.updatedAt,
  };
});
export type SiteSettings = Awaited<ReturnType<typeof getSettings>>;

const loadPrimaryAuthor = cached(
  async () => (await prisma.author.findFirst({ where: { isPrimary: true } })) ?? (await prisma.author.findFirst({ orderBy: { createdAt: "asc" } })),
  "primary-author",
  [TAGS.author],
);

export const getPrimaryAuthor = cache(async () => {
  const author = await loadPrimaryAuthor();
  if (!author) return null;
  return {
    ...author,
    achievements: parseJson(z.array(achievementSchema), author.achievements, []),
    publications: parseJson(z.array(publicationSchema), author.publications, []),
  };
});
export type PrimaryAuthor = NonNullable<Awaited<ReturnType<typeof getPrimaryAuthor>>>;

export const SOCIAL_ORDER: SocialPlatform[] = ["INSTAGRAM", "FACEBOOK", "LINKEDIN", "YOUTUBE", "X", "TIKTOK"];

/** Only platforms with a configured URL are returned. */
const loadSocialLinks = cached(() => prisma.socialLink.findMany({ orderBy: [{ sortOrder: "asc" }] }), "social-links", [TAGS.social]);

export const getSocialLinks = cache(async () => {
  const links = await loadSocialLinks();
  return links
    .filter((link) => link.url.trim().length > 0)
    .map((link) => ({ platform: link.platform, url: link.url }));
});

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

/** Effective provider: Stripe is only used when selected AND credentials exist. */
export async function activePaymentProvider(): Promise<"manual" | "stripe"> {
  const settings = await getSettings();
  return settings.payments.provider === "stripe" && stripeConfigured() ? "stripe" : "manual";
}
