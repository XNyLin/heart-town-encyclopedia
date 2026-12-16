const normalize = value => String(value ?? "").normalize("NFKC").toLowerCase().trim();
export function matchesCatalogKeyword(row, query, placeAliases = []) {
  const keyword = normalize(query);
  if (!keyword) return true;
  const fields = [row._name];
  if (["烹飪","園藝"].includes(row._type)) fields.push(row._note);
  else fields.push(row._place,row._area,...placeAliases);
  if (fields.some(value => normalize(value).includes(keyword))) return true;
  // The flower source uses single-character color names (e.g. 粉), not 粉色.
  if (row._type === "園藝" && row._gardenCategory === "花卉") {
    const color = keyword === "粉紅色" || keyword === "粉紅" ? "粉" : keyword.replace(/色$/, "");
    if (/^[紅黃白橙粉黑桃紫綠藍]$/.test(color)) {
      return normalize(row._note).split(/[\s/、,，]+/).includes(color);
    }
  }
  return false;
}
