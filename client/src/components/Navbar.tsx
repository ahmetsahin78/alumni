"use client";

/**
 * Uygulama kabuğu — "Open plane" kenar çubuğu (DESIGN.md §5).
 * Masaüstü: 240px kenar çubuğu, sayfa zemininde, içerikten 1px çizgiyle ayrılır.
 * Telefon (< 900px / lg altı): 52px üst çubuk + tam ekran menü.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Award, Briefcase, Calendar, Home, Menu, ShieldCheck, Users, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import Mark from "./Mark";

const GROUPS = [
  {
    label: "Ağ",
    items: [
      { href: "/", label: "Ana sayfa", icon: Home },
      { href: "/alumni", label: "Mezunlar", icon: Users },
      { href: "/mentorship", label: "Mentorluk", icon: Award },
    ],
  },
  {
    label: "Kariyer",
    items: [
      { href: "/jobs", label: "İlanlar", icon: Briefcase },
      { href: "/events", label: "Etkinlikler", icon: Calendar },
    ],
  },
  {
    label: "Yönetim",
    items: [{ href: "/admin", label: "Yönetim paneli", icon: ShieldCheck }],
  },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-control">
      <Mark size={26} />
      <span className="leading-tight">
        <span className="block text-[15px] font-bold text-ink">AlumniTrack</span>
        <span className="block text-[12px] text-muted">İstanbul Üniversitesi Mezun Ağı</span>
      </span>
    </Link>
  );
}

function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Ana menü" className="flex flex-col gap-6">
      {GROUPS.map((group) => (
        <div key={group.label}>
          <p className="mb-1 px-3 text-[12.5px] text-muted">{group.label}</p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={
                      "flex h-8 items-center gap-2.5 rounded-control px-3 text-sm transition-colors " +
                      (active
                        ? "bg-accent-soft font-medium text-accent-ink"
                        : "text-ink hover:bg-raised")
                    }
                  >
                    <Icon className={"h-4 w-4 " + (active ? "text-accent" : "text-muted")} strokeWidth={1.6} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Account() {
  return (
    <div className="flex items-center gap-2">
      <Link href="/login" className="btn-secondary btn-sm flex-1">Giriş yap</Link>
      <Link href="/register" className="btn-primary btn-sm flex-1">Kayıt ol</Link>
      <ThemeToggle />
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const current = GROUPS.flatMap((g) => g.items).find((i) => isActive(pathname, i.href));

  return (
    <>
      {/* Masaüstü kenar çubuğu */}
      <aside className="sticky top-0 hidden h-screen w-sidebar shrink-0 flex-col justify-between border-r border-line bg-ground px-3 py-6 lg:flex">
        <div className="flex flex-col gap-8">
          <div className="px-2">
            <Wordmark />
          </div>
          <NavList pathname={pathname} />
        </div>
        <Account />
      </aside>

      {/* Telefon üst çubuğu */}
      <header className="sticky top-0 z-40 flex h-[52px] items-center justify-between border-b border-line bg-ground px-4 lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <Mark size={20} />
          <span className="text-[15px] font-semibold text-ink">{current?.label ?? "AlumniTrack"}</span>
        </Link>
        <button
          type="button"
          className="btn-ghost btn-sm"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(true)}
        >
          <Menu className="h-4 w-4" /> Menü
        </button>
      </header>

      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menü" className="fixed inset-0 z-50 flex flex-col bg-ground px-4 py-4 lg:hidden">
          <div className="mb-6 flex items-center justify-between">
            <Wordmark />
            <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)} aria-label="Menüyü kapat">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <NavList pathname={pathname} onNavigate={() => setOpen(false)} />
          </div>
          <Account />
        </div>
      )}
    </>
  );
}
