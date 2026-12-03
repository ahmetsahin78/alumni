"use client";

/**
 * Uygulama kabuğu — "Open plane" kenar çubuğu (DESIGN.md §5).
 * Menü öğeleri kullanıcının ROLÜNE göre dinamik oluşur:
 *
 *   Ziyaretçi : Ana sayfa, Mezunlar, İlanlar, Etkinlikler          + Giriş yap / Kayıt ol
 *   STUDENT   : + Mentorluk, Profilim, Başvurularım
 *   ALUMNI    : + İlanlarım
 *   FACULTY   : + İlanlarım
 *   ADMIN     : + Yönetim paneli
 *
 * Menüde görünmemek güvenlik değildir: aynı kurallar sunucuda authorize() ile de uygulanır.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Award,
  Briefcase,
  Calendar,
  ClipboardList,
  FileText,
  Home,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import Mark from "./Mark";
import Avatar from "./Avatar";
import { ROLE_LABEL, Role, displayName, useAuth } from "@/lib/auth";

interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
  /** Boş: herkes görür. "auth": giriş yapan herkes. Rol listesi: sadece bu roller. */
  access?: "auth" | Role[];
}

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Ağ",
    items: [
      { href: "/", label: "Ana sayfa", icon: Home },
      { href: "/alumni", label: "Mezunlar", icon: Users },
      { href: "/mentorship", label: "Mentorluk", icon: Award, access: "auth" },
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
    label: "Hesabım",
    items: [
      { href: "/me", label: "Profilim", icon: User, access: "auth" },
      { href: "/me/applications", label: "Başvurularım", icon: ClipboardList, access: "auth" },
      { href: "/me/jobs", label: "İlanlarım", icon: FileText, access: ["ALUMNI", "FACULTY", "ADMIN"] },
    ],
  },
  {
    label: "Yönetim",
    items: [{ href: "/admin", label: "Yönetim paneli", icon: ShieldCheck, access: ["ADMIN"] }],
  },
];

function canSee(item: NavItem, role: Role | null): boolean {
  if (!item.access) return true;
  if (!role) return false;
  return item.access === "auth" || item.access.includes(role);
}

function isActive(pathname: string, href: string) {
  if (href === "/" || href === "/me") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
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

function NavList({ pathname, role, onNavigate }: { pathname: string; role: Role | null; onNavigate?: () => void }) {
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => canSee(i, role)) })).filter(
    (g) => g.items.length > 0
  );
  return (
    <nav aria-label="Ana menü" className="flex flex-col gap-6">
      {groups.map((group) => (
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
                      (active ? "bg-accent-soft font-medium text-accent-ink" : "text-ink hover:bg-raised")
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

function Account({ onNavigate }: { onNavigate?: () => void }) {
  const { user, loading, signOut } = useAuth();

  if (loading) return <div className="h-9" aria-hidden="true" />;

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" onClick={onNavigate} className="btn-secondary btn-sm flex-1">
          Giriş yap
        </Link>
        <Link href="/register" onClick={onNavigate} className="btn-primary btn-sm flex-1">
          Kayıt ol
        </Link>
        <ThemeToggle />
      </div>
    );
  }

  const name = displayName(user);
  return (
    <div className="flex flex-col gap-2">
      <Link href="/me" onClick={onNavigate} className="flex items-center gap-2.5 rounded-control px-2 py-1.5 hover:bg-raised">
        <Avatar name={name} size={32} src={user.avatarUrl} />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-medium text-ink">{name}</span>
          <span className="block text-[12px] text-muted">{ROLE_LABEL[user.role]}</span>
        </span>
      </Link>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn-secondary btn-sm flex-1"
          onClick={async () => {
            onNavigate?.();
            await signOut("/login?out=1");
          }}
        >
          <LogOut className="h-4 w-4" strokeWidth={1.6} /> Çıkış yap
        </button>
        <ThemeToggle />
      </div>
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname() || "/";
  const { user } = useAuth();
  const role = user?.role ?? null;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const current = GROUPS.flatMap((g) => g.items).find((i) => isActive(pathname, i.href));

  return (
    <>
      {/* Masaüstü kenar çubuğu */}
      <aside className="sticky top-0 hidden h-dvh w-sidebar shrink-0 flex-col justify-between border-r border-line bg-ground px-3 py-6 lg:flex">
        <div className="flex min-h-0 flex-col gap-8 overflow-y-auto">
          <div className="px-2">
            <Wordmark />
          </div>
          <NavList pathname={pathname} role={role} />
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
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menü"
          className="fixed inset-0 z-50 flex flex-col bg-ground px-4 py-4 lg:hidden"
        >
          <div className="mb-6 flex items-center justify-between">
            <Wordmark />
            <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)} aria-label="Menüyü kapat">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <NavList pathname={pathname} role={role} onNavigate={() => setOpen(false)} />
          </div>
          <Account onNavigate={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}
