"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Layers, ListCheck, MoreHorizontal } from "lucide-react";

const LINKS = [
  { href: "/", label: "Pokédex" },
  { href: "/plan", label: "Plan" },
  { href: "/moves", label: "Moves" },
  { href: "/forms", label: "Forms" },
  { href: "/matrix", label: "Matrix" },
  { href: "/tools", label: "Tools" },
  { href: "/odds", label: "Odds" },
  { href: "/audit", label: "Audit" },
  { href: "/collection", label: "Collection" },
  { href: "/leagues", label: "Leagues" },
  { href: "/calculator", label: "CP" },
  { href: "/type-chart", label: "Types" },
  { href: "/changelog", label: "Changelog" },
] as const;

const PRIMARY_LINKS = [LINKS[0], LINKS[8], LINKS[1]];
const MORE_LINKS = LINKS.filter(
  (link) => !PRIMARY_LINKS.some((primary) => primary.href === link.href)
);

function NavigationIcon({ name }: { name: "dex" | "collection" | "plan" | "more" }) {
  const iconProps = { className: "w-5 h-5", strokeWidth: 2, "aria-hidden": true };

  if (name === "dex") {
    return <BookOpen {...iconProps} />;
  }

  if (name === "collection") {
    return <Layers {...iconProps} />;
  }

  if (name === "plan") {
    return <ListCheck {...iconProps} />;
  }

  return <MoreHorizontal {...iconProps} />;
}

export default function SiteNavigation({ variant }: { variant: "desktop" | "mobile" }) {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const isMoreCurrent = MORE_LINKS.some((link) => isCurrent(link.href));

  const closeMore = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.currentTarget.closest("details")?.removeAttribute("open");
  };

  if (variant === "desktop") {
    return (
      <nav className="nav" aria-label="Primary navigation">
        {LINKS.map((link) => (
          <Link
            href={link.href}
            key={link.href}
            aria-current={isCurrent(link.href) ? "page" : undefined}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav className="mobile-nav" aria-label="Primary navigation">
      {PRIMARY_LINKS.map((link, index) => {
        const icon = index === 0 ? "dex" : index === 1 ? "collection" : "plan";
        return (
          <Link
            className="mobile-nav-item"
            href={link.href}
            key={link.href}
            aria-current={isCurrent(link.href) ? "page" : undefined}
          >
            <NavigationIcon name={icon} />
            <span>{link.label}</span>
          </Link>
        );
      })}
      <details className="mobile-nav-more">
        <summary className="mobile-nav-item" aria-current={isMoreCurrent ? "page" : undefined}>
          <NavigationIcon name="more" />
          <span>More</span>
        </summary>
        <div className="mobile-nav-menu">
          {MORE_LINKS.map((link) => (
            <Link
              href={link.href}
              key={link.href}
              onClick={closeMore}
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
