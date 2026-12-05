"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  { href: "/", label: "홈", icon: "home" },
  { href: "/calendar", label: "캘린더", icon: "calendar" },
  { href: "/events", label: "일정", icon: "events" },
  { href: "/leave", label: "휴가", icon: "leave" },
  { href: "/settings", label: "설정", icon: "settings" },
] as const;

type PixelIconName = (typeof navigationItems)[number]["icon"];

function PixelIcon({ name, className }: { name: PixelIconName; className: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      shapeRendering="crispEdges"
      viewBox="0 0 24 24"
    >
      {name === "home" && (
        <>
          <path d="M2 11h2V9h2V7h2V5h2V3h4v2h2v2h2v2h2v2h2v3h-4v8h-6v-6h-2v6H6v-8H2z" />
          <path d="M10 18h4v4h-4z" fill="var(--background)" />
        </>
      )}
      {name === "calendar" && (
        <>
          <path d="M5 2h3v3h8V2h3v3h3v17H2V5h3zm-1 8v10h16V10z" />
          <path d="M7 12h3v3H7zm7 0h3v3h-3zM7 16h3v2H7zm7 0h3v2h-3z" fill="var(--background)" />
        </>
      )}
      {name === "events" && (
        <>
          <path d="M3 3h7v7H3zm2 2v3h3V5zm8 0h8v2h-8zm0 3h6v2h-6zm-10 5h7v7H3zm2 2v3h3v-3zm8 0h8v2h-8zm0 3h6v2h-6z" />
        </>
      )}
      {name === "leave" && (
        <path d="M6 4h4v2H6zm8 0h4v2h-4zM4 6h16v2H4zM2 8h20v4H2zm2 4h16v2H4zm2 2h12v2H6zm2 2h8v2H8zm2 2h4v2h-4z" />
      )}
      {name === "settings" && (
        <>
          <path d="M3 5h18v2H3zm0 6h18v2H3zm0 6h18v2H3z" />
          <path d="M6 3h6v6H6zm6 6h6v6h-6zm-4 6h6v6H8z" />
          <path d="M8 5h2v2H8zm6 6h2v2h-2zm-4 6h2v2h-2z" fill="var(--background)" />
        </>
      )}
    </svg>
  );
}

export function BottomNavigation() {
  const pathname = usePathname();

  if (pathname === "/login") return null;

  return (
    <footer className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-[#cfd6dc] bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <nav aria-label="주요 메뉴" className="mx-auto grid h-16 max-w-3xl grid-cols-5 px-1 sm:px-2">
        {navigationItems.map(({ href, label, icon }) => {
          const isActive = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`group flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-ring ${
                isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <PixelIcon name={icon} className={`size-6 ${isActive ? "text-white" : "group-hover:text-white"}`} />
              <span className={isActive ? "rounded-sm bg-accent px-2 py-0.5 text-accent-foreground" : "px-2 py-0.5"}>
                {label}
              </span>
            </Link>
          );
        })}
      </nav>
    </footer>
  );
}