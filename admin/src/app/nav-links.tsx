"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Dashboard", icon: "M3 3h6v7H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 12h6v5H3z" },
  { href: "/bookings", label: "Bookings", icon: "M3.5 4.5h13v12h-13zM3.5 8.5h13M7 2.5v3.5M13 2.5v3.5M7.5 12.5l1.75 1.75 3.25-3.25" },
  { href: "/payments", label: "Payments", icon: "M2.5 4.5h15v11h-15zM2.5 8h15M5.5 12.5h3" },
  { href: "/payouts", label: "Payouts", icon: "M10 12.5v-9M6.5 7 10 3.5 13.5 7M3 11.5v5h14v-5" },
  { href: "/support", label: "Support", icon: "M3 4h14v9.5H9l-3.5 3v-3H3zM6.5 7.5h7M6.5 10h4.5" },
  { href: "/workers", label: "Workers", icon: "M10 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4 16.5c0-2.75 2.5-4.5 6-4.5s6 1.75 6 4.5" },
  { href: "/catalog", label: "Catalog", icon: "M3 5h.01M7 5h10M3 10h.01M7 10h10M3 15h.01M7 15h10" },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto [scrollbar-width:none] px-3 pb-2 text-sm md:flex-col md:overflow-visible md:pb-0">
      {LINKS.map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-ink-muted transition-colors -outline-offset-2 hover:bg-surface-muted hover:text-ink aria-[current=page]:bg-info-soft aria-[current=page]:text-info-soft-ink">
            <svg
              viewBox="0 0 20 20"
              className="size-[1.125rem] shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true">
              <path d={l.icon} />
            </svg>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
