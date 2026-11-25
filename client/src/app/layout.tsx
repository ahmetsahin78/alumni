import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import Navbar from "@/components/Navbar";
import { AuthProvider } from "@/lib/auth";
import "@/styles/globals.css";

const dmSans = DM_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AlumniTrack — İstanbul Üniversitesi Mezun Ağı",
  description: "Beyazıt'tan çıkan her yol burada kesişir: mezun dizini, mentorluk, iş ilanları ve etkinlikler.",
  icons: { icon: "/mark.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={dmSans.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-ground font-sans text-ink">
        <AuthProvider>
          <div className="flex min-h-screen flex-col lg:flex-row">
            <Navbar />
            <div className="flex min-w-0 flex-1 flex-col">
              <main className="mx-auto w-full max-w-[1280px] flex-1 px-8 py-9 max-sm:px-4 max-sm:py-6">{children}</main>
              <footer className="mx-auto w-full max-w-[1280px] px-8 pb-8 text-[13px] text-muted max-sm:px-4">
                AlumniTrack · İstanbul Üniversitesi Mezun Ağı · Beyazıt&apos;tan çıkan her yol burada kesişir.
              </footer>
            </div>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
