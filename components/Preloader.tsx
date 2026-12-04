"use client";
import { useEffect, useRef, useState } from "react";
import { useSite } from "./SiteProvider";
import type { Tier } from "./SiteProvider";
import { SITE } from "../lib/content";

const DURATION = 2400;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const TIERS: { id: Tier; label: string }[] = [
  { id: "high", label: "HIGH" },
  { id: "medium", label: "MED" },
  { id: "saver", label: "SAVER" },
];

/** Big 0 to 100 counter. Shown once per browser session; skipped for reduced-motion users. */
export default function Preloader() {
  const { tier, setTier, setBooted } = useSite();
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<"loading" | "ready" | "leaving" | "gone">("loading");
  const enterBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // The inline script in layout.tsx sets data-boot="skip" for repeat visits.
    if (document.documentElement.dataset.boot === "skip") {
      setBooted(true);
      setPhase("gone");
      return;
    }
    document.body.style.overflow = "hidden";
    let fontsDone = false;
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      fontsDone = true;
    });
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / DURATION);
      if (p >= 1 && fontsDone) {
        setN(100);
        setPhase("ready");
        return;
      }
      setN(p >= 1 ? 99 : Math.round(ease(p) * 100));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = "";
    };
  }, [setBooted]);

  useEffect(() => {
    if (phase === "ready") enterBtn.current?.focus();
  }, [phase]);

  const enter = () => {
    if (phase !== "ready") return;
    setPhase("leaving");
    setBooted(true);
    document.body.style.overflow = "";
    try {
      sessionStorage.setItem("immersive:booted", "1");
    } catch {
      /* ignore */
    }
    window.setTimeout(() => setPhase("gone"), 900);
  };

  if (phase === "gone") return null;
  const loading = phase === "loading";

  return (
    <div className={`preloader preloader--${phase}`} role="dialog" aria-modal="true" aria-label="Loading site">
      <div className="preloader__row">
        <span>{SITE.short.toUpperCase()}</span>
        <span className="dim">{loading ? "BOOTING" : "ONLINE"}</span>
      </div>

      <div className="preloader__count" aria-hidden="true">
        {n}
        <sup>%</sup>
      </div>

      <div className="preloader__ctrl">
        <div className="seg" role="radiogroup" aria-label="Performance tier">
          {TIERS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={tier === t.id}
              onClick={() => setTier(t.id)}
              tabIndex={loading ? -1 : 0}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button ref={enterBtn} type="button" className="enter" onClick={enter} tabIndex={loading ? -1 : 0}>
          ENTER
        </button>
      </div>

      <div className="preloader__row">
        <span className="dim">{loading ? "LOADING_ASSETS" : "SYSTEM_READY"}</span>
        <span>{loading ? "" : "LOADED"}</span>
      </div>
      <div className="preloader__bar">
        <i style={{ transform: `scaleX(${n / 100})` }} />
      </div>
      <p className="visually-hidden" role="status">
        {loading ? "Loading" : "Loaded. Press Enter to continue."}
      </p>
    </div>
  );
}
