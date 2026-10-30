import { AdminPasswordForm, AdminProfileForm } from "@/components/admin/account-forms";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";

export const metadata = { title: "My profile" };

export default async function ProfilePage() {
  const admin = await requireAdminPage();
  return (
    <>
      <AdminHeader title="My profile" description={`Signed in as ${admin.email} · ${admin.role.toLowerCase()}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Profile">
          <AdminProfileForm name={admin.name} email={admin.email} avatarUrl={admin.avatarUrl ?? ""} />
        </Card>
        <Card title="Password" description="Changing your password signs out your other sessions.">
          <AdminPasswordForm />
        </Card>
      </div>
    </>
  );
}
