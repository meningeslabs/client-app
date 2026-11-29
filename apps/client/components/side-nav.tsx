"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronRight,
  CreditCard,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { getSupabaseBrowser } from "@meninges/db/client";
import { cn } from "@meninges/ui";
import type { Workspace } from "@/lib/session";

const primary = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", short: "Projects", icon: FolderKanban },
  { href: "/offers", label: "Offers", short: "Offers", icon: FileText },
  { href: "/billing", label: "Billing", short: "Billing", icon: CreditCard },
];

export function SideNav({ unreadCount }: { unreadCount: number }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="space-y-1">
      {primary.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[13px] transition-colors",
              active
                ? "bg-primary-soft font-medium text-primary"
                : "text-muted-foreground hover:bg-black/[0.035] hover:text-foreground",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary transition-opacity",
                active ? "opacity-100" : "opacity-0",
              )}
            />
            <Icon className="size-4" aria-hidden />
            {label}
            {href === "/notifications" && unreadCount > 0 ? (
              <span className="ml-auto size-1.5 rounded-full bg-primary" aria-label={`${unreadCount} unread`} />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav({ unreadCount }: { unreadCount: number }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 px-2">
        {primary.map(({ href, short, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-[10px] px-1 pb-1 pt-2 text-[10.5px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="relative">
                <Icon className="size-[19px]" aria-hidden />
                {href === "/notifications" && unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-0.5 size-1.5 rounded-full bg-primary" aria-hidden />
                ) : null}
              </span>
              {short}
              <span
                aria-hidden
                className={cn(
                  "size-0.5 rounded-full bg-primary transition-opacity",
                  active ? "opacity-100" : "opacity-0",
                )}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function AccountMenu({
  workspace,
  initials,
  variant,
}: {
  workspace: Workspace;
  initials: string;
  variant: "sidebar" | "mobile";
}) {
  const [signingOut, setSigningOut] = useState(false);

  async function signOut(event: FormEvent) {
    event.preventDefault();
    setSigningOut(true);
    const supabase = getSupabaseBrowser();
    if (supabase) await supabase.auth.signOut();
    window.location.assign("/auth/login");
  }

  return (
    <details className="group relative">
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center gap-2.5 rounded-[10px] transition-colors [&::-webkit-details-marker]:hidden",
          variant === "sidebar"
            ? "px-2 py-2 hover:bg-black/[0.035]"
            : "size-10 justify-center hover:bg-black/[0.045]",
        )}
        aria-label="Account menu"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground">
          {initials || <UserRound className="size-3.5" aria-hidden />}
        </span>
        {variant === "sidebar" ? (
          <span className="min-w-0 flex-1 text-left">
            <span className="block truncate text-[12.5px] font-medium text-foreground">
              {workspace.profile.full_name}
            </span>
            <span className="block truncate text-[10.5px] text-muted-foreground">{workspace.email}</span>
          </span>
        ) : null}
        {variant === "sidebar" ? <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden /> : null}
      </summary>

      <div
        className={cn(
          "absolute z-50 mt-2 w-60 overflow-hidden rounded-[13px] border border-border bg-surface p-1.5 shadow-lift",
          variant === "sidebar" ? "bottom-full left-0 mb-2 mt-0" : "right-0",
        )}
      >
        <div className="border-b border-border px-3 py-2.5">
          <p className="truncate text-[12.5px] font-medium">{workspace.profile.full_name}</p>
          <p className="truncate text-[11px] text-muted-foreground">{workspace.email}</p>
        </div>
        <Link href="/settings" className="menu-item">
          <Settings className="size-4" aria-hidden /> Settings
        </Link>
        <Link href="/settings/profile" className="menu-item">
          <UserRound className="size-4" aria-hidden /> Profile
        </Link>
        <Link href="/settings/security" className="menu-item">
          <ShieldCheck className="size-4" aria-hidden /> Security
        </Link>
        <Link href="/notifications" className="menu-item">
          <Bell className="size-4" aria-hidden /> Notifications
        </Link>
        <form onSubmit={signOut}>
          <button type="submit" disabled={signingOut} className="menu-item w-full text-error">
            <LogOut className="size-4" aria-hidden />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </form>
      </div>

      <style jsx>{`
        :global(.menu-item) {
          display: flex;
          align-items: center;
          gap: 0.625rem;
          border-radius: 8px;
          padding: 0.5rem 0.625rem;
          font-size: 12.5px;
          color: var(--foreground);
          transition: background-color 150ms;
        }
        :global(.menu-item:hover) {
          background: rgba(0,0,0,0.04);
        }
      `}</style>
    </details>
  );
}
