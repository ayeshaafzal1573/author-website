import Link from "next/link";
import { HomepageForm } from "@/components/admin/settings-forms";
import { AdminHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Homepage" };

export default async function HomepageSettingsPage() {
  await requireAdminPage("settings");
  const s = await getSettings();
  return (
    <>
      <AdminHeader
        title="Homepage"
        description="Hero content and section layout."
        actions={
          <Link href="/" target="_blank" className="btn-secondary">
            View homepage ↗
          </Link>
        }
      />
      <div className="max-w-3xl">
        <HomepageForm key={s.updatedAt.toISOString()} hero={s.hero} sections={s.sections} />
      </div>
    </>
  );
}
