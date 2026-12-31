import { SITE_ORIGIN, SITE_TITLE, SITE_SHARE_DESCRIPTION } from "@/lib/site-url";

export const metadata = {
  title: SITE_TITLE,
  description: "心動小鎮 Heartopia 圖鑑：魚、蟲、鳥、貝、烹飪、園藝、成就查詢。依條件篩選，記錄星級、精通及成就達成進度。",
  alternates: { canonical: SITE_ORIGIN + "/" },
  robots: { index: true, follow: true },
  metadataBase: new URL(SITE_ORIGIN),
  openGraph: {
    title: SITE_TITLE,
    description: SITE_SHARE_DESCRIPTION,
    type: "website",
    url: SITE_ORIGIN + "/",
    siteName: SITE_TITLE,
    locale: "zh_TW",
    images: [{ url: SITE_ORIGIN + "/share-preview", width: 1200, height: 630, alt: "Heartopia Encyclopedia" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_SHARE_DESCRIPTION,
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