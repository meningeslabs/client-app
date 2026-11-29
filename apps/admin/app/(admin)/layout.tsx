import { requireAdminSession } from "@/lib/session";
import { AdminShell } from "@/components/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, admin } = await requireAdminSession();
  return (
    <AdminShell user={user} admin={admin}>
      {children}
    </AdminShell>
  );
}
