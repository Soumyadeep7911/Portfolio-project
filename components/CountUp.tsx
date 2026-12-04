"use client";
import { useEffect, useRef, useState } from "react";

export default function CountUp({
  value,
  suffix = "",
  active = true,
  duration = 1200,
}: {
  value: number;
  suffix?: string;
  active?: boolean;
  duration?: number;
}) {
  const [n, setN] = useState(value); // server/no-JS renders the final number
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return;
    }
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let started = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started) return;
      started = true;
      const t0 = performance.now();
      setN(0);
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, active, duration]);

  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
}
