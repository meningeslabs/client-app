import Link from "next/link";
import type { Workspace } from "@/lib/session";
import { Logo } from "@meninges/ui";
import { Bell, Settings } from "lucide-react";
import { SideNav, MobileNav } from "./side-nav";
import { AccountMenu } from "./account-menu";
import { OfflineBanner } from "./offline-banner";
import { InstallPrompt } from "./install-prompt";
import { InstallButton } from "./install-button";

export function AppShell({
  workspace,
  unreadCount,
  children,
}: {
  workspace: Workspace;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const initials = (workspace.profile.full_name ?? workspace.client.business_name)
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[252px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-surface/70 px-3.5 py-5 backdrop-blur lg:flex">
        <div className="px-2">
          <Link href="/dashboard" aria-label="Dashboard">
            <Logo />
          </Link>
        </div>

        <div className="mt-6 rounded-[12px] border border-border bg-surface px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Workspace
          </p>
          <p className="mt-1 truncate text-[13px] font-medium text-foreground">
            {workspace.client.business_name}
          </p>
        </div>

        <div className="mt-5 flex-1 overflow-y-auto scrollbar-slim">
          <SideNav unreadCount={unreadCount} />
        </div>

        <div className="mt-4 space-y-1 border-t border-border pt-4">
          <Link
            href="/notifications"
            className="flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-black/[0.035] hover:text-foreground"
          >
            <Bell className="size-4" aria-hidden />
            Notifications
            {unreadCount > 0 ? (
              <span className="ml-auto rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                {unreadCount}
              </span>
            ) : null}
          </Link>
          <Link
            href="/settings"
            className="flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-black/[0.035] hover:text-foreground"
          >
            <Settings className="size-4" aria-hidden />
            Settings
          </Link>
          <AccountMenu workspace={workspace} initials={initials} variant="sidebar" />
          <InstallButton />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="safe-top sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link href="/dashboard" aria-label="Dashboard">
              <Logo size="sm" />
            </Link>
            <div className="flex items-center gap-1">
              <InstallButton variant="mobile" />
              <Link
                href="/notifications"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                className="relative flex size-10 items-center justify-center rounded-[10px] text-muted-foreground transition-colors hover:bg-black/[0.045] hover:text-foreground"
              >
                <Bell className="size-[18px]" aria-hidden />
                {unreadCount > 0 ? (
                  <span className="absolute right-2 top-2 size-1.5 rounded-full bg-primary ring-2 ring-background" aria-hidden />
                ) : null}
              </Link>
              <AccountMenu workspace={workspace} initials={initials} variant="mobile" />
            </div>
          </div>
        </header>

        <OfflineBanner />

        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 pb-28 pt-5 sm:px-6 sm:pt-6 lg:px-10 lg:pb-16 lg:pt-9">
          {children}
        </main>
      </div>

      <MobileNav unreadCount={unreadCount} />
      <InstallPrompt />
    </div>
  );
}
