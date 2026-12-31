import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Papa from "papaparse";
import { getPublicShareUrl, readPublicFilters } from "../lib/share-filters.js";
import { catalogEntries, CATEGORIES, INDEX_CATEGORIES, categoryPath, entryPath, findEntry, sitemapPaths, validSegment, decodeRouteSegment, homeFilterPath, detailDescription } from "../lib/catalog-seo.mjs";
const snapshot = JSON.parse(readFileSync(new URL("../public/catalog-snapshot.json", import.meta.url), "utf8"));
const entries = catalogEntries(snapshot.csv);
assert.equal(entries.length, Object.values(snapshot.counts).reduce((a,b)=>a+b,0));
assert.equal(new Set(entries.map(entryPath)).size, entries.length);
for (const e of entries) {
  assert.equal(findEntry(entries, e.category, e.season, e.name), e);
  assert.equal(new URL("https://heartopia.xny.tw"+entryPath(e)).pathname,entryPath(e));
  assert.ok(e.variants.every(fields=>fields.some(([key])=>key==="愛好等級")));
}
const paths = sitemapPaths(entries);
assert.equal(paths.length, entries.length+3+INDEX_CATEGORIES.length);
for(const c of INDEX_CATEGORIES) assert.ok(paths.includes(categoryPath(c.slug)));
assert.ok(paths.includes("/achievements"));
assert.ok(!paths.includes("/catalog/achievement"));
assert.equal(homeFilterPath("achievement"),"/achievements");
assert.equal(readPublicFilters("?cat=achievement").tab,"成就");
assert.equal(getPublicShareUrl("https://heartopia.xny.tw/?cat=achievement"),"https://heartopia.xny.tw/achievements");
assert.equal(getPublicShareUrl("https://heartopia.xny.tw/achievements"),"https://heartopia.xny.tw/achievements");
assert.ok(paths.includes("/guide"));
assert.equal(findEntry(entries,"fish","常駐","不存在"),null);
assert.equal(validSegment("含/斜線"),false);
assert.equal(validSegment(".."),false);
assert.equal(decodeRouteSegment(encodeURIComponent("河鱸")), "河鱸");
assert.equal(decodeRouteSegment("河鱸"), "河鱸");
assert.equal(decodeRouteSegment("%2F"), null);
assert.equal(decodeRouteSegment("%E5"), null);
const fixture = Papa.unparse([
  ["類型","Level","名稱","天氣","時間","地點","地區","TRUE","第 9 欄","常駐"],
  ["魚","1","???","晴天","1","河流","","FALSE","","常駐"],
  ["魚","1","未公開","晴天","1","","","FALSE","","妙想經營季"],
  ["鳥","11","紫背椋鳥","晴天","1","森林","","TRUE","0 - 6","常駐"],
  ["鳥","11","白腹紫椋鳥","晴天","1","森林","","TRUE","0 - 6","常駐"],
  ["烹飪","1","愛心小狗康寶藍","","","","","TRUE","牛奶","妙想經營季"],
]);
const custom = catalogEntries(fixture);
assert.equal(custom.length,2);
const bird = findEntry(custom,"bird","常駐","紫背椋鳥");
assert.equal(bird.name,"白腹紫椋鳥");
assert.equal(bird.variants.length,1);
assert.ok(detailDescription(bird,CATEGORIES.find(c=>c.slug==="bird")).includes("白腹紫椋鳥"));
assert.equal(new URL("https://heartopia.xny.tw"+homeFilterPath("bird",bird)).searchParams.get("q"),bird.name);
console.log("SEO tests passed: snapshot coverage, unique paths, aliases, unknown and pending entries, sitemap, home filters");
