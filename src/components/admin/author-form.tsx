"use client";

import { saveAuthorProfile } from "@/actions/admin/settings";
import { ImageField } from "@/components/admin/image-field";
import { ListEditor } from "@/components/admin/list-editor";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { ActionForm } from "@/components/ui/action-form";
import { TextArea, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export type AuthorValues = {
  name: string;
  tagline: string;
  shortBio: string;
  biography: string;
  personalStory: string;
  portraitUrl: string;
  achievements: Array<Record<string, string>>;
  publications: Array<Record<string, string>>;
};

export function AuthorForm({ values }: { values: AuthorValues }) {
  return (
    <ActionForm action={saveAuthorProfile} className="grid gap-8 lg:grid-cols-[1fr_280px]">
      <div className="min-w-0 space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Author name" name="name" defaultValue={values.name} required />
          <TextField label="Tagline" name="tagline" defaultValue={values.tagline} placeholder="Novelist & essayist" />
        </div>
        <TextArea label="Short bio" name="shortBio" defaultValue={values.shortBio} rows={3} hint="Used on the homepage, book pages and as the about-page lead." />
        <div>
          <span className="field-label">Biography</span>
          <RichTextEditor name="biography" defaultValue={values.biography} placeholder="The full biography…" />
        </div>
        <div>
          <span className="field-label">Personal story</span>
          <RichTextEditor name="personalStory" defaultValue={values.personalStory} placeholder="A personal note to readers…" minimal />
        </div>
        <div>
          <span className="field-label">Achievements & awards</span>
          <ListEditor name="achievements" initial={values.achievements} fields={[{ key: "year", label: "Year" }, { key: "title", label: "Title" }, { key: "description", label: "Description", wide: true }]} addLabel="Add achievement" max={40} />
        </div>
        <div>
          <span className="field-label">Publications</span>
          <ListEditor name="publications" initial={values.publications} fields={[{ key: "title", label: "Title" }, { key: "publisher", label: "Publisher" }, { key: "year", label: "Year" }, { key: "url", label: "Link (optional)" }]} addLabel="Add publication" max={40} />
        </div>
      </div>
      <aside className="space-y-6">
        <div className="rounded-site border border-line bg-paper p-5">
          <ImageField name="portraitUrl" label="Profile picture" defaultValue={values.portraitUrl} aspect="aspect-[4/5]" />
        </div>
        <SubmitButton className="btn-primary w-full">Save profile</SubmitButton>
      </aside>
    </ActionForm>
  );
}
