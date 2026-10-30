import Link from "next/link";
import { AuthorForm } from "@/components/admin/author-form";
import { AdminHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { getPrimaryAuthor } from "@/lib/settings";

export const metadata = { title: "Author profile" };

export default async function AuthorPage() {
  await requireAdminPage("content");
  const a = await getPrimaryAuthor();
  return (
    <>
      <AdminHeader
        title="Author profile"
        description="Powers the About page, homepage introduction and book pages."
        actions={
          <Link href="/about" target="_blank" className="btn-secondary">
            View about page ↗
          </Link>
        }
      />
      <AuthorForm
        key={a?.updatedAt.toISOString() ?? "new"}
        values={{
          name: a?.name ?? "",
          tagline: a?.tagline ?? "",
          shortBio: a?.shortBio ?? "",
          biography: a?.biography ?? "",
          personalStory: a?.personalStory ?? "",
          portraitUrl: a?.portraitUrl ?? "",
          achievements: (a?.achievements ?? []).map((x) => ({ year: x.year, title: x.title, description: x.description })),
          publications: (a?.publications ?? []).map((x) => ({ title: x.title, publisher: x.publisher, year: x.year, url: x.url })),
        }}
      />
    </>
  );
}
