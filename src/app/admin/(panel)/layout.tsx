import type { Metadata } from "next";
import { logoutAdmin } from "@/actions/admin/auth";
import { AdminSidebar, type NavGroup } from "@/components/admin/sidebar";
import { adminThemeStyle } from "@/lib/admin-theme";
import { can, requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  const [settings, [badges]] = await Promise.all([
    getSettings(),
    prisma.$queryRaw<Array<{ orders: number; payments: number; messages: number }>>`
      SELECT (SELECT count(*) FROM "Order" WHERE status = 'PENDING')::int AS orders,
             (SELECT count(*) FROM "SubscriptionPayment" WHERE status = 'PENDING')::int AS payments,
             (SELECT count(*) FROM "ContactMessage" WHERE "isRead" = false)::int AS messages`,
  ]);
  const pendingOrders = can(admin.role, "store") ? badges.orders : 0;
  const pendingPayments = can(admin.role, "members") ? badges.payments : 0;
  const unreadMessages = can(admin.role, "members") ? badges.messages : 0;

  const groups: NavGroup[] = [
    { title: "Overview", items: [{ label: "Dashboard", href: "/admin" }] },
    {
      title: "Content",
      items: [
        { label: "Articles", href: "/admin/articles" },
        { label: "Categories & tags", href: "/admin/taxonomy" },
        { label: "Author profile", href: "/admin/author" },
        { label: "Media library", href: "/admin/media" },
      ],
    },
  ];
  if (can(admin.role, "store")) {
    groups.push({ title: "Store", items: [{ label: "Books", href: "/admin/books" }, { label: "Orders", href: "/admin/orders", badge: pendingOrders }] });
  }
  if (can(admin.role, "members")) {
    groups.push({
      title: "Audience",
      items: [
        { label: "Members", href: "/admin/members" },
        { label: "Payments", href: "/admin/payments", badge: pendingPayments },
        { label: "Plans", href: "/admin/plans" },
        { label: "Subscribers", href: "/admin/subscribers" },
        { label: "Messages", href: "/admin/messages", badge: unreadMessages },
      ],
    });
  }
  if (can(admin.role, "settings")) {
    groups.push({
      title: "Website",
      items: [
        { label: "Homepage", href: "/admin/homepage" },
        { label: "Design", href: "/admin/design" },
        { label: "Settings", href: "/admin/settings" },
        { label: "Social media", href: "/admin/social" },
        { label: "Payments setup", href: "/admin/payment-settings" },
      ],
    });
  }
  groups.push({
    title: "Account",
    items: [{ label: "My profile", href: "/admin/profile" }, ...(can(admin.role, "users") ? [{ label: "Admin users", href: "/admin/users" }] : [])],
  });

  return (
    <div style={adminThemeStyle} data-admin className="min-h-screen bg-canvas text-ink">
      <AdminSidebar groups={groups} siteName={settings.siteName} user={{ name: admin.name, role: admin.role }} logout={logoutAdmin} />
      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
