export type Tier = "high" | "medium" | "saver";

export const PARTICLE_COUNT: Record<Tier, number> = { high: 20000, medium: 9000, saver: 3500 };
export const PARTICLE_STEP: Record<Tier, number> = { high: 2.2, medium: 3, saver: 4.2 };
export const PARTICLE_SIZE: Record<Tier, number> = { high: 1.5, medium: 1.9, saver: 2.4 };

export type Field = {
  n: number;
  hx: Float32Array; // home position (where the particle belongs in the portrait)
  hy: Float32Array;
  x: Float32Array; // current position
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  wait: Float32Array; // seconds before this particle is released (left-to-right intro sweep)
  dim: Uint8Array; // 1 = left of the split line, drawn fainter
};

export type BuildOpts = {
  width: number; // layout size in CSS px
  height: number;
  pixels: ArrayLike<number>; // RGBA of the painted source
  pw: number; // pixel buffer size
  ph: number;
  tier: Tier;
  splitX: number; // particles left of this are drawn dim
  fadeCX: number; // soft elliptical mask so a photo's rectangle edges never show
  fadeCY: number;
  fadeW: number;
  fadeH: number;
  intro: boolean; // start scattered and fly in
  random?: () => number;
};

export function buildField(o: BuildOpts): Field {
  const rnd = o.random ?? Math.random;
  const step = PARTICLE_STEP[o.tier];
  const xs: number[] = [];
  const ys: number[] = [];

  for (let y = 0; y < o.height; y += step) {
    for (let x = 0; x < o.width; x += step) {
      const ix = Math.min(o.pw - 1, Math.floor(x));
      const iy = Math.min(o.ph - 1, Math.floor(y));
      const p = (iy * o.pw + ix) * 4;
      let lum = (0.2126 * o.pixels[p] + 0.7152 * o.pixels[p + 1] + 0.0722 * o.pixels[p + 2]) / 255;
      lum = Math.max(0, (lum - 0.1) / 0.9);
      const d = Math.hypot((x - o.fadeCX) / o.fadeW, (y - o.fadeCY) / o.fadeH);
      const fade = Math.min(1, Math.max(0, (1.15 - d) * 2.5));
      if (rnd() < Math.pow(lum, 1.35) * fade) {
        xs.push(x + rnd() * step);
        ys.push(y + rnd() * step);
      }
    }
  }

  const cap = PARTICLE_COUNT[o.tier];
  const keep = xs.length > cap ? cap / xs.length : 1;
  const idx: number[] = [];
  for (let i = 0; i < xs.length; i++) if (keep >= 1 || rnd() < keep) idx.push(i);

  const n = idx.length;
  const f: Field = {
    n,
    hx: new Float32Array(n),
    hy: new Float32Array(n),
    x: new Float32Array(n),
    y: new Float32Array(n),
    vx: new Float32Array(n),
    vy: new Float32Array(n),
    wait: new Float32Array(n),
    dim: new Uint8Array(n),
  };
  for (let k = 0; k < n; k++) {
    const i = idx[k];
    f.hx[k] = xs[i];
    f.hy[k] = ys[i];
    f.dim[k] = xs[i] < o.splitX ? 1 : 0;
    if (o.intro) {
      f.x[k] = xs[i] + (rnd() - 0.5) * o.width * 0.7;
      f.y[k] = ys[i] + (rnd() - 0.5) * o.height * 0.7;
      f.wait[k] = (xs[i] / o.width) * 0.9 + rnd() * 0.3;
    } else {
      f.x[k] = xs[i];
      f.y[k] = ys[i];
    }
  }
  return f;
}

/** One physics step. f60 = frames elapsed at 60fps (1 = one frame), age = seconds since intro start. */
export function stepField(f: Field, f60: number, age: number, mx: number, my: number, radius = 110) {
  const r2 = radius * radius;
  for (let i = 0; i < f.n; i++) {
    if (age < f.wait[i]) continue;
    let ax = (f.hx[i] - f.x[i]) * 0.05;
    let ay = (f.hy[i] - f.y[i]) * 0.05;
    const dx = f.x[i] - mx;
    const dy = f.y[i] - my;
    const d2 = dx * dx + dy * dy;
    if (d2 < r2 && d2 > 0.01) {
      const d = Math.sqrt(d2);
      const s = 1 - d / radius;
      const k = s * s * 3;
      ax += (dx / d) * k;
      ay += (dy / d) * k;
    }
    f.vx[i] = (f.vx[i] + ax * f60) * 0.87;
    f.vy[i] = (f.vy[i] + ay * f60) * 0.87;
    f.x[i] += f.vx[i] * f60;
    f.y[i] += f.vy[i] * f60;
  }
}

/** Kick every particle outward at random (used when the page-transition veil closes). */
export function burstField(f: Field, strength = 36, rnd: () => number = Math.random) {
  for (let i = 0; i < f.n; i++) {
    f.vx[i] += (rnd() - 0.5) * strength;
    f.vy[i] += (rnd() - 0.5) * strength;
  }
}
