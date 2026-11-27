import { Link } from "react-router-dom";

const footerLinks = [
  { to: "/", label: "All" },
  { to: "/hot", label: "Hot" },
  { to: "/trending", label: "Trending" },
  { to: "/create", label: "Create" },
];

export function Footer() {
  return (
    <footer className="mt-8 border-t border-border/60 px-4 py-10 md:mt-12 md:px-8 md:py-12">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 text-center md:flex-row md:items-center md:justify-between md:text-left">
        <div className="space-y-3">
          <Link to="/" className="text-2xl text-white transition-opacity hover:opacity-80">
            Memepad
          </Link>
          <p className="text-base text-muted-foreground">Create, trade &amp; discover meme coins</p>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {footerLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-lg text-muted-foreground transition-colors hover:text-accent"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <p className="text-base text-muted-foreground/80">© {new Date().getFullYear()} Memepad</p>
      </div>
    </footer>
  );
}
