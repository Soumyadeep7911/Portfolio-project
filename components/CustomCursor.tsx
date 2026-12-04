"use client";
import { useEffect, useRef } from "react";

/**
 * Dot that trails the pointer with crosshair lines through it. Grows over links, and becomes
 * a labelled circle over any element with data-cursor="LABEL". Mouse/trackpad only.
 */
export default function CustomCursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const lineH = useRef<HTMLDivElement>(null);
  const lineV = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current;
    const d = dot.current;
    const h = lineH.current;
    const v = lineV.current;
    const lab = label.current;
    if (!el || !d || !h || !v || !lab) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const ease = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.18;
    let tx = -100;
    let ty = -100;
    let cx = -100;
    let cy = -100;
    let seen = false;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        seen = true;
        cx = tx;
        cy = ty;
        el.dataset.on = "1";
      }
    };
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null;
      const tagged = t?.closest?.("[data-cursor]");
      if (tagged) {
        lab.textContent = tagged.getAttribute("data-cursor") || "";
        el.dataset.state = "label";
      } else if (t?.closest?.("a, button, [role='button'], [role='radio'], input, textarea, select, summary")) {
        el.dataset.state = "link";
      } else {
        el.dataset.state = "idle";
      }
    };
    const onLeave = () => {
      el.dataset.on = "";
      seen = false;
    };
    const loop = () => {
      cx += (tx - cx) * ease;
      cy += (ty - cy) * ease;
      d.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      h.style.transform = `translate3d(0,${cy}px,0)`;
      v.style.transform = `translate3d(${cx}px,0,0)`;
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver);
    document.documentElement.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div ref={root} className="cursor" data-state="idle" aria-hidden="true">
      <div ref={lineH} className="cursor__line cursor__line--h" />
      <div ref={lineV} className="cursor__line cursor__line--v" />
      <div ref={dot} className="cursor__dot">
        <span ref={label} className="cursor__label" />
      </div>
    </div>
  );
}
