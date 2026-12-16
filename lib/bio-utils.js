import Papa from "papaparse";

export function parseCSV(text) {
  const result = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header, index) => {
      const key = String(header ?? "").trim();
      if (index === 7 && key === "TRUE") return "精通";
      if (index === 8 && key === "第 9 欄") return "Note";
      if (index === 9 && key === "常駐") return "季節";
      return key;
    },
  });

  return result.data.map((row) => {
    const cleanedRow = {};

    Object.keys(row).forEach((key) => {
      cleanedRow[String(key || "").trim()] =
        typeof row[key] === "string"
          ? row[key].replace(/\r\n?/g, "\n")
          : row[key];
    });

    return cleanedRow;
  });
}

export function normalizeText(value) {
  return String(value || "").replace(/\s+/g, "").trim();
}

export function getField(row, keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== "") {
      return row[key];
    }
  }
  return "";
}

export function matchesWeather(cellValue, selectedWeather) {
  if (selectedWeather === "全部") return true;
  const text = normalizeText(cellValue);
  if (["雨/雪", "雨/雪天", "雨天", "雪天"].includes(selectedWeather)) {
    return ["雨/雪天", "雨／雪天", "雨/雪", "雨／雪", "雨天", "雪天"].some((weather) => text.includes(weather));
  }
  return text.includes(normalizeText(selectedWeather));
}

export function matchesPeriod(cellValue, currentPeriod) {
  if (currentPeriod === "全部") return true;
  const digitsOnly = normalizeText(cellValue).replace(/[^\d]/g, "");
  return digitsOnly.includes(String(currentPeriod));
}

export function matchesArea(cellValue, selectedArea) {
  if (selectedArea === "全部") return true;
  return normalizeText(cellValue).includes(selectedArea);
}

export function getPeriodName(period) {
  const map = {
    "1": "清晨",
    "2": "上午",
    "3": "下午",
    "4": "晚上",
  };
  return map[String(period)] || "";
}

export function getCurrentTimeInfo(date) {
  const hour = date.getHours();
  const minute = date.getMinutes();

  let period = "1";
  if (hour >= 6 && hour < 12) period = "2";
  else if (hour >= 12 && hour < 18) period = "3";
  else if (hour >= 18) period = "4";

  return {
    period,
    periodName: getPeriodName(period),
    timeText: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  };
}

export function formatPeriodDisplay(cellValue) {
  const digitsOnly = String(cellValue || "")
    .replace(/\s+/g, "")
    .replace(/[^\d]/g, "");

  const uniquePeriods = [...new Set(digitsOnly.split("").filter(Boolean))].sort();

  if (uniquePeriods.length === 0) return "";

  const joined = uniquePeriods.join("");

  const mergedMap = {
    "1": "00:00 - 06:00",
    "2": "06:00 - 12:00",
    "3": "12:00 - 18:00",
    "4": "18:00 - 24:00",

    "12": "00:00 - 12:00",
    "23": "06:00 - 18:00",
    "34": "12:00 - 24:00",
    "14": "18:00 - 06:00",

    "123": "00:00 - 18:00",
    "234": "06:00 - 24:00",
    "124": "18:00 - 12:00",
    "134": "12:00 - 06:00",

    "1234": "全天",
  };

  return mergedMap[joined] || cellValue;
}

export function formatWeatherDisplay(cellValue) {
  const text = normalizeText(cellValue);
  const hasRainOrSnow = ["雨/雪天", "雨／雪天", "雨/雪", "雨／雪", "雨天", "雪天"]
    .some((weather) => text.includes(weather));

  if (text.includes("彩虹") && text.includes("晴天") && hasRainOrSnow) {
    return "全天氣";
  }

  const result = [];
  if (text.includes("彩虹")) result.push("🌈");
  if (text.includes("晴天")) result.push("☀️");
  if (hasRainOrSnow) result.push("☔️⛄️");

  return result.length > 0 ? result.join(" ") : cellValue;
}

export function getUniqueSortedLevels(rows, type) {
  const values = rows
    .filter((row) => getField(row, ["類型"]) === type)
    .map((row) => Number(getField(row, ["Level", "等級"])))
    .filter((value) => !Number.isNaN(value));

  return [...new Set(values)].sort((a, b) => a - b);
}

export function sortRowsByLevel(rows, order) {
  if (order === "none") return rows;

  const cloned = [...rows];
  cloned.sort((a, b) => {
    const aLevel = Number(getField(a, ["Level", "等級"])) || 0;
    const bLevel = Number(getField(b, ["Level", "等級"])) || 0;
    return order === "asc" ? aLevel - bLevel : bLevel - aLevel;
  });

  return cloned;
}

export function getNextLevelSort(current) {
  if (current === "none") return "asc";
  if (current === "asc") return "desc";
  return "none";
}

export function getLevelSortIcon(current) {
  if (current === "asc") return "↑";
  if (current === "desc") return "↓";
  return "↕";
}

export function isMasteryEligible(row) {
  const value = getField(row, ["精通"]);
  return value === true || (typeof value === "string" && value.trim().toUpperCase() === "TRUE");
}

export function getMasteryKey(row) {
  return JSON.stringify([
    getField(row, ["季節"]),
    getField(row, ["類型"]),
    getField(row, ["名稱"]),
  ]);
}

export function getMaxStars(name) {
  return ["破損的海貝", "詭異的食物", "詭異的飲料"].includes(name) ? 1 : 5;
}


// Bird note time ranges describe wing-spreading or head rotation, not appearance periods.
export function formatBirdNoteDisplay(value) {
  const original = String(value ?? "");
  const rotatesHead = /📷[ \t]*旋轉頭部/u.test(original);
  const label = rotatesHead ? "📷 旋轉頭部" : "📷 展翅";
  let labeled = false;
  const lines = original.split("\n").map(line =>
    line.replace(/^([ \t]*)(?:(?:📷[ \t]*)?展翅[：:]?[ \t]*|📷[ \t]*旋轉頭部[：:]?[ \t]*)?((?:[01]?\d|2[0-4])(?::[0-5]\d)?)[ \t]*[-–—~～][ \t]*((?:[01]?\d|2[0-4])(?::[0-5]\d)?)(?![\d:])/u,
      (match, indent, start, end) => {
        const formatTime = time => {
          const [hour, minute = "00"] = time.split(":");
          return hour.padStart(2, "0") + ":" + minute;
        };
        if ([start, end].some(time => time.startsWith("24:") && time !== "24:00")) return match;
        labeled = true;
        return indent + label + " " + formatTime(start) + "–" + formatTime(end);
      })
  );
  return (rotatesHead && labeled ? lines.filter(line => !/^[ \t]*📷[ \t]*旋轉頭部[ \t]*$/u.test(line)) : lines).join("\n");
}
