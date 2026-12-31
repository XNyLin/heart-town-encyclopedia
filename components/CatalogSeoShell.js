import { SITE_TITLE } from "@/lib/site-url";
import { INDEX_CATEGORIES, categoryPath } from "@/lib/catalog-seo.mjs";

export default function CatalogSeoShell({ children, active }) {
  return (
    <main className="seo-catalog">
      <style>{`
        .seo-catalog{min-height:100vh;background:#f7f7f7;color:#111;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif;padding:24px 16px 36px;line-height:1.65;box-sizing:border-box}
        .seo-catalog *{box-sizing:border-box}
        .seo-wrap{max-width:960px;margin:auto}
        .seo-top,.seo-nav,.seo-actions{display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap}
        .seo-top{justify-content:space-between;margin-bottom:20px;font-size:14px}
        .seo-catalog a{color:#242424;text-underline-offset:3px}
        .seo-catalog a:focus-visible{outline:2px solid #1565c0;outline-offset:3px}
        .seo-nav{margin:0 0 22px}
        .seo-nav a,.seo-action{padding:7px 12px;min-height:38px;border:1px solid #ddd;background:white;border-radius:8px;text-decoration:none;display:inline-flex;align-items:center;font-size:14px}
        .seo-nav a[aria-current=page]{background:#222;color:white;border-color:#222}
        .seo-catalog h1{font-size:30px;line-height:1.3;margin:0 0 10px;overflow-wrap:anywhere}
        .seo-catalog h2{font-size:20px;margin:0 0 12px}
        .seo-catalog p{margin:0 0 16px;color:#555}
        .seo-section{padding:20px;margin:16px 0;border:1px solid #e4e4e4;border-radius:12px;background:white}
        .seo-list{list-style:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 16px;padding:0;margin:0}
        .seo-list li{border-top:1px solid #eee;padding:8px 0;overflow-wrap:anywhere}
        .seo-list a{display:block;min-height:30px}
        .seo-fields{margin:0}
        .seo-fields div{display:grid;grid-template-columns:minmax(88px,1fr) minmax(0,3fr);gap:12px;border-top:1px solid #eee;padding:10px 0}
        .seo-fields dt{font-weight:600}.seo-fields dd{margin:0;white-space:pre-line;overflow-wrap:anywhere}
        .seo-footer{font-size:12px;color:#666;margin-top:24px}
        @media(max-width:600px){.seo-catalog{padding:14px 12px 28px}.seo-catalog h1{font-size:24px}.seo-section{padding:14px}.seo-list{grid-template-columns:repeat(2,minmax(0,1fr))}.seo-fields div{grid-template-columns:84px minmax(0,1fr)}}
      `}</style>
      <div className="seo-wrap">
        <header className="seo-top"><a href="/">{SITE_TITLE}</a><a href="/guide">使用教學</a></header>
        <nav className="seo-nav" aria-label="圖鑑分類索引">
          <a href="/catalog" aria-current={active ? undefined : "page"}>分類索引</a>
          {INDEX_CATEGORIES.map(c => <a key={c.slug} href={categoryPath(c.slug)} aria-current={active===c.slug ? "page" : undefined}>{c.title}</a>)}
        </nav>
        {children}
        <footer className="seo-footer">非官方｜圖鑑資料由 X.Ny 於遊戲內核對與整理 · <a href="/">返回圖鑑工具</a></footer>
      </div>
    </main>
  );
}
