import { DesignForm } from "@/components/admin/design-form";
import { AdminHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Design" };

export default async function DesignPage() {
  await requireAdminPage("settings");
  const s = await getSettings();
  return (
    <>
      <AdminHeader title="Design" description="Colours, typography, buttons and layout — kept within the editorial design system. The admin panel always uses the default theme." />
      <DesignForm key={s.updatedAt.toISOString()} initial={s.design} />
    </>
  );
}
