"use client";
import { useEffect, useRef } from "react";
import { useSite } from "./SiteProvider";
import { buildField, burstField, stepField, PARTICLE_SIZE } from "../lib/particles";
import type { Field } from "../lib/particles";

type Props = {
  /** Optional same-origin image in /public, e.g. "/me.jpg". Falls back to `fallbackText` when omitted. */
  src?: string;
  /** Shown as big letters if the image is missing. */
  fallbackText?: string;
  label?: string;
  className?: string;
};

/**
 * Your photo as a cloud of dots. Brightness decides where dots go; the left half of the
 * face is drawn fainter. Dots fly in after the preloader, get pushed away by the pointer,
 * and burst when a page transition starts. Colour follows the accent swatch.
 */
export default function ParticlePortrait({
  src,
  fallbackText = "SD",
  label = "Portrait made of particles",
  className,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { tier, accent, booted, covering } = useSite();

  // The animation loop outlives renders, so it reads the latest values through a ref.
  const live = useRef({ accent, booted });
  live.current = { accent, booted };
  const redraw = useRef<() => void>(() => {});
  const burst = useRef(false);

  useEffect(() => {
    if (covering) burst.current = true;
  }, [covering]);
  useEffect(() => {
    redraw.current();
  }, [accent]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animated = tier !== "saver" && !reduce;
    const size = PARTICLE_SIZE[tier];

    let W = 1;
    let H = 1;
    let field: Field | null = null;
    let img: HTMLImageElement | null = null;
    let loaded = false;
    let raf = 0;
    let last = 0;
    let bootAt = 0;
    let visible = true;
    let resizeTimer = 0;
    const mouse = { x: -9999, y: -9999 };

    const build = (intro: boolean) => {
      const rect = wrap.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.round(W));
      off.height = Math.max(1, Math.round(H));
      const g = off.getContext("2d", { willReadFrequently: true });
      if (!g) return;
      g.fillStyle = "#000";
      g.fillRect(0, 0, off.width, off.height);

      let splitX: number;
      let fadeCX: number;
      let fadeW: number;
      if (img && img.naturalWidth) {
        const s = Math.min(W / img.naturalWidth, H / img.naturalHeight) * 1.04;
        const dw = img.naturalWidth * s;
        const dh = img.naturalHeight * s;
        const dx = (W - dw) * 0.7; // sit toward the right
        g.drawImage(img, dx, (H - dh) * 0.5, dw, dh);
        splitX = fadeCX = dx + dw * 0.5;
        fadeW = dw * 0.55;
      } else {
        g.fillStyle = "#fff";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = `900 ${Math.min(W, H) * 0.7}px ui-sans-serif, system-ui, sans-serif`;
        g.fillText(fallbackText, W * 0.62, H * 0.5);
        splitX = fadeCX = W * 0.62;
        fadeW = Math.min(W, H) * 0.55;
      }

      const data = g.getImageData(0, 0, off.width, off.height);
      field = buildField({
        width: W,
        height: H,
        pixels: data.data,
        pw: data.width,
        ph: data.height,
        tier,
        splitX,
        fadeCX,
        fadeCY: H * 0.5,
        fadeW,
        fadeH: H * 0.55,
        intro: intro && animated,
      });
    };

    const draw = () => {
      const f = field;
      if (!f) return;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = live.current.accent;
      const age = animated ? (performance.now() - bootAt) / 1000 : Infinity;
      for (let pass = 0; pass < 2; pass++) {
        ctx.globalAlpha = pass === 0 ? 0.38 : 0.95;
        ctx.beginPath();
        for (let i = 0; i < f.n; i++) {
          if (f.dim[i] !== (pass === 0 ? 1 : 0) || age < f.wait[i]) continue;
          ctx.rect(f.x[i], f.y[i], size, size);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    redraw.current = () => {
      if (!animated) draw();
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden || !field) return;
      if (!live.current.booted) {
        ctx.clearRect(0, 0, W, H);
        return;
      }
      if (!bootAt) bootAt = performance.now();
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      if (burst.current) {
        burst.current = false;
        burstField(field);
      }
      stepField(field, dt * 60, (performance.now() - bootAt) / 1000, mouse.x, mouse.y);
      draw();
    };

    const ready = () => {
      loaded = true;
      build(true);
      if (animated) raf = requestAnimationFrame(loop);
      else draw();
    };
    const im = new Image();
    if (src) {
      im.onload = () => {
        img = im;
        ready();
      };
      im.onerror = () => {
        img = null; // no photo yet: fall back to big letters
        ready();
      };
      im.src = src;
    } else {
      ready();
    }

    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!loaded) return;
        build(false);
        if (!animated) draw();
      }, 150);
    });
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(wrap);

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) mouse.x = mouse.y = -9999;
    };
    if (animated) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("mouseout", onOut);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      io.disconnect();
      im.onload = im.onerror = null;
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseout", onOut);
      redraw.current = () => {};
    };
  }, [src, fallbackText, tier]);

  return (
    <div ref={wrapRef} className={className} role="img" aria-label={label} style={{ position: "relative", width: "100%", height: "100%" }}>
      <canvas ref={canvasRef} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
    </div>
  );
}
