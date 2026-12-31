import { SITE_ORIGIN, SITE_TITLE } from "@/lib/site-url";
import { CHANGELOG } from "@/lib/changelog";
import { panelStyle } from "@/styles/bioStyles";

export const metadata = {
  title: "使用教學｜" + SITE_TITLE,
  description: "心動小鎮圖鑑完整使用教學：圖鑑分類、搜尋篩選、收藏進度、成就圖鑑、多角色、備份換機與分享。",
  alternates: { canonical: SITE_ORIGIN + "/guide" },
  openGraph: { title: "使用教學｜" + SITE_TITLE, description: "查圖鑑、記進度、管理角色與備份的完整操作指南。", url: SITE_ORIGIN + "/guide", type: "website" },
};

const categories = [
  ["全部生物", "同時查詢魚、蟲、鳥、貝四類生物。"],
  ["🐟 魚", "查詢釣魚等級、出沒水域、時段、天氣、魚影與備註。"],
  ["🐞 蟲", "查詢捕蟲等級、分布地點、時段、天氣與捕捉備註。"],
  ["🕊 鳥", "查詢觀鳥等級、出沒條件與拍攝備註；注意拍攝動作和出沒時段是不同資訊。"],
  ["🐚 貝", "查詢海洋清潔等級、地點、時段與天氣等資訊。"],
  ["🍽️ 烹飪", "查看食譜、食材、等級、星級及精通紀錄。"],
  ["🪏 園藝", "查看作物與花卉、收成時間、花色及收藏紀錄。"],
  ["🏆 成就", "查詢成就名稱、達成方法、稱號及提示，勾選達成狀態。"],
  ["🐱 貓", "點選品種切換貓咪圖鑑，或查看全部品種。"],
  ["🐶 狗", "站內趣味互動分頁，不列入收藏總進度。"],
];

const chapters = [
  ["categories", "圖鑑分類"],
  ["search", "搜尋與篩選"],
  ["collection", "星級與精通"],
  ["achievements", "成就圖鑑"],
  ["roles", "一機多號"],
  ["backup", "備份與換機"],
  ["sharing", "分享圖鑑"],
  ["faq", "常見問題與回報"],
];

function Section({ id, title, children }) {
  return <section id={id} className="guide-section" style={panelStyle}>
    <h2>{title}</h2>
    {children}
  </section>;
}

