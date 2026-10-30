import { AdminUserRow, CreateAdminForm } from "@/components/admin/account-forms";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Admin users" };

export default async function UsersPage() {
  const admin = await requireAdminPage("users");
  const users = await prisma.adminUser.findMany({ orderBy: [{ role: "asc" }, { createdAt: "asc" }] });
  return (
    <>
      <AdminHeader title="Admin users" description="Who can sign in to this admin panel, and what they can do." />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card title={`${users.length} user${users.length === 1 ? "" : "s"}`}>
          <ul className="-my-4 divide-y divide-line">
            {users.map((u) => (
              <AdminUserRow key={u.id + u.updatedAt.toISOString()} isSelf={u.id === admin.id} user={{ id: u.id, name: u.name, email: u.email, role: u.role, isActive: u.isActive, lastLogin: u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "never" }} />
            ))}
          </ul>
        </Card>
        <Card title="Add admin">
          <CreateAdminForm />
        </Card>
      </div>
    </>
  );
}
