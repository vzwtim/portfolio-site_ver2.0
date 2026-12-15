import React from "react";
import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "../globals.css";
import ClientLayout from "@/components/ClientLayout";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: "800",
  display: "swap",
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://portfolio-site-ver2.vercel.app"),
  title: {
    default: "ぼくは五目飯 | 馬場雄大のポートフォリオ",
    template: "%s | ぼくは五目飯（馬場雄大）",
  },
  description: "馬場雄大（Yudai Baba）のポートフォリオ「ぼくは五目飯」。不動産開発 × 建築研究 × デジタル制作。東京時間マップ「東京の距離 / TOKYO TIME WARP」、今市U35実践アイデアコンペの運営、鉄道LEDマップ基板などを掲載。",
  keywords: [
    "馬場雄大",
    "馬場 雄大",
    "Yudai Baba",
    "ぼくは五目飯",
    "僕は五目飯",
    "ポートフォリオ",
    "不動産開発",
    "建築",
    "東京時間マップ",
    "東京の距離",
    "今市U35",
  ],
  authors: [{ name: "馬場雄大", url: "https://portfolio-site-ver2.vercel.app/about" }],
  creator: "馬場雄大",
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  verification: { google: "ne2GUStjckRVu78IEYrlkiKm8oRMX3fKxq3nw6ikKB4" },
  applicationName: "ぼくは五目飯",
  icons: {
    icon: [
      { url: "/icon", type: "image/png", sizes: "512x512" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon", type: "image/png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: "https://portfolio-site-ver2.vercel.app",
    siteName: "ぼくは五目飯",
    title: "ぼくは五目飯 | 馬場雄大のポートフォリオ",
    description: "不動産開発 × 建築研究 × デジタル制作。場所と人の新しい可能性をつくっています。",
    images: [{ url: "/images/mv_gomoku_1.jpg", alt: "器に盛り付けた五目飯" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ぼくは五目飯 | 馬場雄大のポートフォリオ",
    description: "不動産開発 × 建築研究 × デジタル制作。東京時間マップ、今市U35、鉄道LEDマップ基板などを掲載。",
    images: ["/images/mv_gomoku_1.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

import { ThemeProvider } from "@/context/ThemeContext";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <html lang="ja" className={montserrat.variable}>
      <body suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": "https://portfolio-site-ver2.vercel.app/#website",
                  url: "https://portfolio-site-ver2.vercel.app/",
                  name: "ぼくは五目飯",
                  alternateName: ["僕は五目飯", "馬場雄大のポートフォリオ"],
                  inLanguage: "ja",
                  publisher: { "@id": "https://portfolio-site-ver2.vercel.app/#person" },
                },
                {
                  "@type": "Person",
                  "@id": "https://portfolio-site-ver2.vercel.app/#person",
                  name: "馬場雄大",
                  alternateName: ["馬場 雄大", "Yudai Baba", "ぼくは五目飯"],
                  url: "https://portfolio-site-ver2.vercel.app/about",
                  image: "https://portfolio-site-ver2.vercel.app/images/mv_gomoku_1.jpg",
                  description:
                    "不動産開発 × 建築研究 × デジタル制作。東京時間マップ「東京の距離 / TOKYO TIME WARP」の作者。",
                  alumniOf: [
                    { "@type": "CollegeOrUniversity", name: "東京大学 工学部 建築学科" },
                    {
                      "@type": "CollegeOrUniversity",
                      name: "東京大学大学院 新領域創成科学研究科",
                    },
                  ],
                  knowsAbout: ["不動産開発", "建築", "都市計画", "地図", "デジタル制作"],
                  sameAs: [
                    "https://github.com/vzwtim",
                    "https://www.instagram.com/mapl.ab/",
                    "https://www.instagram.com/babachan_1222/",
                    "https://www.youtube.com/@vzwtim",
                  ],
                },
              ],
            }),
          }}
        />
        <ThemeProvider>
          <ClientLayout>
            {children}
          </ClientLayout>
        </ThemeProvider>
      </body>
    </html>
  );
}
