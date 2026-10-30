"use client";

import { saveFooterSeoSettings, saveGeneralSettings, saveHomepageSettings, savePaymentSettings, saveSocialLinks } from "@/actions/admin/settings";
import { ImageField } from "@/components/admin/image-field";
import { ListEditor } from "@/components/admin/list-editor";
import { SectionsEditor } from "@/components/admin/sections-editor";
import { ActionForm } from "@/components/ui/action-form";
import { Checkbox, TextArea, TextField } from "@/components/ui/field";
import { PLATFORM_LABELS } from "@/components/ui/icons";
import { SubmitButton } from "@/components/ui/submit-button";
import type { FooterSettings, HeroSettings, HomeSection, NavLink, SeoSettings } from "@/lib/settings-schema";
import type { SocialPlatform } from "@/generated/prisma/enums";

function FormCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-site border border-line bg-paper">
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-sm font-medium">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      <div className="space-y-5 p-5">{children}</div>
    </section>
  );
}

export type GeneralValues = {
  siteName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  showLocation: boolean;
  currency: string;
  shippingFee: number;
  navigation: NavLink[];
};

export function GeneralSettingsForm({ values }: { values: GeneralValues }) {
  return (
    <ActionForm action={saveGeneralSettings} className="space-y-6">
      <FormCard title="Identity">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Website name" name="siteName" defaultValue={values.siteName} required />
          <TextField label="Tagline" name="tagline" defaultValue={values.tagline} />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <ImageField name="logoUrl" label="Logo" defaultValue={values.logoUrl} aspect="aspect-[3/1]" hint="Optional. Without a logo, the website name is set in the heading font." />
          <ImageField name="faviconUrl" label="Favicon" defaultValue={values.faviconUrl} aspect="aspect-square w-24" hint="Square PNG or ICO, at least 48 × 48 px." />
        </div>
      </FormCard>
      <FormCard title="Header navigation" description="Links in the site header and footer.">
        <ListEditor name="navigation" initial={values.navigation} fields={[{ key: "label", label: "Label" }, { key: "href", label: "Link", placeholder: "/articles or https://…" }]} addLabel="Add link" max={10} />
      </FormCard>
      <FormCard title="Contact information" description="Shown on the contact page and footer.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Email" name="contactEmail" type="email" defaultValue={values.contactEmail} />
          <TextField label="Phone" name="contactPhone" defaultValue={values.contactPhone} />
          <TextArea label="Address / location" name="address" defaultValue={values.address} rows={2} className="sm:col-span-2" />
          <Checkbox label="Show location on contact page" name="showLocation" defaultChecked={values.showLocation} />
        </div>
      </FormCard>
      <FormCard title="Store">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Currency" name="currency" defaultValue={values.currency} maxLength={3} hint="ISO code, e.g. USD, GBP, EUR, PKR." required />
          <TextField label="Shipping fee per order" name="shippingFee" type="number" step="0.01" min={0} defaultValue={values.shippingFee} hint="0 for free shipping." />
        </div>
      </FormCard>
      <SubmitButton>Save settings</SubmitButton>
    </ActionForm>
  );
}

export function FooterSeoForm({ footer, seo }: { footer: FooterSettings; seo: SeoSettings }) {
  return (
    <ActionForm action={saveFooterSeoSettings} className="space-y-6">
      <FormCard title="Footer">
        <TextArea label="Footer description" name="footerDescription" defaultValue={footer.description} rows={2} hint="Defaults to the tagline." />
        <TextField label="Copyright line" name="copyright" defaultValue={footer.copyright} hint="Use {year} for the current year." />
        <div>
          <span className="field-label">Extra footer links</span>
          <ListEditor name="footerLinks" initial={footer.links} fields={[{ key: "label", label: "Label" }, { key: "href", label: "Link" }]} addLabel="Add link" max={12} />
        </div>
        <Checkbox label="Show newsletter signup in footer" name="showNewsletter" defaultChecked={footer.showNewsletter} />
      </FormCard>
      <FormCard title="SEO defaults" description="Used when a page has no specific SEO values.">
        <TextField label="Default page title" name="defaultTitle" defaultValue={seo.defaultTitle} hint="Home page and fallback title." />
        <TextField label="Title template" name="titleTemplate" defaultValue={seo.titleTemplate} hint="%s is the page title, {site} the website name." />
        <TextArea label="Meta description" name="seoDescription" defaultValue={seo.description} rows={2} />
        <TextField label="Keywords" name="keywords" defaultValue={seo.keywords} hint="Comma separated." />
        <ImageField name="ogImageUrl" label="Social share image" defaultValue={seo.ogImageUrl} aspect="aspect-[1200/630]" hint="1200 × 630 px, used when links are shared." />
      </FormCard>
      <SubmitButton>Save footer & SEO</SubmitButton>
    </ActionForm>
  );
}

