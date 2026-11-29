import Link from "next/link";
import { optionalWorkspace } from "@/lib/session";
import { getSupabaseServer } from "@meninges/db/server";
import { Logo, GradientField } from "@meninges/ui";
import { AppShell } from "@/components/app-shell";
import { SettingsNav } from "./settings-nav";

export const dynamic = "force-dynamic";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const workspace = await optionalWorkspace();

  if (!workspace) {
    return (
      <div className="relative min-h-dvh overflow-hidden">
        <GradientField variant="warm" />
        <header className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" aria-label="Meninges Labs home">
            <Logo size="sm" />
          </Link>
          <Link href="/auth/login" className="text-[12.5px] font-medium text-primary hover:underline">
            Sign in
          </Link>
        </header>
        <div className="relative z-10 mx-auto w-full max-w-4xl px-5 pb-16 sm:px-8">
          <SettingsNav publicView />
          <main className="mt-6">{children}</main>
          <footer className="mt-10 border-t border-border pt-5 text-[11px] text-muted-foreground">
            © {new Date().getFullYear()} Meninges Labs · The Architecture of Autopilot.
          </footer>
        </div>
      </div>
    );
  }

  const supabase = await getSupabaseServer();
  const { count } = supabase
    ? await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("client_id", workspace.client.id)
        .is("read_at", null)
    : { count: 0 };

  return (
    <AppShell workspace={workspace} unreadCount={count ?? 0}>
      <SettingsNav />
      <div className="mt-5">{children}</div>
    </AppShell>
  );
}
