"use client";

import { useState } from "react";
import { getPublicShareUrl } from "@/lib/share-filters";

import { SITE_TITLE, SITE_SHARE_DESCRIPTION } from "@/lib/site-url";

export default function ShareButton() {
  const [status, setStatus] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function shareSite() {
    if (busy) return;
    setBusy(true);
    setStatus("");
    setManualUrl("");
    // Share only validated public filters, excluding personal records and unrelated parameters.
    const url = getPublicShareUrl(window.location.href);
    const data = { title: SITE_TITLE, text: SITE_SHARE_DESCRIPTION, url };

    try {
      if (typeof navigator.share === "function") {
        try {
          await navigator.share(data);
          return;
        } catch (error) {
          if (error?.name === "AbortError") return;
          // Fall back to copying if the native share operation is unavailable.
        }
      }
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(url);
          setStatus("連結已複製");
          return;
        } catch {
          // Clipboard access may be denied; provide a manually selectable URL.
        }
      }
      setManualUrl(url);
      setStatus("請手動複製連結");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: "6px", maxWidth: "100%" }}>
      <button type="button" onClick={shareSite} disabled={busy} aria-label="分享圖鑑網站"
        style={{ display: "inline-flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap", border: "1px solid #ddd", borderRadius: "8px", background: "#fff", color: "#333", padding: "7px 10px", fontSize: "13px", fontWeight: 600, cursor: busy ? "wait" : "pointer" }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 16V3m-5 5 5-5 5 5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>
        </svg>
        分享
      </button>
      <span role="status" aria-live="polite" style={{ fontSize: "12px", color: "#555" }}>{status}</span>
      {manualUrl && <input aria-label="網站分享連結" readOnly value={manualUrl} onFocus={(event) => event.target.select()} style={{ width: "100%", minWidth: 0, fontSize: "12px" }} />}
    </span>
  );
}
