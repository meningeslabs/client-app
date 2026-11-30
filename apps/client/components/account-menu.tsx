"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  LogOut,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { getSupabaseBrowser } from "@meninges/db/client";
import { cn } from "@meninges/ui";
import type { Workspace } from "@/lib/session";

const menuItem =
  "flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[12.5px] text-foreground transition-colors hover:bg-black/[0.04]";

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
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function signOut(event: FormEvent) {
    event.preventDefault();
    setSigningOut(true);
    const supabase = getSupabaseBrowser();
    if (supabase) await supabase.auth.signOut();
    window.location.assign("/auth/login");
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Account menu"
        className={cn(
          "flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] text-left transition-colors duration-150 active:scale-[0.99]",
          variant === "sidebar"
            ? "px-2 py-2 hover:bg-black/[0.035]"
            : "size-10 justify-center hover:bg-black/[0.045]",
          open && variant === "sidebar" && "bg-black/[0.035]",
        )}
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
        {variant === "sidebar" ? (
          <ChevronRight
            className={cn("size-3.5 text-muted-foreground transition-transform duration-200", open && "-rotate-90")}
            aria-hidden
          />
        ) : null}
      </button>

      {open ? (
        <div
          className={cn(
            "animate-pop absolute z-50 w-60 overflow-hidden rounded-[13px] border border-border bg-surface p-1.5 shadow-lift",
            variant === "sidebar" ? "bottom-full left-0 mb-2" : "right-0 mt-2",
          )}
        >
          <div className="border-b border-border px-3 py-2.5">
            <p className="truncate text-[12.5px] font-medium">{workspace.profile.full_name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{workspace.email}</p>
          </div>
          <Link href="/settings" className={menuItem} onClick={() => setOpen(false)}>
            <Settings className="size-4" aria-hidden /> Settings
          </Link>
          <Link href="/settings/profile" className={menuItem} onClick={() => setOpen(false)}>
            <UserRound className="size-4" aria-hidden /> Profile
          </Link>
          <Link href="/settings/security" className={menuItem} onClick={() => setOpen(false)}>
            <ShieldCheck className="size-4" aria-hidden /> Security
          </Link>
          <Link href="/notifications" className={menuItem} onClick={() => setOpen(false)}>
            <Bell className="size-4" aria-hidden /> Notifications
          </Link>
          <form onSubmit={signOut}>
            <button type="submit" disabled={signingOut} className={cn(menuItem, "w-full text-error disabled:opacity-60")}>
              <LogOut className="size-4" aria-hidden />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
