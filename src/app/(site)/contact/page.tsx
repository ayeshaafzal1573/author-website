import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";
import { PageHeader } from "@/components/site/page-header";
import { SocialLinks } from "@/components/site/social-links";
import { getSettings, getSocialLinks } from "@/lib/settings";

export const metadata: Metadata = { alternates: { canonical: "/contact" }, title: "Contact", description: "Get in touch." };

export default async function ContactPage() {
  const [settings, social] = await Promise.all([getSettings(), getSocialLinks()]);
  return (
    <>
      <PageHeader eyebrow="Contact" title="Write to me" description="For readers, booksellers, event organisers and the press — I read every message." />
      <div className="container-site grid gap-16 pb-24 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm />
        </div>
        <aside className="space-y-10 border-t border-line pt-10 lg:col-span-4 lg:col-start-9 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
          {settings.contactEmail && (
            <div>
              <p className="field-label">Email</p>
              <a href={`mailto:${settings.contactEmail}`} className="break-all font-serif text-xl hover:text-accent">
                {settings.contactEmail}
              </a>
            </div>
          )}
          {settings.contactPhone && (
            <div>
              <p className="field-label">Phone</p>
              <a href={`tel:${settings.contactPhone.replace(/\s/g, "")}`} className="font-serif text-xl hover:text-accent">
                {settings.contactPhone}
              </a>
            </div>
          )}
          {settings.showLocation && settings.address && (
            <div>
              <p className="field-label">Studio</p>
              <p className="whitespace-pre-line text-ink/85">{settings.address}</p>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs uppercase tracking-[0.16em] text-muted hover:text-ink">
                View on map →
              </a>
            </div>
          )}
          {social.length > 0 && (
            <div>
              <p className="field-label mb-4">Elsewhere</p>
              <SocialLinks withLabels className="flex-col items-start gap-3" />
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
