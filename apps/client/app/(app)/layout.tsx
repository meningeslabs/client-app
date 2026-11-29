import { redirect } from "next/navigation";
import { requireWorkspace } from "@/lib/session";
import { getSupabaseServer, isSupabaseConfigured } from "@meninges/db/server";
import { Alert, buttonStyles } from "@meninges/ui";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5">
        <div className="w-full max-w-lg space-y-4">
          <Alert tone="warning" title="Workspace setup required">
            Supabase credentials are missing. Add the environment variables described in{" "}
            <code className="font-mono text-[11px]">.env.example</code> to enable authentication and
            data.
          </Alert>
          <a href="/" className={buttonStyles({ variant: "outline" })}>
            Back to home
          </a>
        </div>
      </div>
    );
  }

  const workspace = await requireWorkspace();
  const supabase = await getSupabaseServer();
  const { count } = supabase
    ? await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("client_id", workspace.client.id)
        .is("read_at", null)
    : { count: 0 };

  if (!workspace.client) redirect("/auth/onboarding");

  return (
    <AppShell workspace={workspace} unreadCount={count ?? 0}>
      {children}
    </AppShell>
  );
}
