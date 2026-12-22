"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronDown, Layers, ListCheck, MoreHorizontal } from "@/components/pc/icons";

const PRIMARY_DESKTOP = [
  { href: "/", label: "Pokédex" },
  { href: "/collection", label: "PC Boxes" },
  { href: "/matrix", label: "Matrix" },
  { href: "/audit", label: "Audit" },
  { href: "/plan", label: "Plan" },
] as const;

const MORE_DESKTOP = [
  { href: "/moves", label: "Moves" },
  { href: "/forms", label: "Forms" },
  { href: "/odds", label: "Odds" },
  { href: "/calculator", label: "CP Calculator" },
  { href: "/leagues", label: "Leagues" },
  { href: "/type-chart", label: "Type Chart" },
  { href: "/tools", label: "Trainer Tools" },
  { href: "/changelog", label: "Changelog" },
] as const;

const MOBILE_PRIMARY = [
  { href: "/", label: "Pokédex", icon: "dex" as const },
  { href: "/collection", label: "Boxes", icon: "collection" as const },
  { href: "/plan", label: "Plan", icon: "plan" as const },
];

const MOBILE_MORE = [
  { href: "/matrix", label: "Matrix" },
  { href: "/audit", label: "Audit" },
  ...MORE_DESKTOP,
];

function NavigationIcon({ name }: { name: "dex" | "collection" | "plan" | "more" }) {
  const iconProps = { className: "w-5 h-5", strokeWidth: 2, "aria-hidden": true };
  if (name === "dex") return <BookOpen {...iconProps} />;
  if (name === "collection") return <Layers {...iconProps} />;
  if (name === "plan") return <ListCheck {...iconProps} />;
  return <MoreHorizontal {...iconProps} />;
}

export default function SiteNavigation({ variant }: { variant: "desktop" | "mobile" }) {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const activeMore = MORE_DESKTOP.find((link) => isCurrent(link.href));
  const isMobileMoreCurrent = MOBILE_MORE.some((link) => isCurrent(link.href));

  const closeDropdown = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.currentTarget.closest("details")?.removeAttribute("open");
  };

  if (variant === "desktop") {
    return (
      <nav className="nav" aria-label="Primary navigation" data-testid="main-nav">
        {PRIMARY_DESKTOP.map((link) => (
          <Link
            href={link.href}
            key={link.href}
            className="nav-link"
            aria-current={isCurrent(link.href) ? "page" : undefined}
          >
            {link.label}
          </Link>
        ))}
        <details className="nav-dropdown">
          <summary
            className={`nav-link${activeMore ? " is-active" : ""}`}
            data-testid="nav-more-trigger"
          >
            {activeMore ? activeMore.label : "GO Tools"}
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </summary>
          <div className="nav-dropdown-menu">
            {MORE_DESKTOP.map((link) => (
              <Link
                href={link.href}
                key={link.href}
                onClick={closeDropdown}
                aria-current={isCurrent(link.href) ? "page" : undefined}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </details>
      </nav>
    );
  }

  return (
    <nav className="mobile-nav" aria-label="Primary navigation">
      {MOBILE_PRIMARY.map((link) => (
        <Link
          className="mobile-nav-item"
          href={link.href}
          key={link.href}
          aria-current={isCurrent(link.href) ? "page" : undefined}
        >
          <NavigationIcon name={link.icon} />
          <span>{link.label}</span>
        </Link>
      ))}
      <details className="mobile-nav-more">
        <summary className="mobile-nav-item" aria-current={isMobileMoreCurrent ? "page" : undefined}>
          <NavigationIcon name="more" />
          <span>More</span>
        </summary>
        <div className="mobile-nav-menu">
          {MOBILE_MORE.map((link) => (
            <Link
              href={link.href}
              key={link.href}
              onClick={closeDropdown}
              aria-current={isCurrent(link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </details>
    </nav>
  );
}
