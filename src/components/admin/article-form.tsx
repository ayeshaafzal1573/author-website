"use client";

import { saveArticle } from "@/actions/admin/content";
import { DateTimeInput } from "@/components/admin/datetime-input";
import { ImageField } from "@/components/admin/image-field";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { ActionForm, useFieldError } from "@/components/ui/action-form";
import { Checkbox, SelectField, TextArea, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export type ArticleFormValues = {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImageAlt: string;
  status: "DRAFT" | "PUBLISHED" | "SCHEDULED";
  publishedAt: string | null;
  visibility: "FREE" | "MEMBERS";
  featured: boolean;
  categoryId: string;
  tags: string;
  seoTitle: string;
  seoDescription: string;
};

function ContentError() {
  const error = useFieldError("content");
  return error ? <p className="field-error">{error}</p> : null;
}

export function ArticleForm({ values, categories }: { values: ArticleFormValues; categories: Array<{ id: string; name: string }> }) {
  const action = saveArticle.bind(null, values.id ?? null);
  return (
    <ActionForm action={action} className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-6">
        <TextField label="Title" name="title" defaultValue={values.title} required className="[&_input]:font-serif [&_input]:text-2xl" />
        <div>
          <span className="field-label">Content</span>
          <RichTextEditor name="content" defaultValue={values.content} />
          <ContentError />
        </div>
        <TextArea label="Excerpt" name="excerpt" defaultValue={values.excerpt} rows={3} hint="Shown on cards and as the article intro. Generated from the content if left empty." />
        <details className="rounded-site border border-line bg-paper p-5" open={Boolean(values.seoTitle || values.seoDescription)}>
          <summary className="cursor-pointer text-sm font-medium">SEO & URL</summary>
          <div className="mt-5 space-y-5">
            <TextField label="URL slug" name="slug" defaultValue={values.slug} hint="Leave empty to generate from the title. Lowercase letters, numbers and hyphens." />
            <TextField label="SEO title" name="seoTitle" defaultValue={values.seoTitle} maxLength={120} />
            <TextArea label="SEO description" name="seoDescription" defaultValue={values.seoDescription} rows={2} maxLength={320} />
          </div>
        </details>
      </div>

      <aside className="space-y-6">
        <div className="space-y-5 rounded-site border border-line bg-paper p-5">
          <SelectField
            label="Status"
            name="status"
            defaultValue={values.status}
            options={[
              { value: "DRAFT", label: "Draft" },
              { value: "PUBLISHED", label: "Published" },
              { value: "SCHEDULED", label: "Scheduled" },
            ]}
          />
          <DateTimeInput name="publishedAt" label="Publish date" defaultValue={values.publishedAt} hint="Required for scheduling. Future dates go live automatically." />
          <SelectField
            label="Visibility"
            name="visibility"
            defaultValue={values.visibility}
            options={[
              { value: "FREE", label: "Free — everyone" },
              { value: "MEMBERS", label: "Members only" },
            ]}
          />
          <Checkbox label="Featured article" name="featured" defaultChecked={values.featured} hint="Shown in the homepage featured section." />
          <SubmitButton className="btn-primary w-full">Save article</SubmitButton>
        </div>
        <div className="space-y-5 rounded-site border border-line bg-paper p-5">
          <SelectField label="Category" name="categoryId" defaultValue={values.categoryId} options={[{ value: "", label: "— None —" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
          <TextField label="Tags" name="tags" defaultValue={values.tags} hint="Comma separated." />
        </div>
        <div className="rounded-site border border-line bg-paper p-5">
          <ImageField name="coverImageUrl" label="Cover image" defaultValue={values.coverImageUrl} aspect="aspect-[16/10]" />
          <TextField label="Cover alt text" name="coverImageAlt" defaultValue={values.coverImageAlt} className="mt-4" />
        </div>
      </aside>
    </ActionForm>
  );
}
