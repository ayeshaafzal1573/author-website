import { SocialForm } from "@/components/admin/settings-forms";
import { AdminHeader } from "@/components/admin/ui";
import type { SocialPlatform } from "@/generated/prisma/enums";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { SOCIAL_ORDER } from "@/lib/settings";

export const metadata = { title: "Social media" };

export default async function SocialPage() {
  await requireAdminPage("settings");
  const links = await prisma.socialLink.findMany();
  const values = Object.fromEntries(SOCIAL_ORDER.map((p) => [p, links.find((l) => l.platform === p)?.url ?? ""])) as Record<SocialPlatform, string>;
  return (
    <>
      <AdminHeader title="Social media" description="Links appear in the footer, about page, contact page and homepage social section." />
      <div className="max-w-3xl">
        <SocialForm values={values} />
      </div>
    </>
  );
}