export function HomepageForm({ hero, sections }: { hero: HeroSettings; sections: HomeSection[] }) {
  return (
    <ActionForm action={saveHomepageSettings} className="space-y-6">
      <FormCard title="Hero" description="The first thing visitors see.">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="field-label">Hero visual</legend>
          <label className="flex gap-3 border border-line p-4 text-sm">
            <input type="radio" name="visual" value="book" defaultChecked={hero.visual === "book"} className="mt-1 accent-[var(--c-accent)]" />
            <span>
              <span className="block font-medium">Opening book (animated)</span>
              <span className="block text-xs text-muted">The featured book glides across and opens as visitors scroll.</span>
            </span>
          </label>
          <label className="flex gap-3 border border-line p-4 text-sm">
            <input type="radio" name="visual" value="portrait" defaultChecked={hero.visual === "portrait"} className="mt-1 accent-[var(--c-accent)]" />
            <span>
              <span className="block font-medium">Author portrait</span>
              <span className="block text-xs text-muted">Classic editorial layout with the portrait images below.</span>
            </span>
          </label>
        </fieldset>
        <TextField label="Eyebrow" name="eyebrow" defaultValue={hero.eyebrow} placeholder="Novelist & essayist" />
        <TextArea label="Headline" name="heading" defaultValue={hero.heading} rows={2} required />
        <TextArea label="Introduction" name="description" defaultValue={hero.description} rows={3} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Primary button label" name="primaryLabel" defaultValue={hero.primaryButton.label} />
          <TextField label="Primary button link" name="primaryHref" defaultValue={hero.primaryButton.href} />
          <TextField label="Secondary button label" name="secondaryLabel" defaultValue={hero.secondaryButton.label} hint="Leave empty to hide." />
          <TextField label="Secondary button link" name="secondaryHref" defaultValue={hero.secondaryButton.href} />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <ImageField name="portraitUrl" label="Hero portrait" defaultValue={hero.portraitUrl} aspect="aspect-[4/5]" hint="Falls back to the author portrait." />
          <ImageField name="secondaryImageUrl" label="Accent image (optional)" defaultValue={hero.secondaryImageUrl} aspect="aspect-square" hint="A small overlapping image, e.g. a book or desk detail." />
        </div>
      </FormCard>
      <FormCard title="Sections" description="Choose which sections appear on the homepage, their order, and their headings.">
        <SectionsEditor name="sections" initial={sections} />
      </FormCard>
      <SubmitButton>Save homepage</SubmitButton>
    </ActionForm>
  );
}

export function SocialForm({ values }: { values: Record<SocialPlatform, string> }) {
  return (
    <ActionForm action={saveSocialLinks} className="space-y-6">
      <FormCard title="Profiles" description="Only platforms with a URL are shown on the website.">
        <div className="grid gap-5 sm:grid-cols-2">
          {(Object.keys(values) as SocialPlatform[]).map((p) => (
            <TextField key={p} label={PLATFORM_LABELS[p]} name={p} type="url" defaultValue={values[p]} placeholder="https://" />
          ))}
        </div>
      </FormCard>
      <SubmitButton>Save social links</SubmitButton>
    </ActionForm>
  );
}

export function PaymentSettingsForm({ provider, instructions, stripeReady }: { provider: "manual" | "stripe"; instructions: string; stripeReady: boolean }) {
  return (
    <ActionForm action={savePaymentSettings} className="space-y-6">
      <FormCard title="Membership payment provider">
        <fieldset className="space-y-3">
          <legend className="sr-only">Provider</legend>
          <label className="flex gap-3 border border-line p-4">
            <input type="radio" name="provider" value="manual" defaultChecked={provider === "manual"} className="mt-1 accent-[var(--c-accent)]" />
            <span>
              <span className="block text-sm font-medium">Manual verification (bank transfer)</span>
              <span className="block text-xs text-muted">Members submit a transfer reference; an admin verifies it in Payments. Renewals are manual — members renew from their account.</span>
            </span>
          </label>
          <label className={`flex gap-3 border border-line p-4 ${stripeReady ? "" : "opacity-60"}`}>
            <input type="radio" name="provider" value="stripe" defaultChecked={provider === "stripe"} disabled={!stripeReady} className="mt-1 accent-[var(--c-accent)]" />
            <span>
              <span className="block text-sm font-medium">Stripe (automatic recurring billing)</span>
              <span className="block text-xs text-muted">
                {stripeReady ? "Cards are charged automatically each period via Stripe Checkout & webhooks." : "Unavailable: set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET on the server, then restart."}
              </span>
            </span>
          </label>
        </fieldset>
      </FormCard>
      <FormCard title="Manual payment instructions" description="Shown to members when paying by transfer. Include bank name, account title, account number / IBAN.">
        <TextArea label="Instructions" name="manualInstructions" defaultValue={instructions} rows={6} required />
      </FormCard>
      <SubmitButton>Save payment settings</SubmitButton>
    </ActionForm>
  );
}
