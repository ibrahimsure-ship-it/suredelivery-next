import Link from "next/link";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/track", label: "Track Order" },
  { href: "/admin", label: "Admin" },
];

export function Header() {
  return (
    <header className="border-b border-slate-200 bg-primary text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 md:px-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent font-semibold">
            SD
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight">
              SureDelivery
            </span>
            <span className="text-xs text-slate-100/80">
              Same-day courier, simplified.
            </span>
          </div>
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-1 text-slate-100/90 transition hover:bg-secondary/70 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

