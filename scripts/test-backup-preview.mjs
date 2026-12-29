import assert from "node:assert/strict";
import { formatBackupPreviewTime } from "../lib/backup-preview-time.mjs";

const originalTZ = process.env.TZ;
try {
  const value = "2026-12-29T18:35:27.123Z";
  process.env.TZ = "Asia/Taipei";
  assert.equal(formatBackupPreviewTime(value), "2026/12/30 02:35:27");
  assert.equal(formatBackupPreviewTime("2026-12-29T12:57:00Z"), "2026/12/29 20:57:00");
  assert.equal(formatBackupPreviewTime("2026-12-30T02:35:27+08:00"), "2026/12/30 02:35:27");
  assert.equal(formatBackupPreviewTime("2024-02-29T00:00:00Z"), "2024/02/29 08:00:00");
  process.env.TZ = "UTC";
  assert.equal(formatBackupPreviewTime(value), "2026/12/29 18:35:27");
  process.env.TZ = "America/New_York";
  assert.equal(formatBackupPreviewTime("2026-07-01T01:35:27Z"), "2026/06/30 21:35:27");
  assert.equal(formatBackupPreviewTime("2026-12-29T02:35:27Z"), "2026/12/28 21:35:27");
  for (const invalid of [undefined, null, "", 123, "invalid", "2026-12-29", "2026-12-29T18:35:27", "2026-02-30T00:00:00Z", "2026-02-29T00:00:00Z", "2026-13-01T00:00:00Z"]) {
    assert.equal(formatBackupPreviewTime(invalid), null);
  }
  assert.equal(value, "2026-12-29T18:35:27.123Z");
  console.log("Backup preview local time, explicit offset, rollover, daylight saving, legacy/invalid timestamp passed.");
} finally {
  if (originalTZ === undefined) delete process.env.TZ;
  else process.env.TZ = originalTZ;
}
