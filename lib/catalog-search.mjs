const normalize = value => String(value ?? "").normalize("NFKC").toLowerCase().trim();
export function matchesCatalogKeyword(row, query, placeAliases = []) {
  const keyword = normalize(query);
  if (!keyword) return true;
  const fields = [row._name];
  if (["烹飪","園藝"].includes(row._type)) fields.push(row._note);
  else fields.push(row._place,row._area,...placeAliases);
  return fields.some(value => normalize(value).includes(keyword));
}
