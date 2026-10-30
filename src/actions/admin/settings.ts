"use server";

import { invalidate, TAGS } from "@/lib/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkbox, fail, guard, money, ok, optionalText, parseForm, requiredText, urlOrPath, type ActionResult } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/admin";
import { sanitizeRichText } from "@/lib/sanitize";
import {
  COLOR_PRESETS,
  achievementSchema,
  designSchema,
  footerSchema,
  heroSchema,
  linkSchema,
  normalizeSections,
  paymentsSchema,
  publicationSchema,
  sectionSchema,
  seoSchema,
} from "@/lib/settings-schema";
import { stripeConfigured } from "@/lib/settings";
import { SocialPlatform } from "@/generated/prisma/enums";

function parseJsonField<T extends z.ZodType>(schema: T, raw: FormDataEntryValue | null): z.infer<T> | null {
  try {
    const result = schema.safeParse(JSON.parse(String(raw ?? "null")));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

const validHref = (l: { label: string; href: string }) => l.label && (l.href.startsWith("/") || /^(https?:|mailto:|tel:|#)/i.test(l.href));

async function upsertSettings(data: Parameters<typeof prisma.websiteSettings.update>[0]["data"]) {
  await prisma.websiteSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  await prisma.websiteSettings.update({ where: { id: 1 }, data });
}

const generalSchema = z.object({
  siteName: requiredText(80, "Site name"),
  tagline: optionalText(200),
  logoUrl: urlOrPath,
  faviconUrl: urlOrPath,
  contactEmail: z.preprocess((v) => (typeof v === "string" ? v.trim() : ""), z.union([z.literal(""), z.email("Enter a valid email")])),
  contactPhone: optionalText(40),
  address: optionalText(400),
  showLocation: checkbox,
  currency: z.preprocess((v) => (typeof v === "string" ? v.trim().toUpperCase() : v), z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, e.g. USD")),
  shippingFee: money,
});

export async function saveGeneralSettings(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("settings");
    const { data, error } = parseForm(generalSchema, formData);
    if (error) return error;
    try {
      new Intl.NumberFormat("en-US", { style: "currency", currency: data.currency });
    } catch {
      return fail("Unknown currency code.", { currency: ["Unknown currency"] });
    }
    const navigation = parseJsonField(z.array(linkSchema).max(10), formData.get("navigation"));
    if (!navigation) return fail("Navigation links are invalid.");
    if (navigation.some((l) => l.label && !validHref(l))) return fail("Navigation links must start with / or https://");
    await upsertSettings({ ...data, contactEmail: data.contactEmail || null, logoUrl: data.logoUrl || null, faviconUrl: data.faviconUrl || null, navigation: navigation.filter((l) => l.label && l.href) });
    invalidate(TAGS.settings, TAGS.social, TAGS.author);
    return ok("Settings saved.");
  });
}

export async function saveFooterSeoSettings(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("settings");
    const links = parseJsonField(z.array(linkSchema).max(12), formData.get("footerLinks"));
    if (!links) return fail("Footer links are invalid.");
    if (links.some((l) => l.label && !validHref(l))) return fail("Footer links must start with / or https://");
    const footer = footerSchema.safeParse({
      description: String(formData.get("footerDescription") || ""),
      copyright: String(formData.get("copyright") || ""),
      links: links.filter((l) => l.label && l.href),
      showNewsletter: formData.get("showNewsletter") === "on",
    });
    const seo = seoSchema.safeParse({
      defaultTitle: String(formData.get("defaultTitle") || ""),
      titleTemplate: String(formData.get("titleTemplate") || "") || "%s — {site}",
      description: String(formData.get("seoDescription") || ""),
      keywords: String(formData.get("keywords") || ""),
      ogImageUrl: String(formData.get("ogImageUrl") || ""),
    });
    if (!footer.success || !seo.success) return fail("Some values are too long. Please shorten them.");
    if (!seo.data.titleTemplate.includes("%s")) return fail("The title template must include %s (the page title).", { titleTemplate: ["Must include %s"] });
    await upsertSettings({ footer: footer.data, seo: seo.data });
    invalidate(TAGS.settings, TAGS.social, TAGS.author);
    return ok("Footer & SEO saved.");
  });
}

export async function saveHomepageSettings(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("settings");
    const sections = parseJsonField(z.array(sectionSchema), formData.get("sections"));
    if (!sections) return fail("Section configuration is invalid.");
    const hero = heroSchema.safeParse({
      eyebrow: String(formData.get("eyebrow") || ""),
      heading: String(formData.get("heading") || "").trim(),
      description: String(formData.get("description") || ""),
      primaryButton: { label: String(formData.get("primaryLabel") || ""), href: String(formData.get("primaryHref") || "") },
      secondaryButton: { label: String(formData.get("secondaryLabel") || ""), href: String(formData.get("secondaryHref") || "") },
      portraitUrl: String(formData.get("portraitUrl") || ""),
      secondaryImageUrl: String(formData.get("secondaryImageUrl") || ""),
      visual: formData.get("visual") === "portrait" ? "portrait" : "book",
    });
    if (!hero.success) return fail("Some hero fields are too long.");
    if (!hero.data.heading) return fail("The hero heading is required.", { heading: ["Required"] });
    for (const b of [hero.data.primaryButton, hero.data.secondaryButton]) {
      if (b.label && !validHref(b)) return fail(`Button “${b.label}” needs a link starting with / or https://`);
    }
    await upsertSettings({ hero: hero.data, homepage: { sections: normalizeSections(sections) } });
    invalidate(TAGS.settings, TAGS.social, TAGS.author);
    return ok("Homepage saved.");
  });
}

