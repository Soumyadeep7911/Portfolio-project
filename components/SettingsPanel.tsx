"use client";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ACCENTS, useSite } from "./SiteProvider";
import type { Tier } from "./SiteProvider";
import StatsPanel from "./StatsPanel";

const TIERS: { id: Tier; label: string }[] = [
  { id: "high", label: "High" },
  { id: "medium", label: "Medium" },
  { id: "saver", label: "Saver" },
];

function GearIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
    </svg>
  );
}

/** Right-edge tab. Pick the accent colour and the performance tier; both are remembered. */
export default function SettingsPanel() {
  const { accent, setAccent, tier, setTier } = useSite();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const tab = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        tab.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div ref={wrap}>
      <button
        ref={tab}
        type="button"
        className="gear"
        aria-label="Site settings"
        aria-expanded={open}
        aria-controls={open ? "settings" : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <GearIcon />
      </button>
      {open && (
        <aside id="settings" className="settings" aria-label="Site settings">
          <p className="settings__head">
            <span>SYSTEM</span>
            <span className="dim">GLOBAL CONFIG</span>
          </p>

          <h3 className="settings__h">[01] CORE THEME</h3>
          <div className="swatches" role="radiogroup" aria-label="Accent colour">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                type="button"
                role="radio"
                aria-checked={accent === a.value}
                aria-label={a.name}
                className="swatch"
                style={{ "--c": a.value } as CSSProperties}
                onClick={() => setAccent(a.value)}
              />
            ))}
          </div>

          <h3 className="settings__h">[02] PERFORMANCE TIER</h3>
          <div className="seg" role="radiogroup" aria-label="Performance tier">
            {TIERS.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={tier === t.id} onClick={() => setTier(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <p className="settings__note dim">Saver turns off particle motion and blur effects.</p>

          <StatsPanel active={open} />
        </aside>
      )}
    </div>
  );
}
