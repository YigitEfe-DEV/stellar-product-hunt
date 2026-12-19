import { BrandLink } from "./BrandLink";

const navLinks = [
  { href: "#discover", label: "Discover" },
  { href: "#projects", label: "Projects" },
  { href: "#builders", label: "Builders" },
];

export function Header() {
  return (
    <header className="topbar">
      <BrandLink />
      <nav className="nav-links">
        {navLinks.map((link, index) => (
          <a key={link.href} href={link.href} className={index === 0 ? "active" : undefined}>
            {link.label}
          </a>
        ))}
      </nav>
      <div className="header-actions">
        <button className="text-button">Log in</button>
        <button className="button button-small">
          Join the community <span>↗</span>
        </button>
      </div>
      <button className="menu-button" aria-label="Open menu">
        ☰
      </button>
    </header>
  );
}
