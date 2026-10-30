/**
 * Seeds the database with an admin account, default settings and sample content.
 * Safe to run more than once: existing records (matched by slug/email) are left untouched.
 * All sample content is editable or deletable from the admin panel.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const p = (...paras: string[]) => paras.map((t) => (t.startsWith("<") ? t : `<p>${t}</p>`)).join("");
const days = (n: number) => new Date(Date.now() + n * 86_400_000);

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (await prisma.adminUser.count()) return console.log("• Admin users exist — skipped");
  if (!email || password.length < 10) {
    console.warn("! ADMIN_EMAIL / ADMIN_PASSWORD (10+ chars) not set — no admin created. Run `npm run admin:create` later.");
    return;
  }
  await prisma.adminUser.create({ data: { email, name: process.env.ADMIN_NAME || "Site Owner", role: "OWNER", passwordHash: await bcrypt.hash(password, 12) } });
  console.log(`✓ Owner admin created: ${email}`);
}

async function seedSettings() {
  if (await prisma.websiteSettings.findUnique({ where: { id: 1 } })) return console.log("• Settings exist — skipped");
  await prisma.websiteSettings.create({
    data: {
      id: 1,
      siteName: "Amelia Hart",
      tagline: "Novelist & essayist writing about memory, place and the quiet lives of objects.",
      contactEmail: "hello@example.com",
      address: "Studio 4, The Old Print Works\nEdinburgh",
      showLocation: true,
      currency: "USD",
      shippingFee: 4.5,
      hero: {
        eyebrow: "Novelist · Essayist",
        heading: "Stories written slowly, for readers who linger.",
        description: "Essays on memory, landscape and the books that shape us — alongside three novels and a monthly letter from the writing desk.",
        primaryButton: { label: "Read the journal", href: "/articles" },
        secondaryButton: { label: "Explore the books", href: "/books" },
        portraitUrl: "",
        secondaryImageUrl: "",
      },
      footer: { description: "", copyright: "© {year} Amelia Hart. All rights reserved.", links: [{ label: "Membership", href: "/membership" }, { label: "My account", href: "/account" }], showNewsletter: true },
      seo: { defaultTitle: "Amelia Hart — Novelist & Essayist", titleTemplate: "%s — {site}", description: "The official website of novelist and essayist Amelia Hart: essays, books and a monthly letter.", keywords: "author, novelist, essays, books", ogImageUrl: "" },
      payments: {
        provider: "manual",
        manualInstructions: "Bank: Example Bank\nAccount title: Amelia Hart Studio\nAccount number / IBAN: GB00 EXAM 0000 0000 0000 00\n\nUse your email address as the payment reference, then enter the bank's transaction ID below.",
      },
    },
  });
  console.log("✓ Website settings");
}

async function seedAuthor() {
  const existing = await prisma.author.findFirst({ where: { isPrimary: true } });
  if (existing) return existing;
  const author = await prisma.author.create({
    data: {
      isPrimary: true,
      name: "Amelia Hart",
      tagline: "Novelist & essayist",
      shortBio: "Amelia Hart is the author of three novels and a collection of essays. Her work has been translated into eleven languages. She lives by the sea with too many books and a patient dog.",
      biography: p(
        "Amelia Hart grew up in a house at the edge of a tidal estuary, where the light changed every hour and the shelves were full of other people’s books. She began writing in notebooks at nine and has not stopped since.",
        "After a decade working in independent publishing, she published her first novel, <em>The Salt Archive</em>, which was shortlisted for the Northern Fiction Prize. Two further novels and a collection of essays followed.",
        "Her essays have appeared in literary journals and magazines on both sides of the Atlantic. She teaches occasional workshops on the craft of the personal essay.",
      ),
      personalStory: p(
        "I write slowly. Most of my books begin as a single image that refuses to leave — a coat left on a chair, a lighthouse switched off for good. I follow those images for years before I understand what they are asking.",
        "This website is where I share that process: essays, reading notes, and the occasional letter from the desk. Thank you for being here.",
      ),
      achievements: [
        { year: "2024", title: "Northern Fiction Prize — Shortlist", description: "For The Salt Archive" },
        { year: "2022", title: "Essayist of the Year", description: "Independent Booksellers’ Awards" },
        { year: "2019", title: "Writer in Residence", description: "The Lighthouse Trust" },
      ],
      publications: [
        { title: "The Salt Archive", publisher: "Harbour Press", year: "2024", url: "" },
        { title: "Small Weathers: Essays", publisher: "Harbour Press", year: "2022", url: "" },
        { title: "The Glasshouse Year", publisher: "Fieldnote Books", year: "2019", url: "" },
      ],
    },
  });
  console.log("✓ Author profile");
  return author;
}

async function seedTaxonomy() {
  const cats = [
    { name: "Essays", slug: "essays", sortOrder: 0 },
    { name: "On Writing", slug: "on-writing", sortOrder: 1 },
    { name: "Reading Notes", slug: "reading-notes", sortOrder: 2 },
    { name: "Letters", slug: "letters", sortOrder: 3 },
  ];
  for (const c of cats) await prisma.articleCategory.upsert({ where: { slug: c.slug }, create: c, update: {} });
  console.log("✓ Categories");
}

async function seedArticles(authorId: string) {
  const cat = async (slug: string) => (await prisma.articleCategory.findUniqueOrThrow({ where: { slug } })).id;
  const articles = [
    {
      title: "The Quiet Hours Before Dawn",
      slug: "the-quiet-hours-before-dawn",
      excerpt: "On writing in the dark, and why the best sentences arrive before the world wakes up.",
      category: "on-writing",
      tags: ["craft", "routine"],
      featured: true,
      visibility: "FREE" as const,
      publishedAt: days(-3),
      content: p(
        "For eleven years I have woken at five. Not out of discipline — I am not a disciplined person — but because the hours before dawn are the only ones that do not yet belong to anyone.",
        "In those hours the house is a different shape. The kettle is louder. The page is more forgiving. Sentences arrive that would never survive the scrutiny of noon.",
        "<h2>A room without urgency</h2>",
        "What I love about the early morning is not productivity but its absence. Nothing is expected of me yet. The emails are asleep. The day has not begun its argument.",
        "<blockquote><p>The page is more patient before breakfast.</p></blockquote>",
        "I have tried to explain this to friends who are not writers and found myself sounding mystical. It is simpler than that: I am more honest when I am tired, and less able to perform.",
      ),
    },
    {
      title: "Notes on a Lighthouse, Switched Off",
      slug: "notes-on-a-lighthouse-switched-off",
      excerpt: "What remains when a light that guided ships for a century goes dark.",
      category: "essays",
      tags: ["place", "memory"],
      featured: true,
      visibility: "FREE" as const,
      publishedAt: days(-12),
      content: p(
        "The lighthouse on the point was decommissioned the spring I turned forty. There was no ceremony. A man from the authority came, climbed the stairs, and turned a key.",
        "I had grown up with its rhythm — three white flashes every fifteen seconds — the way some people grow up with church bells. When it stopped, the night seemed louder.",
        "<h2>The architecture of absence</h2>",
        "There is a particular grief reserved for things that kept working faithfully until they were no longer needed. The lighthouse did not fail. We simply stopped needing to be warned.",
      ),
    },
    {
      title: "Reading Slowly: A Winter Shelf",
      slug: "reading-slowly-a-winter-shelf",
      excerpt: "Six books for long evenings, chosen for their patience rather than their plots.",
      category: "reading-notes",
      tags: ["reading", "recommendations"],
      featured: true,
      visibility: "FREE" as const,
      publishedAt: days(-20),
      content: p(
        "Every winter I choose a shelf of books to read slowly — a chapter a night, sometimes less. These are not books to race through. They reward attention the way a fire rewards tending.",
        "<ul><li>A novel told entirely in letters between two estranged sisters.</li><li>A field guide to the clouds, written by someone who loved them.</li><li>A memoir of a year spent restoring a walled garden.</li></ul>",
        "What these books share is a refusal to hurry. They trust the reader to stay.",
      ),
    },
    {
      title: "The Drafts I Didn’t Keep",
      slug: "the-drafts-i-didnt-keep",
      excerpt: "A members-only look at the four abandoned openings of my new novel.",
      category: "on-writing",
      tags: ["craft", "process"],
      featured: true,
      visibility: "MEMBERS" as const,
      publishedAt: days(-6),
      content: p(
        "Every book I have written has a graveyard. For the new novel, it holds four openings, each of them once certain it was the right one.",
        "<h2>Opening one: the train</h2>",
        "The first version began on a night train to the north. It was atmospheric and entirely wrong — the book does not want to be about leaving, it wants to be about staying.",
        "<h2>Opening two: the inventory</h2>",
        "The second opened with a list of objects found in a dead woman’s coat. I loved it. My editor, gently, did not.",
        "I am sharing these here because members have asked how a book finds its first line. The honest answer: by failing to find it, several times, in public with yourself.",
      ),
    },
    {
      title: "Letter from the Desk: October",
      slug: "letter-from-the-desk-october",
      excerpt: "Autumn light, a finished second draft, and what I am reading this month.",
      category: "letters",
      tags: ["letters"],
      featured: false,
      visibility: "MEMBERS" as const,
      publishedAt: days(-1),
      content: p(
        "Dear reader — the second draft is finished. I printed it out, all four hundred pages, and carried it to the kitchen table like something newborn.",
        "This month I have been reading poetry in the mornings and nothing at all in the evenings, which is its own kind of rest.",
        "Thank you, as always, for supporting this work. Your membership is what makes the slow pace possible.",
      ),
    },
    {
      title: "In Praise of Marginalia",
      slug: "in-praise-of-marginalia",
      excerpt: "The conversations we have with books in pencil, and the strangers who find them later.",
      category: "essays",
      tags: ["reading", "memory"],
      featured: false,
      visibility: "FREE" as const,
      publishedAt: days(-30),
      content: p(
        "The best second-hand book I ever bought had someone else’s handwriting in it. Small, careful pencil, mostly question marks — and once, beside a sentence about grief, a single word: <em>yes</em>.",
        "I think about that reader often. We will never meet, but we agreed about one sentence, decades apart.",
      ),
    },
    {
      title: "On Revision, and Other Small Mercies",
      slug: "on-revision-and-other-small-mercies",
      excerpt: "Scheduled sample: this essay publishes itself automatically next week.",
      category: "on-writing",
      tags: ["craft"],
      featured: false,
      visibility: "FREE" as const,
      publishedAt: days(7),
      status: "SCHEDULED" as const,
      content: p("Revision is where a book learns what it is. This sample article is scheduled — it will appear on the site automatically once its publish date passes."),
    },
    {
      title: "Untitled Draft: The Glasshouse",
      slug: "untitled-draft-the-glasshouse",
      excerpt: "A draft that is not yet visible on the public site.",
      category: "essays",
      tags: [],
      featured: false,
      visibility: "FREE" as const,
      publishedAt: null,
      status: "DRAFT" as const,
      content: p("This is a sample draft. Drafts are only visible to signed-in admins via the preview link."),
    },
  ];

  for (const a of articles) {
    if (await prisma.article.findUnique({ where: { slug: a.slug } })) continue;
    const words = a.content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    await prisma.article.create({
      data: {
        title: a.title,
        slug: a.slug,
        excerpt: a.excerpt,
        content: a.content,
        status: "status" in a ? a.status : "PUBLISHED",
        visibility: a.visibility,
        featured: a.featured,
        publishedAt: a.publishedAt,
        readingTime: Math.max(1, Math.round(words / 220)),
        authorId,
        categoryId: await cat(a.category),
        tags: { connectOrCreate: a.tags.map((t) => ({ where: { slug: t }, create: { name: t.charAt(0).toUpperCase() + t.slice(1), slug: t } })) },
      },
    });
  }
  console.log("✓ Articles");
}

async function seedBooks(authorId: string) {
  const books = [
    {
      title: "The Salt Archive",
      slug: "the-salt-archive",
      subtitle: "A novel",
      shortDescription: "A conservator returns to her childhood town to catalogue a drowned village’s belongings — and finds her own family’s history among them.",
      description: p(
        "When the sea wall fails at Marrow Point, the contents of a dozen houses wash into the estuary. Iris Calder, a museum conservator, is hired to catalogue what the tide gives back.",
        "Among the coats, clocks and photographs she finds a letter in her mother’s handwriting — addressed to a man Iris has never heard of.",
        "<blockquote><p>“A luminous, patient novel about what we keep, and what keeps us.”</p></blockquote>",
      ),
      insideText:
        "The sea wall at Marrow Point failed on the last night of October, and by morning the estuary was full of other people’s lives.\n\nCoats drifted past the jetty like slow, drowned birds. A clock surfaced, stopped at twenty past four. Somebody’s wedding album opened and closed with the tide, as if it were trying to remember a name.\n\nIris Calder arrived three days later with a van full of acid-free boxes and the particular calm of a person who catalogues grief for a living.\n\nShe did not expect to find her mother’s handwriting among the wreckage.",
      price: 24,
      compareAtPrice: null,
      stock: 42,
      featured: true,
      format: "Hardcover",
      pages: 368,
      publisher: "Harbour Press",
      isbn: "978-0-00-000001-1",
      publishedDate: new Date("2024-03-14"),
      sortOrder: 0,
    },
    {
      title: "Small Weathers",
      slug: "small-weathers",
      subtitle: "Essays",
      shortDescription: "Twenty essays on weather, memory and attention — on noticing the small changes that make up a life.",
      description: p("Collected essays written over a decade, moving from tide tables to grief, from second-hand bookshops to the last working lighthouse on the coast."),
      price: 18,
      compareAtPrice: 22,
      stock: 4,
      featured: true,
      format: "Paperback",
      pages: 240,
      publisher: "Harbour Press",
      isbn: "978-0-00-000002-8",
      publishedDate: new Date("2022-09-01"),
      sortOrder: 1,
    },
    {
      title: "The Glasshouse Year",
      slug: "the-glasshouse-year",
      subtitle: "A novel",
      shortDescription: "Two estranged sisters spend a year restoring their late father’s Victorian glasshouse.",
      description: p("A tender, funny novel about inheritance, siblings and the things that only grow under glass."),
      price: 16,
      compareAtPrice: null,
      stock: 25,
      featured: false,
      format: "Paperback",
      pages: 312,
      publisher: "Fieldnote Books",
      isbn: "978-0-00-000003-5",
      publishedDate: new Date("2019-05-20"),
      sortOrder: 2,
    },
    {
      title: "Tidewater",
      slug: "tidewater",
      subtitle: "A novella — signed limited edition",
      shortDescription: "A signed, numbered edition of 200 copies. Currently sold out — a reprint is planned.",
      description: p("A short, haunting novella about a ferryman and the last crossing before the bridge opens."),
      price: 35,
      compareAtPrice: null,
      stock: 0,
      featured: false,
      format: "Clothbound, signed",
      pages: 128,
      publisher: "Harbour Press",
      isbn: null,
      publishedDate: new Date("2025-11-01"),
      sortOrder: 3,
    },
  ];
  for (const b of books) {
    if (await prisma.book.findUnique({ where: { slug: b.slug } })) continue;
    await prisma.book.create({ data: { ...b, authorId } });
  }
  console.log("✓ Books");
}

async function seedPlans() {
  const plans = [
    { name: "Monthly Member", slug: "monthly", interval: "MONTH" as const, price: 6, sortOrder: 0, highlighted: false, description: "Flexible support, month to month.", features: ["Every members-only essay", "The full archive", "Monthly letter from the desk", "Cancel any time"] },
    { name: "Yearly Member", slug: "yearly", interval: "YEAR" as const, price: 60, sortOrder: 1, highlighted: true, description: "Two months free, and a signed bookplate.", features: ["Everything in Monthly", "Two months free", "Signed bookplate by post", "Early access to new books"] },
  ];
  for (const plan of plans) await prisma.membershipPlan.upsert({ where: { slug: plan.slug }, create: plan, update: {} });
  console.log("✓ Membership plans");
}

async function seedSocial() {
  if (await prisma.socialLink.count()) return;
  await prisma.socialLink.createMany({
    data: [
      { platform: "INSTAGRAM", url: "https://www.instagram.com/", sortOrder: 0 },
      { platform: "LINKEDIN", url: "https://www.linkedin.com/", sortOrder: 2 },
      { platform: "X", url: "https://x.com/", sortOrder: 4 },
    ],
  });
  console.log("✓ Sample social links (replace in Admin → Social media)");
}

async function seedSubscribers() {
  if (await prisma.subscriber.count()) return;
  await prisma.subscriber.createMany({
    data: ["reader.one@example.com", "reader.two@example.com"].map((email) => ({ email, source: "seed", unsubscribeToken: randomBytes(18).toString("base64url") })),
  });
  console.log("✓ Sample subscribers");
}

async function main() {
  await seedAdmin();
  await seedSettings();
  const author = await seedAuthor();
  await seedTaxonomy();
  await seedArticles(author.id);
  await seedBooks(author.id);
  await seedPlans();
  await seedSocial();
  await seedSubscribers();
  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
