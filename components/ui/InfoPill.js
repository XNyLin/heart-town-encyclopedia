"use client";

export default function InfoPill({ label, value, children, compact = false }) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: compact ? "4px" : "6px",
        padding: compact ? "8px 8px" : "8px 12px",
        borderRadius: "999px",
        background: "#f3f4f6",
        border: "1px solid #e5e7eb",
        fontSize: "13px",
        color: "#333",
        lineHeight: 1,
      }}
    >
      <span style={{ fontWeight: 700 }}>{label}</span>
      {(!compact || value) && <span>{value}</span>}
      {children}
    </div>
  );
}