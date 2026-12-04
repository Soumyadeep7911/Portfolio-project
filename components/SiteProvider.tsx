"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Tier } from "../lib/particles";

export type { Tier };

export const ACCENTS = [
  { name: "White", value: "#ffffff" },
  { name: "Cyan", value: "#19e3d3" },
  { name: "Green", value: "#3bf07a" },
  { name: "Yellow", value: "#ffe94a" },
  { name: "Red", value: "#ff3b5c" },
  { name: "Violet", value: "#8b6bff" },
] as const;

type Site = {
  accent: string;
  setAccent: (c: string) => void;
  tier: Tier;
  setTier: (t: Tier) => void;
  booted: boolean; // preloader finished (or skipped): hero intros may start
  setBooted: (b: boolean) => void;
  covering: boolean; // page-transition veil is closed
  navigate: (href: string) => void;
};

const Ctx = createContext<Site | null>(null);

export function useSite(): Site {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSite must be used inside <SiteProvider>");
  return c;
}

const PREFS_KEY = "immersive:prefs";

function savePrefs(patch: Record<string, string>) {
  try {
    const cur = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...cur, ...patch }));
  } catch {
    /* storage unavailable: preferences just won't persist */
  }
}

export default function SiteProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [accent, setAccentState] = useState<string>("#ffffff");
  const [tier, setTierState] = useState<Tier>("high");
  const [booted, setBooted] = useState(false);
  const [covering, setCovering] = useState(false);
  const timers = useRef<number[]>([]);

  // Load saved preferences once. With none saved, pick a sensible tier for the device.
  useEffect(() => {
    let saved: { accent?: string; tier?: Tier } = {};
    try {
      saved = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    } catch {
      /* ignore */
    }
    if (typeof saved.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(saved.accent)) {
      setAccentState(saved.accent);
    }
    if (saved.tier === "high" || saved.tier === "medium" || saved.tier === "saver") {
      setTierState(saved.tier);
    } else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTierState("saver");
    } else if ((navigator.hardwareConcurrency || 8) <= 4 || window.matchMedia("(max-width: 768px)").matches) {
      setTierState("medium");
    }
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", accent);
  }, [accent]);
  useEffect(() => {
    document.documentElement.dataset.tier = tier;
  }, [tier]);

  const setAccent = useCallback((c: string) => {
    setAccentState(c);
    savePrefs({ accent: c });
  }, []);
  const setTier = useCallback((t: Tier) => {
    setTierState(t);
    savePrefs({ tier: t });
  }, []);

  // Close the veil, wait for it to cover the screen, then navigate.
  const navigate = useCallback(
    (href: string) => {
      if (href === pathname) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(href);
        return;
      }
      setCovering(true);
      timers.current.push(window.setTimeout(() => router.push(href), 420));
      timers.current.push(window.setTimeout(() => setCovering(false), 3000)); // failsafe
    },
    [pathname, router]
  );

  // The new route has rendered: lift the veil.
  useEffect(() => {
    const t = window.setTimeout(() => setCovering(false), 180);
    return () => window.clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const value = useMemo<Site>(
    () => ({ accent, setAccent, tier, setTier, booted, setBooted, covering, navigate }),
    [accent, setAccent, tier, setTier, booted, covering, navigate]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className={`veil${covering ? " veil--on" : ""}`} aria-hidden="true">
        <i className="veil__h" />
        <i className="veil__v" />
        <i className="veil__dot" />
      </div>
    </Ctx.Provider>
  );
}