export default function GuidePage() {
  return (
    <main className="ht-guide">
      <style>{`
        .ht-guide{min-height:100vh;background:#f7f7f7;color:#111;padding:28px 16px 32px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif;line-height:1.75;font-size:15px;box-sizing:border-box}
        .ht-guide *{box-sizing:border-box}
        .ht-guide a{color:#333;text-underline-offset:3px}
        .ht-guide a:focus-visible{outline:2px solid #1565c0;outline-offset:3px}
        .guide-container{max-width:1000px;margin:0 auto;min-width:0}
        .guide-header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:20px}
        .guide-header h1{font-size:34px;line-height:1.2;letter-spacing:-.02em;margin:0 0 4px;font-weight:800}
        .guide-subtitle{color:#666;font-size:14px;margin:0}
        .guide-return{display:inline-flex;min-height:40px;padding:8px 14px;align-items:center;border:1px solid #ddd;border-radius:8px;background:#fff;font-size:13px;font-weight:700;text-decoration:none;white-space:nowrap}
        .guide-index{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px}
        .guide-index a{display:inline-flex;align-items:center;min-height:36px;background:#fff;border:1px solid #ddd;border-radius:999px;padding:5px 12px;text-decoration:none;font-size:13px;font-weight:600}
        .guide-section{padding:20px 24px;margin-bottom:14px;scroll-margin-top:16px;overflow-wrap:anywhere}
        .guide-section h2{font-size:21px;line-height:1.4;margin:0 0 12px;font-weight:800}
        .guide-section h3{font-size:16px;margin:18px 0 4px}
        .guide-section p{margin:0 0 10px;color:#444}
        .guide-section p:last-child{margin-bottom:0}
        .guide-section ul,.guide-section ol{padding-left:1.4em;margin:8px 0 12px;color:#444}
        .guide-section li+li{margin-top:6px}
        .guide-categories{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 22px;margin:0}
        .guide-categories div{border-top:1px solid #eee;padding:10px 0}
        .guide-categories dt{font-weight:700}
        .guide-categories dd{margin:2px 0 0;color:#555;font-size:14px}
        .guide-note{background:#f3f4f6;border-left:3px solid #555;border-radius:6px;padding:10px 12px;line-height:1.65;margin:12px 0;font-size:14px;color:#333}
        .guide-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#666;font-size:12px;margin-top:20px}
        @media(max-width:768px){.ht-guide{padding:12px 12px 24px;font-size:14px}.guide-header h1{font-size:24px}.guide-section{padding:16px}.guide-section h2{font-size:19px}.guide-categories{grid-template-columns:1fr}.guide-index{gap:6px}}
      `}</style>
      <div className="guide-container">
        <header className="guide-header">
          <div><h1>圖鑑使用教學</h1><p className="guide-subtitle">{SITE_TITLE} · {CHANGELOG[0].version}</p></div>
          <a className="guide-return" href="/">← 返回圖鑑</a>
        </header>
        <nav aria-label="教學目錄" className="guide-index">
          {chapters.map(([id, title]) => <a key={id} href={"#" + id}>{title}</a>)}
        </nav>
        <Section id="categories" title="圖鑑分類">
          <p>在首頁選擇想查詢的分類。常駐與各慶典／潮流季資料分組顯示，當期活動預設展開，其他活動可自行展開。</p>
          <dl className="guide-categories">{categories.map(([name, description]) => <div key={name}><dt>{name}</dt><dd>{description}</dd></div>)}</dl>
        </Section>
        <Section id="search" title="搜尋與篩選">
          <h3>現在能抓什麼</h3>
          <p>在全部生物、魚、蟲、鳥或貝分頁點「現在能抓什麼」，確認遊戲內的天氣，依裝置時間、當期季節及目前角色的愛好等級自動篩選。可切換全部可取得、未滿星或未精通；星級與精通紀錄變更會即時反映。未滿星依該生物的實際最高星數判斷，未精通只列有精通項目的生物。</p>
          <p>特殊事件、尚未解鎖及資料缺漏的條件不列入即時清單；實際出沒仍以遊戲為準。搜尋、地區、地點與等級可再縮小範圍。關閉模式可回到原本時段、天氣、季節與收藏篩選；即時模式本身不會儲存或包含在分享連結。</p>
          <h3>搜尋</h3>
          <p>直接輸入名稱或地點；烹飪分頁可查料理與食材，園藝分頁可查名稱、花色或收成時間，成就分頁可查成就名稱、稱號、達成方法或提示。按搜尋欄的 × 清空關鍵字。</p>
          <h3>篩選</h3>
          <ul>
            <li><strong>時段：</strong>「自動」依裝置目前時間篩選，可改為全部、清晨（00–06）、上午（06–12）、下午（12–18）、晚上（18–24）。</li>
            <li><strong>天氣：</strong>依遊戲內當下天氣手動選擇晴天、雨／雪或彩虹；也可查看全部天氣。</li>
            <li><strong>地區與地點：</strong>縮小查詢範圍；可點選圖鑑中可互動的地點，按「全部位置」清除。</li>
            <li><strong>季節：</strong>選擇常駐或指定慶典／潮流季。</li>
            <li><strong>愛好等級：</strong>設定自己的愛好等級，查看對應條件的圖鑑；在「全部生物」中展開愛好等級分別設定。</li>
            <li><strong>隱藏滿星／隱藏精通：</strong>專注於尚未完成的項目。</li>
          </ul>
          <p>按「篩選」展開或收合設定。已套用的條件會顯示在搜尋區，可按個別條件的 × 移除。需要重新查詢時使用「重置篩選」。</p>
          <p>列表可切換等級排序；園藝作物另外支援收成時間由短到長、由長到短或原始順序。</p>
          <div className="guide-note"><strong>查不到資料？</strong> 先確認分類、季節、等級與「隱藏滿星／隱藏精通」，將時段改為全部，或重置篩選。</div>
          <p>例：想找現在能捕捉的蟲，選「蟲」，時段設為自動、天氣選遊戲當下天氣，再設定捕蟲等級與地區。</p>
        </Section>
        <Section id="collection" title="星級與精通">
          <ol>
            <li>找到已取得的圖鑑項目，點選對應星星即可記錄目前星級，例如點第三顆星記為 3 星。</li>
            <li>要調整星級，直接點選另一顆星；再次點選目前星級會清除該筆星級紀錄。</li>
            <li>已在遊戲內完成精通的項目，可勾選「精通」；取消勾選即可更正。沒有精通的項目不必操作。</li>
          </ol>
          <p>「常駐圖鑑進度」顯示所有常駐圖鑑已收集／總星數、各分類完成度，不受搜尋與篩選影響；「圖鑑筆數」包含慶典／潮流季資料，兩者統計範圍不同。</p>
          <div className="guide-note">星級和精通都需要手動記錄，網站不會自動讀取遊戲帳號進度。</div>
        </Section>
        <Section id="achievements" title="成就圖鑑">
          <ol>
            <li>在首頁選擇「🏆 成就」，查閱成就名稱、達成方法、稱號與可用的隱藏成就提示。</li>
            <li>輸入關鍵字搜尋，或切換「全部狀態」、「已達成」、「未達成」篩選清單。</li>
            <li>在遊戲內達成成就後，勾選該列左方的方框；再次點選可取消勾選。</li>
            <li>上方進度條顯示目前角色的已達成數／成就總數，不受搜尋或狀態篩選影響，並與圖鑑星級進度分開統計。</li>
          </ol>
          <div className="guide-note">成就紀錄需要手動勾選，儲存於目前瀏覽器的目前角色，不會自動讀取遊戲帳號。可透過 JSON 備份保留紀錄。</div>
          <p>只想查閱成就條件，也可開啟<a href="/catalog/achievement">成就圖鑑索引</a>；若要記錄達成進度，請<a href="/?cat=achievement">開啟成就圖鑑工具</a>。</p>
        </Section>
        <Section id="roles" title="一機多號">
          <p>首頁標題下方的「角色」選單可在同一個瀏覽器管理多個遊戲角色。每個角色的星級、精通、成就達成紀錄及篩選設定各自獨立。</p>
          <ul>
            <li><strong>新增：</strong>輸入角色名稱，按「儲存」，網站會切換至新角色。</li>
            <li><strong>切換：</strong>從角色下拉選單選擇要使用的角色。</li>
            <li><strong>改名：</strong>選取角色後按「改名」，輸入新名稱並儲存，不影響原紀錄。</li>
            <li><strong>刪除：</strong>確認後移除目前角色，刪除前會自動下載全部角色備份；只剩一個角色時不能刪除。</li>
          </ul>
          <div className="guide-note">記錄進度或匯入單角色備份前，先確認目前選中的角色。</div>
        </Section>
        <Section id="backup" title="備份與換機">
          <div className="guide-note"><strong>請定期備份：</strong>收藏與成就進度只存於目前瀏覽器，不是雲端帳號；換裝置、換瀏覽器、換網址或清除網站資料前務必先匯出。</div>
          <h3>匯出備份</h3>
          <ol>
            <li>在搜尋區點「備份／換機」，或在常駐圖鑑進度點「備份／轉移」。</li>
            <li>選擇「單角色（目前角色）」或「全部角色」。備份所有角色時記得選後者；成就勾選紀錄也會包含於角色備份中。</li>
            <li>按「匯出 JSON」，將下載的檔案保存在檔案 App 或其他安全位置。</li>
          </ol>
          <h3>匯入與還原</h3>
          <ol>
            <li>新裝置開啟本站並確認目前角色，再按「匯入 JSON」選取備份。</li>
            <li>確認匯入預覽的角色、星級、精通筆數與備份時間（依目前裝置的本地時間顯示）。</li>
            <li>選擇「合併」或「覆蓋」，勾選確認，再按「確認匯入」。</li>
          </ol>
          <p><strong>合併：</strong>保留較高星級及全部精通，保留現有設定；<strong>覆蓋：</strong>用備份取代目前角色紀錄，全部角色備份則會替換所有角色與設定。若不確定，先使用合併並保留一份原備份。</p>
          <p>舊版 JSON 相容匯入至目前角色。若原紀錄在舊網站，展開「舊站進度移轉」，以原瀏覽器前往對應舊站匯出，再回本站匯入。匯入前會保留操作前備份，可於有提供時點「下載操作前備份」。</p>
        </Section>
        <Section id="sharing" title="分享圖鑑">
          <ul>
            <li><strong>分享網站：</strong>點首頁標題旁的「分享」，可分享目前公開篩選條件的連結，不會附帶私人收藏紀錄。</li>
            <li><strong>分享進度：</strong>在常駐圖鑑進度點「分享」，可分享／複製完成度文字，或分享／儲存進度圖片。</li>
          </ul>
          <p>分享不等於備份；要保留完整收藏紀錄，請使用 JSON 備份功能。</p>
        </Section>
        <Section id="faq" title="常見問題與回報">
          <h3>重新整理後，為什麼篩選還在？</h3>
          <p>網站會記住目前角色的篩選設定，方便下次繼續查詢；按「重置篩選」即可清除。</p>
          <h3>為什麼換手機後看不到原進度？</h3>
          <p>紀錄保存在原裝置的瀏覽器內。請從原裝置匯出 JSON，再於新裝置匯入。</p>
          <h3>資料顯示錯誤或有缺漏？</h3>
          <p>回到首頁最下方點「回報／補充」，選擇資料補充或錯誤回報，填寫分類、名稱與說明後送出。</p>
        </Section>
        <footer className="guide-footer"><a className="guide-return" href="/">← 返回圖鑑</a><a href="/catalog">分類索引</a><span>玩家自製，非官方網站｜Powered By <a href="https://XNy.tw" target="_blank" rel="noopener noreferrer">X.Ny</a></span></footer>
      </div>
    </main>
  );
}
