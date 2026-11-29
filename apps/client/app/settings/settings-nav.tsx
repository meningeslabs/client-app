"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Info,
  LifeBuoy,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import { cn } from "@meninges/ui";

const groups = [
  {
    label: "Workspace",
    items: [
      { href: "/settings", label: "Overview", icon: SlidersHorizontal },
      { href: "/settings/profile", label: "Profile & account", icon: UserRound },
      { href: "/settings/security", label: "Security", icon: Lock },
      { href: "/settings/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: "Legal & help",
    items: [
      { href: "/settings/privacy", label: "Privacy Policy", icon: ShieldCheck },
      { href: "/settings/terms", label: "Terms & Conditions", icon: ShieldCheck },
      { href: "/settings/support", label: "Support", icon: LifeBuoy },
      { href: "/settings/about", label: "About", icon: Info },
    ],
  },
];

export function SettingsNav({ publicView = false }: { publicView?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="-mx-4 overflow-x-auto border-b border-border px-4 pb-2 scrollbar-slim sm:mx-0 sm:px-0">
      <div className="flex min-w-max gap-1.5">
        {groups
          .filter((group) => !publicView || group.label === "Legal & help")
          .flatMap((group) => group.items)
          .map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                  active
                    ? "border-secondary bg-secondary text-secondary-foreground"
                    : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {label}
              </Link>
            );
          })}
      </div>
    </nav>
  );
}
