import type { Metadata } from "next";
import Shell from "@/components/Shell";
import { AuthProvider } from "@/lib/auth";
import "@/styles/globals.css";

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
    <html lang="tr" suppressHydrationWarning>
      <body className="min-h-screen bg-ground font-sans text-ink">
        {/* Oturumu olan kullanıcıya karşılama sayfası bir an görünmesin (Landing.module.css) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("alumni_token"))document.documentElement.dataset.session=""}catch(e){}`,
          }}
        />
        <AuthProvider>
          <Shell>{children}</Shell>
        </AuthProvider>
      </body>
    </html>
  );
}
