"use client";

import { saveBook } from "@/actions/admin/books";
import { GalleryEditor } from "@/components/admin/gallery-editor";
import { ImageField } from "@/components/admin/image-field";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { ActionForm } from "@/components/ui/action-form";
import { Checkbox, TextArea, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export type BookFormValues = {
  id?: string;
  title: string;
  slug: string;
  subtitle: string;
  shortDescription: string;
  description: string;
  insideText: string;
  coverImageUrl: string;
  price: string;
  compareAtPrice: string;
  stock: number;
  purchasable: boolean;
  isPublished: boolean;
  featured: boolean;
  format: string;
  pages: string;
  isbn: string;
  publisher: string;
  publishedDate: string;
  sortOrder: number;
  seoTitle: string;
  seoDescription: string;
  gallery: Array<{ url: string; alt: string }>;
};

export function BookForm({ values, currency }: { values: BookFormValues; currency: string }) {
  return (
    <ActionForm action={saveBook.bind(null, values.id ?? null)} className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Title" name="title" defaultValue={values.title} required className="sm:col-span-2" />
          <TextField label="Subtitle" name="subtitle" defaultValue={values.subtitle} className="sm:col-span-2" />
        </div>
        <TextArea label="Short description" name="shortDescription" defaultValue={values.shortDescription} rows={3} hint="One or two sentences for cards and the top of the book page." />
        <TextArea
          label="Preview pages (inside the 3D book)"
          name="insideText"
          defaultValue={values.insideText}
          rows={8}
          hint="The opening of the book, shown when readers open the 3D book. Leave a blank line between pages. Wrap words in *asterisks* for italics."
        />
        <div>
          <span className="field-label">Full description</span>
          <RichTextEditor name="description" defaultValue={values.description} placeholder="Describe the book…" minimal />
        </div>
        <div className="rounded-site border border-line bg-paper p-5">
          <p className="mb-4 text-sm font-medium">Details</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Format" name="format" defaultValue={values.format} placeholder="Hardcover" />
            <TextField label="Pages" name="pages" type="number" min={0} defaultValue={values.pages} />
            <TextField label="Publisher" name="publisher" defaultValue={values.publisher} />
            <TextField label="ISBN" name="isbn" defaultValue={values.isbn} />
            <TextField label="Publication date" name="publishedDate" type="date" defaultValue={values.publishedDate} />
            <TextField label="Display order" name="sortOrder" type="number" min={0} defaultValue={values.sortOrder} hint="Lower numbers appear first." />
          </div>
        </div>
        <details className="rounded-site border border-line bg-paper p-5" open={Boolean(values.seoTitle || values.seoDescription)}>
          <summary className="cursor-pointer text-sm font-medium">SEO & URL</summary>
          <div className="mt-5 space-y-5">
            <TextField label="URL slug" name="slug" defaultValue={values.slug} hint="Leave empty to generate from the title." />
            <TextField label="SEO title" name="seoTitle" defaultValue={values.seoTitle} />
            <TextArea label="SEO description" name="seoDescription" defaultValue={values.seoDescription} rows={2} />
          </div>
        </details>
      </div>

      <aside className="space-y-6">
        <div className="space-y-5 rounded-site border border-line bg-paper p-5">
          <TextField label={`Price (${currency})`} name="price" type="number" step="0.01" min={0} defaultValue={values.price} required />
          <TextField label="Compare-at price" name="compareAtPrice" type="number" step="0.01" min={0} defaultValue={values.compareAtPrice} hint="Optional original price, shown struck through." />
          <TextField label="Stock quantity" name="stock" type="number" min={0} defaultValue={values.stock} required />
          <Checkbox label="Published" name="isPublished" defaultChecked={values.isPublished} hint="Visible on the website." />
          <Checkbox label="Purchases enabled" name="purchasable" defaultChecked={values.purchasable} hint="Show the Buy Now button." />
          <Checkbox label="Featured" name="featured" defaultChecked={values.featured} hint="Homepage feature and carousel priority." />
          <SubmitButton className="btn-primary w-full">Save book</SubmitButton>
        </div>
        <div className="space-y-6 rounded-site border border-line bg-paper p-5">
          <ImageField name="coverImageUrl" label="Cover image" defaultValue={values.coverImageUrl} aspect="aspect-[2/3]" hint="Portrait, ideally 1200 × 1800 px." />
          <GalleryEditor name="gallery" initial={values.gallery} />
        </div>
      </aside>
    </ActionForm>
  );
}
