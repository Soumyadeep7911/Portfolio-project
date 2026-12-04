"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import type { ElementType } from "react";

const GLYPHS = "ABCDEFGHJKLNPQRSTUVXYZ0123456789";
const isFixed = (c: string) => !/[A-Za-z0-9]/.test(c);
const rnd = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Opts = { delay?: number; duration?: number; trigger?: number };

/** Returns the text as it decodes from random glyphs. Re-runs whenever `trigger` changes. */
export function useScramble(text: string, active: boolean, { delay = 0, duration = 700, trigger = 0 }: Opts = {}) {
  const [out, setOut] = useState(text);

  useIsoLayoutEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOut(text);
      return;
    }
    const chars = Array.from(text);
    const reveal = chars.map(
      (_, i) => delay + (i / Math.max(1, chars.length)) * duration * 0.7 + Math.random() * duration * 0.3
    );
    setOut(chars.map((c) => (isFixed(c) ? c : rnd())).join(""));

    let raf = 0;
    let t0 = 0;
    let last = 0;
    const tick = (now: number) => {
      if (!t0) t0 = now;
      const elapsed = now - t0;
      if (now - last > 40) {
        last = now;
        setOut(chars.map((c, i) => (isFixed(c) || elapsed >= reveal[i] ? c : rnd())).join(""));
      }
      if (elapsed < delay + duration) raf = requestAnimationFrame(tick);
      else setOut(text);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, active, delay, duration, trigger]);

  return out;
}

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  active?: boolean;
  delay?: number;
  duration?: number;
  trigger?: number;
  hover?: boolean;
  hoverDuration?: number;
};

export default function Scramble({
  text,
  as: Tag = "span",
  className,
  active = true,
  delay = 0,
  duration = 700,
  trigger = 0,
  hover = false,
  hoverDuration = 500,
}: Props) {
  const [hoverCount, setHoverCount] = useState(0);
  const isHovered = hoverCount > 0;
  const out = useScramble(text, isHovered ? true : active, {
    delay: isHovered ? 0 : delay,
    duration: isHovered ? hoverDuration : duration,
    trigger: trigger + hoverCount,
  });
  const scrambling = out !== text;

  return (
    <Tag
      className={className}
      onMouseEnter={hover ? () => setHoverCount((n) => n + 1) : undefined}
      style={{ position: "relative" }}
    >
      <span style={scrambling ? { opacity: 0 } : undefined}>{text}</span>
      {scrambling && (
        <span aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {out}
        </span>
      )}
    </Tag>
  );
}
