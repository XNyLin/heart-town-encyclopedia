// Normalize the catalog's duration text without changing its displayed value.
// An unknown or ambiguous duration is always sorted after known durations.
export function parseHarvestMinutes(value) {
  const text = String(value ?? "").normalize("NFKC").replace(/\s+/g, "");
  if (!text) return null;
  const units = /([0-9]+(?:\.[0-9]+)?)(分鐘|分鍾|分钟|小時|小时|天|日|分)/gy;
  let total = 0;
  let end = 0;
  let match;
  while ((match = units.exec(text)) !== null) {
    const unit = match[2];
    const multiplier = unit === "天" || unit === "日" ? 1440 : unit === "小時" || unit === "小时" ? 60 : 1;
    total += Number(match[1]) * multiplier;
    end = units.lastIndex;
  }
  return end === text.length && Number.isFinite(total) && total > 0 ? total : null;
}

export function sortRowsByHarvestTime(rows, order) {
  if (order !== "asc" && order !== "desc") return rows;
  return rows.map(row => ({ row, minutes: parseHarvestMinutes(row._note) }))
    .sort((a, b) => {
      if (a.minutes === null) return b.minutes === null ? 0 : 1;
      if (b.minutes === null) return -1;
      return order === "asc" ? a.minutes - b.minutes : b.minutes - a.minutes;
    })
    .map(({ row }) => row);
}