export async function saveDesignSettings(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("settings");
    const raw = Object.fromEntries(formData.entries());
    const result = designSchema.safeParse({
      colors: {
        background: raw.background,
        backgroundAlt: raw.backgroundAlt,
        text: raw.text,
        textMuted: raw.textMuted,
        accent: raw.accent,
        border: raw.border,
        surface: raw.surface,
      },
      typography: raw.typography,
      baseFontSize: raw.baseFontSize,
      headingScale: raw.headingScale,
      buttonStyle: raw.buttonStyle,
      radius: raw.radius,
      headerLayout: raw.headerLayout,
      footerLayout: raw.footerLayout,
      motion: raw.motion,
    });
    if (!result.success) return fail(result.error.issues[0]?.message || "Invalid design settings.");
    await upsertSettings({ design: result.data });
    invalidate(TAGS.settings, TAGS.social, TAGS.author);
    return ok("Design updated.");
  });
}

export async function resetDesignSettings(): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("settings");
    await upsertSettings({ design: designSchema.parse({ colors: { ...COLOR_PRESETS.cream.colors } }) });
    invalidate(TAGS.settings, TAGS.social, TAGS.author);
    return ok("Design reset to the default cream theme.");
  });
}

export async function savePaymentSettings(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("settings");
    const result = paymentsSchema.safeParse({ provider: formData.get("provider") ?? undefined, manualInstructions: String(formData.get("manualInstructions") || "").trim() });
    if (!result.success) return fail("Invalid payment settings.");
    if (result.data.provider === "stripe" && !stripeConfigured()) return fail("Stripe keys are not configured on the server. Add STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET first.");
    if (!result.data.manualInstructions) return fail("Payment instructions are required.", { manualInstructions: ["Required"] });
    await upsertSettings({ payments: result.data });
    invalidate(TAGS.settings, TAGS.social, TAGS.author);
    return ok("Payment settings saved.");
  });
}

export async function saveSocialLinks(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("settings");
    const platforms = Object.values(SocialPlatform);
    const ops = [];
    for (const [index, platform] of platforms.entries()) {
      const url = String(formData.get(platform) || "").trim();
      if (url && !/^https:\/\/[^\s]+$/i.test(url)) return fail(`${platform} must be a full https:// URL.`, { [platform]: ["Use a full https:// URL"] });
      ops.push(
        url
          ? prisma.socialLink.upsert({ where: { platform }, create: { platform, url, sortOrder: index }, update: { url, sortOrder: index } })
          : prisma.socialLink.deleteMany({ where: { platform } }),
      );
    }
    await prisma.$transaction(ops);
    invalidate(TAGS.settings, TAGS.social, TAGS.author);
    return ok("Social links saved.");
  });
}

const authorSchema = z.object({
  name: requiredText(120, "Name"),
  tagline: optionalText(200),
  shortBio: optionalText(800),
  biography: z.string().max(100_000).optional(),
  personalStory: z.string().max(100_000).optional(),
  portraitUrl: urlOrPath,
});

export async function saveAuthorProfile(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("content");
    const { data, error } = parseForm(authorSchema, formData);
    if (error) return error;
    const achievements = parseJsonField(z.array(achievementSchema.partial({ year: true, description: true })).max(40), formData.get("achievements"));
    const publications = parseJsonField(z.array(publicationSchema.partial({ publisher: true, year: true, url: true })).max(40), formData.get("publications"));
    if (!achievements || !publications) return fail("Achievements or publications contain invalid values.");
    if (publications.some((p) => p.url && !/^https?:\/\//i.test(p.url))) return fail("Publication links must start with https://");

    const payload = {
      name: data.name,
      tagline: data.tagline,
      shortBio: data.shortBio,
      biography: data.biography ? sanitizeRichText(data.biography) : null,
      personalStory: data.personalStory ? sanitizeRichText(data.personalStory) : null,
      portraitUrl: data.portraitUrl || null,
      achievements: achievements.filter((a) => a.title),
      publications: publications.filter((p) => p.title),
    };
    const existing = (await prisma.author.findFirst({ where: { isPrimary: true } })) ?? (await prisma.author.findFirst());
    if (existing) await prisma.author.update({ where: { id: existing.id }, data: { ...payload, isPrimary: true } });
    else await prisma.author.create({ data: { ...payload, isPrimary: true } });
    invalidate(TAGS.settings, TAGS.social, TAGS.author);
    return ok("Author profile saved.");
  });
}
