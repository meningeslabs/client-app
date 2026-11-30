"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, FileSignature, FileText, LayoutDashboard, PhoneCall, Sparkles } from "lucide-react";
import { cn } from "@meninges/ui";

const items = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/mira", label: "Mira", icon: Sparkles },
  { href: "/offers", label: "Offers", icon: FileText },
  { href: "/contracts", label: "Contracts", icon: FileSignature },
  { href: "/calls", label: "Calls", icon: PhoneCall },
  { href: "/clients", label: "Clients", icon: Building2 },
];

export function AdminNav({ horizontal = false }: { horizontal?: boolean }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Admin"
      className={horizontal ? "flex min-w-max gap-1.5" : "space-y-1"}
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[12.5px] font-medium transition-colors",
              horizontal ? "border" : "",
              active
                ? horizontal
                  ? "border-secondary bg-secondary text-secondary-foreground"
                  : "bg-primary-soft text-primary"
                : horizontal
                  ? "border-border bg-surface text-muted-foreground"
                  : "text-muted-foreground hover:bg-black/[0.035] hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
