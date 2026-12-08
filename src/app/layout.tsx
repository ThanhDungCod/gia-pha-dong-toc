import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Serif } from "next/font/google";
import "./globals.css";
import { FamilyProvider } from "@/components/FamilyProvider";
import Navbar from "@/components/Navbar";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const notoSerif = Noto_Serif({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
});

const SITE_TITLE = "Gia Phả Dòng Tộc | Lưu giữ cội nguồn";
const SITE_DESCRIPTION =
  "Website Gia phả điện tử: sơ đồ cây gia phả nhiều đời, lịch giỗ Âm - Dương lịch, tra cứu xưng hô và thư viện tư liệu dòng họ.";

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: "website",
    locale: "vi_VN",
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${notoSerif.variable}`}>
      <body className="min-h-screen bg-parchment-pattern text-[#2b2118] antialiased">
        <FamilyProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
          <footer className="no-print mt-12 border-t border-[#e2d5be] bg-[#f3ead8]/70 py-6 text-center text-xs text-[#6b5b4b]">
            <div className="mx-auto max-w-7xl px-4">
              Gia Phả Điện Tử Dòng Tộc
            </div>
          </footer>
        </FamilyProvider>
      </body>
    </html>
  );
}
