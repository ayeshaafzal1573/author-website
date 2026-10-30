import { z } from "zod";

/*
 * Shape + defaults for the JSON groups stored on WebsiteSettings.
 * Shared by the server (parsing) and the admin forms (rendering defaults).
 */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour, e.g. #A58B68");

export const linkSchema = z.object({
  label: z.string().trim().max(60),
  href: z.string().trim().max(500),
});
export type NavLink = z.infer<typeof linkSchema>;

export const navigationSchema = z.array(linkSchema).max(10);
export const DEFAULT_NAVIGATION: NavLink[] = [
  { label: "Journal", href: "/articles" },
  { label: "Books", href: "/books" },
  { label: "Membership", href: "/membership" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const heroSchema = z.object({
  eyebrow: z.string().max(120).default(""),
  heading: z.string().max(200).default("Stories written slowly, for readers who linger."),
  description: z.string().max(600).default(""),
  primaryButton: linkSchema.default({ label: "Read the journal", href: "/articles" }),
  secondaryButton: linkSchema.default({ label: "Explore the books", href: "/books" }),
  portraitUrl: z.string().max(500).default(""),
  secondaryImageUrl: z.string().max(500).default(""),
  /** "book": the featured book travels across the screen and opens on scroll. "portrait": classic author portrait. */
  visual: z.enum(["book", "portrait"]).default("book"),
});
export type HeroSettings = z.infer<typeof heroSchema>;

export const SECTION_KEYS = [
  "hero",
  "featuredArticles",
  "latestArticles",
  "featuredBook",
  "bookCarousel",
  "authorIntro",
  "newsletter",
  "membership",
  "social",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  hero: "Hero",
  featuredArticles: "Featured articles",
  latestArticles: "Latest articles",
  featuredBook: "Featured book",
  bookCarousel: "Book carousel",
  authorIntro: "Author introduction",
  newsletter: "Newsletter signup",
  membership: "Membership promotion",
  social: "Social links",
};

const SECTION_DEFAULTS: Record<SectionKey, { eyebrow: string; title: string; subtitle: string }> = {
  hero: { eyebrow: "", title: "", subtitle: "" },
  featuredArticles: { eyebrow: "Selected", title: "Featured essays", subtitle: "" },
  latestArticles: { eyebrow: "The Journal", title: "Latest writing", subtitle: "" },
  featuredBook: { eyebrow: "New release", title: "", subtitle: "" },
  bookCarousel: { eyebrow: "Bookshelf", title: "The books", subtitle: "" },
  authorIntro: { eyebrow: "About the author", title: "", subtitle: "" },
  newsletter: {
    eyebrow: "Letters",
    title: "A quiet letter, once a month",
    subtitle: "New essays, reading notes and book news — delivered to your inbox. No noise.",
  },
  membership: {
    eyebrow: "Membership",
    title: "Become a member",
    subtitle: "Support independent writing and unlock every essay in the archive.",
  },
  social: { eyebrow: "Elsewhere", title: "Follow along", subtitle: "" },
};

export const sectionSchema = z.object({
  key: z.enum(SECTION_KEYS),
  visible: z.boolean().default(true),
  eyebrow: z.string().max(80).default(""),
  title: z.string().max(160).default(""),
  subtitle: z.string().max(400).default(""),
});
export type HomeSection = z.infer<typeof sectionSchema>;

export const homepageSchema = z.object({ sections: z.array(sectionSchema).default([]) });

/** Guarantees every known section appears exactly once, keeping stored order first. */
export function normalizeSections(sections: HomeSection[]): HomeSection[] {
  const seen = new Set<SectionKey>();
  const result: HomeSection[] = [];
  for (const section of sections) {
    if (seen.has(section.key)) continue;
    seen.add(section.key);
    result.push(section);
  }
  for (const key of SECTION_KEYS) {
    if (!seen.has(key)) result.push({ key, visible: true, ...SECTION_DEFAULTS[key] });
  }
  return result;
}

export const footerSchema = z.object({
  description: z.string().max(500).default(""),
  copyright: z.string().max(200).default(""),
  links: z.array(linkSchema).max(12).default([]),
  showNewsletter: z.boolean().default(true),
});
export type FooterSettings = z.infer<typeof footerSchema>;

export const seoSchema = z.object({
  defaultTitle: z.string().max(120).default(""),
  titleTemplate: z.string().max(120).default("%s — {site}"),
  description: z.string().max(320).default(""),
  keywords: z.string().max(400).default(""),
  ogImageUrl: z.string().max(500).default(""),
});
export type SeoSettings = z.infer<typeof seoSchema>;

export const TYPOGRAPHY_PRESETS = {
  "playfair-dm": { label: "Playfair Display + DM Sans", heading: "--font-playfair", body: "--font-dm" },
  "cormorant-inter": { label: "Cormorant Garamond + Inter", heading: "--font-cormorant", body: "--font-inter" },
  "cormorant-dm": { label: "Cormorant Garamond + DM Sans", heading: "--font-cormorant", body: "--font-dm" },
  "libre-inter": { label: "Libre Caslon + Inter", heading: "--font-libre", body: "--font-inter" },
} as const;
export type TypographyPreset = keyof typeof TYPOGRAPHY_PRESETS;

export const COLOR_PRESETS = {
  cream: {
    label: "Cream (default)",
    colors: { background: "#F8F5EF", backgroundAlt: "#F0EBE1", text: "#292820", textMuted: "#777267", accent: "#A58B68", border: "#E5DED2", surface: "#FFFFFF" },
  },
  ivory: {
    label: "Ivory & Ink",
    colors: { background: "#FAF8F3", backgroundAlt: "#F1EEE6", text: "#1F2125", textMuted: "#6C6F75", accent: "#8A7350", border: "#E4E0D6", surface: "#FFFFFF" },
  },
  sand: {
    label: "Sand & Olive",
    colors: { background: "#F5F1E8", backgroundAlt: "#ECE6D8", text: "#2B2C22", textMuted: "#74725F", accent: "#7D7A4E", border: "#E0D9C8", surface: "#FFFFFF" },
  },
  parchment: {
    label: "Parchment & Claret",
    colors: { background: "#F7F2EC", backgroundAlt: "#EFE6DC", text: "#2A2220", textMuted: "#7A6E68", accent: "#8C4A43", border: "#E6DAD0", surface: "#FFFFFF" },
  },
} as const;

export const designSchema = z.object({
  colors: z
    .object({
      background: hex,
      backgroundAlt: hex,
      text: hex,
      textMuted: hex,
      accent: hex,
      border: hex,
      surface: hex,
    })
    .default({ ...COLOR_PRESETS.cream.colors }),
  typography: z.enum(Object.keys(TYPOGRAPHY_PRESETS) as [TypographyPreset, ...TypographyPreset[]]).default("playfair-dm"),
  baseFontSize: z.coerce.number().int().min(15).max(18).default(16),
  headingScale: z.enum(["compact", "default", "dramatic"]).default("default"),
  buttonStyle: z.enum(["solid", "outline", "underline"]).default("solid"),
  radius: z.enum(["none", "subtle", "soft", "round"]).default("soft"),
  headerLayout: z.enum(["classic", "centered"]).default("classic"),
  footerLayout: z.enum(["columns", "minimal"]).default("columns"),
  /** full = reveals + parallax + scroll-driven book; subtle = reveals only; off = no motion. */
  motion: z.enum(["full", "subtle", "off"]).default("full"),
});
export type DesignSettings = z.infer<typeof designSchema>;

export const paymentsSchema = z.object({
  provider: z.enum(["manual", "stripe"]).default("manual"),
  manualInstructions: z
    .string()
    .max(2000)
    .default("Transfer the membership fee to our bank account and enter the transaction reference below. Your membership is activated once the payment is verified."),
});
export type PaymentSettings = z.infer<typeof paymentsSchema>;

export const achievementSchema = z.object({
  year: z.string().max(20).default(""),
  title: z.string().max(200),
  description: z.string().max(500).default(""),
});
export const publicationSchema = z.object({
  title: z.string().max(200),
  publisher: z.string().max(200).default(""),
  year: z.string().max(20).default(""),
  url: z.string().max(500).default(""),
});
export type Achievement = z.infer<typeof achievementSchema>;
export type Publication = z.infer<typeof publicationSchema>;

export function parseJson<T extends z.ZodType>(schema: T, value: unknown, fallback: unknown = {}): z.infer<T> {
  const parsed = schema.safeParse(value ?? fallback);
  if (parsed.success) return parsed.data;
  const recovered = schema.safeParse(fallback);
  if (recovered.success) return recovered.data;
  return schema.parse(Array.isArray(fallback) ? [] : {});
}
