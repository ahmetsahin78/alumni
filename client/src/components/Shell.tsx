"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import { useIsGuest } from "@/lib/auth";

/** Uygulama kabuğu. Ziyaretçinin karşılama sayfası tam genişliktir, kabuk kullanmaz. */
export default function Shell({ children }: { children: React.ReactNode }) {
  const guest = useIsGuest();
  const landing = usePathname() === "/" && guest;
  if (landing) return <main>{children}</main>;
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Navbar />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-8 py-9 max-sm:px-4 max-sm:py-6">{children}</main>
        <footer className="mx-auto w-full max-w-[1280px] px-8 pb-8 text-[13px] text-muted max-sm:px-4">
          AlumniTrack · İstanbul Üniversitesi Mezun Ağı · Beyazıt&apos;tan çıkan her yol burada kesişir.
        </footer>
      </div>
    </div>
  );
}
