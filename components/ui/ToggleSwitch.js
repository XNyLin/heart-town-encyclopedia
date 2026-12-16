"use client";

export default function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)}
      style={{ position:"relative", display:"inline-flex", alignItems:"center", justifyContent:"center", width:44, height:44, flexShrink:0, border:0, padding:0, background:"transparent", cursor:"pointer", touchAction:"manipulation" }}>
      <span aria-hidden="true" style={{ position:"relative", width:42, height:24, borderRadius:999, background:checked?"#19783e":"#767676", transition:"background .15s" }}>
        <span style={{ position:"absolute", width:20, height:20, top:2, left:checked?20:2, borderRadius:"50%", background:"#fff", transition:"left .15s", boxShadow:"0 1px 3px #0003" }} />
      </span>
    </button>
  );
}
