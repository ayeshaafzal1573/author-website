import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SocialLinks } from "@/components/site/social-links";
import { Portrait } from "@/components/ui/media";
import { sanitizeRichText } from "@/lib/sanitize";
import { getPrimaryAuthor } from "@/lib/settings";
import { safeHref } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const author = await getPrimaryAuthor();
  return { alternates: { canonical: "/about" }, title: author ? `About ${author.name}` : "About", description: author?.shortBio || undefined };
}

export default async function AboutPage() {
  const author = await getPrimaryAuthor();
  if (!author) notFound();

  return (
    <>
      <section className="container-site grid gap-14 pb-20 pt-16 md:pt-24 lg:grid-cols-12 lg:gap-20">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <Portrait src={author.portraitUrl} name={author.name} priority sizes="(min-width: 1024px) 36vw, 100vw" className="aspect-[4/5]" />
            <SocialLinks withLabels className="mt-8 gap-x-7 gap-y-3" />
          </div>
        </div>
        <div className="lg:col-span-7">
          <p className="eyebrow mb-6">About</p>
          <h1 className="display-xl">{author.name}</h1>
          {author.tagline && <p className="mt-5 font-serif text-2xl italic text-muted">{author.tagline}</p>}
          {author.shortBio && <p className="mt-10 font-serif text-[1.45rem] leading-relaxed text-ink/90">{author.shortBio}</p>}
          {author.biography && <div className="prose prose-editorial mt-10" dangerouslySetInnerHTML={{ __html: sanitizeRichText(author.biography) }} />}
        </div>
      </section>

      {author.personalStory && (
        <section className="bg-canvas-alt">
          <div className="container-narrow py-20 md:py-28">
            <p className="eyebrow mb-6 text-center">A personal note</p>
            <div className="prose prose-editorial no-dropcap" dangerouslySetInnerHTML={{ __html: sanitizeRichText(author.personalStory) }} />
          </div>
        </section>
      )}

      {(author.achievements.length > 0 || author.publications.length > 0) && (
        <section className="container-site grid gap-16 py-20 md:py-28 lg:grid-cols-2 lg:gap-24">
          {author.achievements.length > 0 && (
            <div>
              <h2 className="display-md mb-10">Recognition</h2>
              <ol className="border-t border-line">
                {author.achievements.map((a, i) => (
                  <li key={i} className="grid grid-cols-[5rem_1fr] gap-6 border-b border-line py-6">
                    <span className="font-serif text-lg text-accent">{a.year}</span>
                    <div>
                      <p className="text-ink">{a.title}</p>
                      {a.description && <p className="mt-1 text-sm text-muted">{a.description}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {author.publications.length > 0 && (
            <div>
              <h2 className="display-md mb-10">Publications</h2>
              <ul className="border-t border-line">
                {author.publications.map((p, i) => (
                  <li key={i} className="flex items-baseline justify-between gap-6 border-b border-line py-6">
                    <div>
                      {p.url ? (
                        <a href={safeHref(p.url)} target="_blank" rel="noopener noreferrer" className="font-serif text-xl hover:text-accent">
                          {p.title}
                        </a>
                      ) : (
                        <p className="font-serif text-xl">{p.title}</p>
                      )}
                      {p.publisher && <p className="mt-1 text-sm text-muted">{p.publisher}</p>}
                    </div>
                    <span className="shrink-0 text-sm text-muted">{p.year}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="border-t border-line">
        <div className="container-site flex flex-col items-center gap-6 py-20 text-center">
          <p className="display-md max-w-xl">Would you like to get in touch?</p>
          <Link href="/contact" className="btn-secondary">
            Write to me
          </Link>
        </div>
      </section>
    </>
  );
}
