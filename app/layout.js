import { SITE_ORIGIN } from "@/lib/site-url";

export const metadata = {
  title: "心動小鎮圖鑑｜生物、烹飪、園藝與完成度查詢",
  description: "心動小鎮 Heartopia 玩家圖鑑工具，查詢魚類、昆蟲、鳥類、貝類、烹飪及園藝，依時段、天氣、地區、季節與愛好等級篩選，記錄星級、精通及圖鑑完成度。",
  alternates: { canonical: SITE_ORIGIN + "/" },
  robots: { index: true, follow: true },
  metadataBase: new URL(SITE_ORIGIN),
  openGraph: {
    title: "心動小鎮｜生物圖鑑",
    description: "查現在時段和天氣能抓什麼，還能記錄圖鑑完成度",
    type: "website",
    url: SITE_ORIGIN + "/",
    siteName: "心動小鎮｜生物圖鑑",
    locale: "zh_TW",
    images: [{ url: SITE_ORIGIN + "/share-preview", width: 1200, height: 630, alt: "Heartopia Encyclopedia" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "心動小鎮｜生物圖鑑",
    description: "查現在時段和天氣能抓什麼，還能記錄圖鑑完成度",
    images: [SITE_ORIGIN + "/share-preview"],
  },
  icons: { icon: { url: "/xny-heartopia.ico", type: "image/x-icon", sizes: "any" } },
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-TW">
      <head>
        <style>{`
          section > div[style*="grid-template-columns"] > div:last-child div[style*="border-top"] {
            max-height: 320px;
            overflow-y: auto;
            overscroll-behavior: contain;
            padding-right: 6px;
          }
        `}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}