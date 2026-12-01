import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import type { AdminUser } from "@meninges/db";
import { Logo } from "@meninges/ui";
import { AdminNav } from "./admin-nav";
import { MiraDockLoader } from "./mira-dock-loader";

export function AdminShell({
  user,
  admin,
  children,
}: {
  user: User;
  admin: AdminUser;
  children: React.ReactNode;
}) {
  const initials = (user.email ?? "ML").slice(0, 2).toUpperCase();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-surface/70 px-3.5 py-5 backdrop-blur lg:flex">
        <div className="flex items-center gap-2 px-2">
          <Logo />
        </div>
        <div className="mt-3 px-2">
          <span className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-secondary-foreground">
            Admin · {admin.role.replaceAll("_", " ")}
          </span>
        </div>
        <div className="mt-6 flex-1 overflow-y-auto scrollbar-slim">
          <AdminNav />
        </div>
        <div className="mt-3 border-t border-border pt-3">
          <div className="flex items-center gap-2 rounded-[10px] px-2 py-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold text-secondary-foreground">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[11.5px] font-medium">{user.email}</span>
              <span className="block text-[10px] text-muted-foreground">Administrator</span>
            </span>
          </div>
          <form action="/auth/logout" method="post">
            <button
              type="submit"
              className="mt-1 w-full rounded-[9px] px-2.5 py-2 text-left text-[12px] text-error transition-colors hover:bg-error-soft"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link href="/dashboard" aria-label="Admin dashboard">
              <Logo size="sm" />
            </Link>
            <form action="/auth/logout" method="post">
              <button type="submit" className="text-[11.5px] text-error">Sign out</button>
            </form>
          </div>
          <div className="overflow-x-auto px-3 pb-2">
            <AdminNav horizontal />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-5 sm:px-6 lg:px-9 lg:py-8">
          {children}
        </main>
      </div>

      <MiraDockLoader />
    </div>
  );
}
