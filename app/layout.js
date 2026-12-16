export const metadata = {
  title: "心動小鎮｜生物圖鑑",
  description: "依時段、天氣、地區與愛好等級查詢心動小鎮圖鑑，記錄星級、精通及完成度。",
  metadataBase: new URL("https://heart-town-encyclopedia.vercel.app"),
  openGraph: {
    title: "心動小鎮｜生物圖鑑",
    description: "查現在時段和天氣能抓什麼，還能記錄圖鑑完成度",
    type: "website",
    locale: "zh_TW",
    images: [{ url: "/share-preview", width: 1200, height: 630, alt: "Heartopia Encyclopedia" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "心動小鎮｜生物圖鑑",
    description: "查現在時段和天氣能抓什麼，還能記錄圖鑑完成度",
    images: ["/share-preview"],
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