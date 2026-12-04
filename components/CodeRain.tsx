"use client";
import { useEffect, useRef } from "react";
import { useSite } from "./SiteProvider";

const TOKENS = [
  "useState()", "useEffect()", "express()", "app.listen(5000)", "jwt.sign()", "mongoose.connect()",
  "SELECT * FROM", "@RestController", "fetch('/api')", "async / await", "redux store", "git commit -m",
  "docker compose up", "npm run dev", "POST /api/login", "res.status(200)", "bcrypt.hash()",
  "middleware()", "Kafka topic", "H2 console",
];

type Tok = { x: number; y: number; v: number; t: string; a: number };

/** Slow-drifting code snippets, tinted with the accent colour. Fills its parent. */
export default function CodeRain({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { tier, accent } = useSite();
  const accentRef = useRef(accent);
  accentRef.current = accent;
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    redraw.current();
  }, [accent]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const animated = tier !== "saver" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = tier === "high" ? 46 : tier === "medium" ? 26 : 14;
    let W = 1;
    let H = 1;
    let toks: Tok[] = [];
    let raf = 0;
    let last = 0;
    let visible = true;

    const spawn = (y: number): Tok => ({
      x: Math.random() * W,
      y,
      v: 6 + Math.random() * 22,
      t: TOKENS[Math.floor(Math.random() * TOKENS.length)],
      a: 0.15 + Math.random() * 0.5,
    });
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.font = "11px ui-monospace, Menlo, Consolas, monospace";
      ctx.fillStyle = accentRef.current;
      for (const k of toks) {
        ctx.globalAlpha = k.a * Math.max(0, Math.min(1, k.y / 60, (H - k.y) / 60));
        ctx.fillText(k.t, k.x, k.y);
      }
      ctx.globalAlpha = 1;
    };
    const layout = () => {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      toks = Array.from({ length: count }, () => spawn(Math.random() * H));
      draw();
    };
    redraw.current = () => {
      if (!animated) draw();
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden || t - last < 50) return; // ~20 fps
      const dt = last ? (t - last) / 1000 : 0.05;
      last = t;
      for (let i = 0; i < toks.length; i++) {
        toks[i].y -= toks[i].v * dt;
        if (toks[i].y < -10) toks[i] = spawn(H + 10);
      }
      draw();
    };

    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    if (animated) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      redraw.current = () => {};
    };
  }, [tier]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
