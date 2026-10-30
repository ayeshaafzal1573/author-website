"use client";

import { useState } from "react";
import { deleteCategory, deleteTag, saveCategory, saveTag } from "@/actions/admin/content";
import { ActionForm } from "@/components/ui/action-form";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

type Category = { id: string; name: string; slug: string; description: string | null; sortOrder: number; count: number };
type Tag = { id: string; name: string; slug: string; count: number };

function CategoryRow({ category }: { category: Category }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <li className="py-4">
        <ActionForm action={saveCategory.bind(null, category.id)} onSuccess={() => setEditing(false)} className="grid gap-3 sm:grid-cols-[1fr_1fr_80px_auto] sm:items-end">
          <TextField label="Name" name="name" defaultValue={category.name} required />
          <TextField label="Slug" name="slug" defaultValue={category.slug} />
          <TextField label="Order" name="sortOrder" type="number" defaultValue={category.sortOrder} />
          <div className="flex gap-2">
            <SubmitButton className="btn-primary px-4 py-3">Save</SubmitButton>
            <button type="button" onClick={() => setEditing(false)} className="px-3 text-sm text-muted">
              Cancel
            </button>
          </div>
          <TextField label="Description" name="description" defaultValue={category.description ?? ""} className="sm:col-span-4" />
        </ActionForm>
      </li>
    );
  }
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="font-medium">{category.name}</p>
        <p className="text-xs text-muted">
          /{category.slug} · {category.count} article{category.count === 1 ? "" : "s"}
        </p>
      </div>
      <div className="flex gap-4">
        <button type="button" onClick={() => setEditing(true)} className="text-sm hover:text-accent">
          Edit
        </button>
        <ConfirmButton action={deleteCategory.bind(null, category.id)} title={`Delete “${category.name}”?`} description="Articles in this category will become uncategorised." confirmLabel="Delete">
          Delete
        </ConfirmButton>
      </div>
    </li>
  );
}

export function CategoryManager({ categories }: { categories: Category[] }) {
  return (
    <div>
      <ActionForm action={saveCategory.bind(null, null)} resetOnSuccess className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <TextField label="New category" name="name" required placeholder="e.g. Essays" />
        <TextField label="Slug (optional)" name="slug" />
        <SubmitButton className="btn-primary px-5 py-3">Add</SubmitButton>
      </ActionForm>
      <ul className="mt-6 divide-y divide-line border-t border-line">
        {categories.length === 0 && <li className="py-6 text-sm text-muted">No categories yet.</li>}
        {categories.map((c) => (
          <CategoryRow key={c.id + c.name + c.slug} category={c} />
        ))}
      </ul>
    </div>
  );
}

function TagRow({ tag }: { tag: Tag }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <li className="py-3">
        <ActionForm action={saveTag.bind(null, tag.id)} onSuccess={() => setEditing(false)} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <TextField label="Name" name="name" defaultValue={tag.name} required />
          <TextField label="Slug" name="slug" defaultValue={tag.slug} />
          <div className="flex gap-2">
            <SubmitButton className="btn-primary px-4 py-3">Save</SubmitButton>
            <button type="button" onClick={() => setEditing(false)} className="px-3 text-sm text-muted">
              Cancel
            </button>
          </div>
        </ActionForm>
      </li>
    );
  }
  return (
    <li className="flex items-center justify-between gap-4 py-2.5">
      <span>
        #{tag.name} <span className="text-xs text-muted">({tag.count})</span>
      </span>
      <div className="flex gap-4">
        <button type="button" onClick={() => setEditing(true)} className="text-sm hover:text-accent">
          Edit
        </button>
        <ConfirmButton action={deleteTag.bind(null, tag.id)} title={`Delete #${tag.name}?`} description="The tag will be removed from all articles." confirmLabel="Delete">
          Delete
        </ConfirmButton>
      </div>
    </li>
  );
}

export function TagManager({ tags }: { tags: Tag[] }) {
  return (
    <div>
      <ActionForm action={saveTag.bind(null, null)} resetOnSuccess className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <TextField label="New tag" name="name" required />
        <input type="hidden" name="slug" value="" />
        <SubmitButton className="btn-primary px-5 py-3">Add</SubmitButton>
      </ActionForm>
      <ul className="mt-6 divide-y divide-line border-t border-line">
        {tags.length === 0 && <li className="py-6 text-sm text-muted">No tags yet. Tags are also created when you add them to an article.</li>}
        {tags.map((t) => (
          <TagRow key={t.id + t.name + t.slug} tag={t} />
        ))}
      </ul>
    </div>
  );
}
