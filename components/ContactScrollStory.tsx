"use client";

import { useEffect, useRef, useState } from "react";

// Classic 4x4 Bayer ordered-dithering threshold matrix (0..15)
const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface FacePoly {
  pts: { x: number; y: number }[];
  z: number;
  lum: number;
}

function clamp(v: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v));
}

function typeSlice(text: string, p: number) {
  const count = Math.round(clamp(p) * text.length);
  return text.slice(0, count);
}

function typeHoldErase(text: string, p: number) {
  if (p < 0.28) return typeSlice(text, p / 0.28);
  if (p < 0.78) return text;
  return typeSlice(text, 1 - (p - 0.78) / 0.18);
}

function rotatePoint(v: Vec3, ax: number, ay: number, az = 0): Vec3 {
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const x1 = v.x * cy - v.z * sy;
  const z1 = v.x * sy + v.z * cy;

  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const y2 = v.y * cx - z1 * sx;
  const z2 = v.y * sx + z1 * cx;

  const cz = Math.cos(az);
  const sz = Math.sin(az);
  return {
    x: x1 * cz - y2 * sz,
    y: x1 * sz + y2 * cz,
    z: z2,
  };
}

function addBoxFaces(
  faces: FacePoly[],
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  ax: number,
  ay: number,
  az: number,
  screenCx: number,
  screenCy: number,
  fov: number,
  camZ: number
) {
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;

  const verts: Vec3[] = [
    { x: cx - hx, y: cy - hy, z: cz - hz },
    { x: cx + hx, y: cy - hy, z: cz - hz },
    { x: cx + hx, y: cy + hy, z: cz - hz },
    { x: cx - hx, y: cy + hy, z: cz - hz },
    { x: cx - hx, y: cy - hy, z: cz + hz },
    { x: cx + hx, y: cy - hy, z: cz + hz },
    { x: cx + hx, y: cy + hy, z: cz + hz },
    { x: cx - hx, y: cy + hy, z: cz + hz },
  ].map((v) => rotatePoint(v, ax, ay, az));

  const quads = [
    [0, 1, 2, 3],
    [5, 4, 7, 6],
    [4, 0, 3, 7],
    [1, 5, 6, 2],
    [4, 5, 1, 0],
    [3, 2, 6, 7],
  ];

  const lx = 0.45;
  const ly = -0.65;
  const lz = -0.61;

  for (const q of quads) {
    const p0 = verts[q[0]];
    const p1 = verts[q[1]];
    const p2 = verts[q[2]];
    const p3 = verts[q[3]];

    const ux = p1.x - p0.x;
    const uy = p1.y - p0.y;
    const uz = p1.z - p0.z;
    const vx = p2.x - p0.x;
    const vy = p2.y - p0.y;
    const vz = p2.z - p0.z;

    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    if (nz >= 0.05) continue;

    const avgZ = (p0.z + p1.z + p2.z + p3.z) / 4;
    const dot = Math.max(0, -(nx * lx + ny * ly + nz * lz));
    const lum = clamp(0.18 + dot * 0.82, 0.15, 1);

    const pts = [p0, p1, p2, p3].map((p) => {
      const scale = fov / Math.max(40, fov + p.z + camZ);
      return {
        x: screenCx + p.x * scale,
        y: screenCy + p.y * scale,
      };
    });

    faces.push({ pts, z: avgZ, lum });
  }
}

function drawShadedFaces(ctx: CanvasRenderingContext2D, faces: FacePoly[]) {
  faces.sort((a, b) => b.z - a.z);
  for (const f of faces) {
    const shade = Math.round(f.lum * 255);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.moveTo(f.pts[0].x, f.pts[0].y);
    for (let i = 1; i < f.pts.length; i++) {
      ctx.lineTo(f.pts[i].x, f.pts[i].y);
    }
    ctx.closePath();
    ctx.fill();
  }
}

const VOXEL_SEEDS = [
  { x: 0, y: 0, z: 0, s: 18 },
  { x: -16, y: -12, z: 8, s: 13 },
  { x: 18, y: -10, z: -6, s: 14 },
  { x: -14, y: 15, z: -10, s: 12 },
  { x: 15, y: 14, z: 12, s: 15 },
  { x: 0, y: -22, z: -4, s: 11 },
  { x: 0, y: 20, z: 6, s: 10 },
  { x: -24, y: 2, z: -2, s: 10 },
  { x: 25, y: 3, z: 4, s: 11 },
  { x: 10, y: -18, z: 16, s: 9 },
  { x: -10, y: 18, z: 15, s: 9 },
  { x: -6, y: -6, z: -20, s: 12 },
  { x: 8, y: 6, z: 20, s: 11 },
];

const MAZE_GRID = [
  [1, 1, 1, 0, 1],
  [1, 0, 1, 1, 1],
  [1, 0, 0, 0, 1],
  [1, 1, 1, 0, 1],
  [0, 1, 1, 1, 1],
];

export default function ContactScrollStory() {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const smoothPRef = useRef(0);
  const lastUiPRef = useRef(-1);

  const [uiProgress, setUiProgress] = useState(0);

  useEffect(() => {
    const trackEl = trackRef.current;
    const canvas = canvasRef.current;
    if (!canvas || !trackEl) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufCanvas = document.createElement("canvas");
    const bufCtx = bufCanvas.getContext("2d", { willReadFrequently: true });
    if (!bufCtx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let cols = 176;
    let rows = 100;
    let cellSize = 6;
    let frame = 0;
    let visible = true;
    let accentHex = "#ffffff";

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = width < 640 ? 112 : 176;
      cellSize = width / cols;
      rows = Math.max(60, Math.ceil(height / cellSize));
      bufCanvas.width = cols;
      bufCanvas.height = rows;
    };

    resize();
    window.addEventListener("resize", resize);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { rootMargin: "200px 0px" }
    );
    io.observe(trackEl);

    const drawEvolutionScene = (
      b: CanvasRenderingContext2D,
      w: number,
      h: number,
      lp: number,
      t: number
    ) => {
      const cx = w * 0.5;
      const baseY = h * 0.72;
      const stride = Math.sin(lp * 28 + t * 4) * (1 - clamp((lp - 0.65) * 3));
      const sit = clamp((lp - 0.62) / 0.3);
      const hunch = 1 - clamp(lp / 0.45);
      const personX = cx - 10 + lp * 6 - sit * 8;

      b.strokeStyle = "#d8d8d8";
      b.fillStyle = "#e5e5e5";
      b.lineCap = "round";
      b.lineJoin = "round";

      const headX = personX + hunch * 5 + sit * 2;
      const headY = baseY - 34 + hunch * 9 + sit * 5;
      b.beginPath();
      b.arc(headX, headY, 4.5, 0, Math.PI * 2);
      b.fill();

      const hipX = personX - 2;
      const hipY = baseY - 15 + hunch * 4 + sit * 4;
      b.lineWidth = 6.5;
      b.beginPath();
      b.moveTo(headX - 1, headY + 5);
      b.lineTo(hipX, hipY);
      b.stroke();

      b.lineWidth = 4.2;
      if (sit < 0.5) {
        b.beginPath();
        b.moveTo(hipX, hipY);
        b.lineTo(hipX + stride * 7, baseY - 7);
        b.lineTo(hipX + stride * 9, baseY);
        b.moveTo(hipX, hipY);
        b.lineTo(hipX - stride * 7, baseY - 7);
        b.lineTo(hipX - stride * 9, baseY);
        b.stroke();
      } else {
        b.beginPath();
        b.moveTo(hipX, hipY);
        b.lineTo(hipX + 10, hipY + 2);
        b.lineTo(hipX + 10, baseY);
        b.stroke();
      }

      b.lineWidth = 3.2;
      b.beginPath();
      b.moveTo(headX - 1, headY + 8);
      if (sit > 0.4) {
        b.lineTo(hipX + 8, hipY - 2);
        b.lineTo(hipX + 15, hipY - 3);
      } else {
        b.lineTo(headX + hunch * 5 + stride * 5, hipY + hunch * 8);
      }
      b.stroke();

      const deskAlpha = clamp((lp - 0.45) / 0.25);
      if (deskAlpha > 0.02) {
        const g = Math.round(deskAlpha * 230);
        b.strokeStyle = `rgb(${g},${g},${g})`;
        b.fillStyle = `rgb(${g},${g},${g})`;
        b.lineWidth = 2.6;

        b.beginPath();
        b.moveTo(hipX - 6, hipY - 10);
        b.lineTo(hipX - 5, hipY + 3);
        b.lineTo(hipX + 4, hipY + 3);
        b.moveTo(hipX - 1, hipY + 3);
        b.lineTo(hipX - 1, baseY);
        b.stroke();

        const deskX = cx + 6;
        const deskY = baseY - 15;
        b.beginPath();
        b.moveTo(deskX - 10, deskY);
        b.lineTo(deskX + 18, deskY);
        b.moveTo(deskX + 10, deskY);
        b.lineTo(deskX + 10, baseY);
        b.stroke();

        b.lineWidth = 3.2;
        b.beginPath();
        b.moveTo(deskX + 10, deskY);
        b.lineTo(deskX + 10, deskY - 5);
        b.moveTo(deskX + 8, deskY - 19);
        b.lineTo(deskX + 10, deskY - 5);
        b.stroke();

        const grad = b.createLinearGradient(
          deskX + 7,
          deskY - 12,
          headX + 2,
          deskY - 10
        );
        grad.addColorStop(0, `rgba(255,255,255,${deskAlpha * 0.95})`);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        b.fillStyle = grad;
        b.beginPath();
        b.moveTo(deskX + 7, deskY - 19);
        b.lineTo(deskX + 8, deskY - 5);
        b.lineTo(headX + 2, deskY - 2);
        b.lineTo(headX + 2, deskY - 22);
        b.closePath();
        b.fill();
      }
    };

    const drawToolsScene = (
      b: CanvasRenderingContext2D,
      w: number,
      h: number,
      lp: number,
      t: number
    ) => {
      const cx = w * 0.52;
      const cy = h * 0.5;
      const ay = -0.35 + lp * 0.55 + Math.sin(t * 1.1) * 0.08;
      const ax = 0.25 + Math.cos(t * 0.8) * 0.05;
      const faces: FacePoly[] = [];

      addBoxFaces(faces, 0, -10, 8, 56, 36, 3, ax - 0.15, ay, 0, cx, cy, 180, 95);
      addBoxFaces(faces, 0, 11, -6, 58, 3, 34, ax, ay, 0, cx, cy, 180, 95);
      drawShadedFaces(b, faces);

      b.save();
      b.translate(cx, cy - 10);
      b.rotate(ay * 0.18);
      for (let i = -10; i <= 10; i += 4) {
        const lineW = 14 + Math.sin(i * 1.7 + lp * 8 + t * 2) * 10;
        b.fillStyle = i % 8 === 0 ? "#ffffff" : "#888888";
        b.fillRect(-16, i, lineW, 1.8);
      }
      b.restore();
    };

    const drawSkylineScene = (
      b: CanvasRenderingContext2D,
      w: number,
      h: number,
      lp: number
    ) => {
      const baseY = h * 0.78;
      const rise = clamp(lp * 1.45);
      const skylineW = w * 0.66;
      const startX = (w - skylineW) / 2;

      b.fillStyle = "#ffffff";
      b.fillRect(startX - 8, baseY, skylineW + 16, 1.5);

      const towers = [
        { x: 0.0, w: 0.11, h: 0.42 },
        { x: 0.12, w: 0.1, h: 0.56 },
        { x: 0.23, w: 0.12, h: 0.78 },
        { x: 0.36, w: 0.09, h: 0.38 },
        { x: 0.46, w: 0.14, h: 0.68 },
        { x: 0.61, w: 0.11, h: 0.86 },
        { x: 0.73, w: 0.12, h: 0.52 },
        { x: 0.86, w: 0.13, h: 0.64 },
      ];

      for (let i = 0; i < towers.length; i++) {
        const tw = towers[i];
        const bx = startX + tw.x * skylineW;
        const bw = tw.w * skylineW - 2;
        const bh = tw.h * h * 0.58 * rise;
        const by = baseY - bh;

        const grad = b.createLinearGradient(bx, by, bx, baseY);
        grad.addColorStop(0, "#d8d8d8");
        grad.addColorStop(1, "#444444");
        b.fillStyle = grad;
        b.fillRect(bx, by, bw, bh);

        b.fillStyle = "#ffffff";
        for (let wy = by + 3; wy < baseY - 3; wy += 4) {
          for (let wx = bx + 2; wx < bx + bw - 2; wx += 3.5) {
            if (((Math.floor(wx) + Math.floor(wy) + i) % 3) !== 0) {
              b.fillRect(wx, wy, 1.5, 2);
            }
          }
        }
      }
    };

    const drawWavesAndStairsScene = (
      b: CanvasRenderingContext2D,
      w: number,
      h: number,
      lp: number,
      t: number
    ) => {
      const padX = w * 0.15;
      const padY = h * 0.18;
      const fw = w * 0.7;
      const fh = h * 0.64;

      b.save();
      b.beginPath();
      b.rect(padX, padY, fw, fh);
      b.clip();

      if (lp < 0.5) {
        const wp = lp / 0.5;
        const grad = b.createRadialGradient(
          padX + fw * (0.62 - wp * 0.08),
          padY + fh * 0.45,
          4,
          padX + fw * 0.55,
          padY + fh * 0.6,
          fw * 0.65
        );
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.45, "#a8a8a8");
        grad.addColorStop(1, "#181818");
        b.fillStyle = grad;

        b.beginPath();
        b.moveTo(padX, padY + fh);
        b.bezierCurveTo(
          padX + fw * 0.25,
          padY + fh * (0.28 - wp * 0.12),
          padX + fw * 0.58,
          padY + fh * 0.05,
          padX + fw * 0.78,
          padY + fh * 0.48
        );
        b.lineTo(padX + fw, padY + fh * 0.45);
        b.lineTo(padX + fw, padY + fh);
        b.closePath();
        b.fill();

        b.fillStyle = "#080808";
        b.beginPath();
        b.ellipse(
          padX + fw * 0.54,
          padY + fh * 0.68,
          fw * 0.13,
          fh * 0.22,
          -0.35,
          0,
          Math.PI * 2
        );
        b.fill();

        b.fillStyle = "#ffffff";
        for (let i = 0; i < 42; i++) {
          const sx = padX + fw * (0.28 + ((i * 19) % 55) / 100);
          const sy =
            padY +
            fh * (0.14 + Math.sin(i * 1.4 + t * 2 + wp * 4) * 0.15 + (i % 5) * 0.03);
          b.fillRect(sx, sy, 2, 2);
        }
      } else {
        const sp = (lp - 0.5) / 0.5;
        const steps = 6;
        for (let i = 0; i < steps; i++) {
          const frac = i / steps;
          const xStart = padX + fw * (0.04 + frac * 0.52);
          const yTop = padY + fh * (0.9 - frac * 0.76 - sp * 0.06);
          const stepH = (fh * 0.76) / steps;

          const treadGrad = b.createLinearGradient(xStart, yTop, padX + fw, yTop);
          treadGrad.addColorStop(0, "#ffffff");
          treadGrad.addColorStop(1, "#707070");
          b.fillStyle = treadGrad;
          b.beginPath();
          b.moveTo(xStart, yTop);
          b.lineTo(xStart + fw * 0.12, yTop - 4);
          b.lineTo(padX + fw, yTop - 4);
          b.lineTo(padX + fw, yTop + 4);
          b.closePath();
          b.fill();

          const riserGrad = b.createLinearGradient(xStart, yTop, padX + fw, yTop);
          riserGrad.addColorStop(0, "#4a4a4a");
          riserGrad.addColorStop(0.55, "#b8b8b8");
          riserGrad.addColorStop(1, "#2a2a2a");
          b.fillStyle = riserGrad;
          b.fillRect(xStart, yTop, padX + fw - xStart, stepH + 2);
        }
      }
      b.restore();
    };

    const drawWarpTunnelScene = (
      b: CanvasRenderingContext2D,
      w: number,
      h: number,
      lp: number,
      t: number
    ) => {
      if (lp < 0.34) return;
      const tp = (lp - 0.34) / 0.66;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const padX = w * 0.16;
      const padY = h * 0.18;

      b.save();
      b.beginPath();
      b.rect(padX, padY, w - padX * 2, h - padY * 2);
      b.clip();

      const maxR = Math.hypot(w * 0.4, h * 0.4);
      for (let i = 0; i < 9; i++) {
        const ringPhase = (i / 9 + tp * 1.8 + t * 0.35) % 1;
        const r = Math.pow(ringPhase, 1.8) * maxR;
        const alpha = Math.sin(ringPhase * Math.PI);
        const lum = Math.round(clamp(alpha * 255, 20, 255));
        b.strokeStyle = `rgb(${lum},${lum},${lum})`;
        b.lineWidth = 2 + ringPhase * 9;
        b.beginPath();
        b.ellipse(cx, cy, r * 1.15, r * 0.85, 0, 0, Math.PI * 2);
        b.stroke();
      }
      b.restore();
    };

    const drawRe3DScene = (
      b: CanvasRenderingContext2D,
      w: number,
      h: number,
      stage: 0 | 1 | 2,
      sp: number,
      t: number
    ) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const faces: FacePoly[] = [];

      if (stage === 0) {
        const ay = sp * Math.PI * 1.8 + t * 0.6;
        const ax = 0.52 + Math.sin(sp * Math.PI) * 0.4;
        addBoxFaces(faces, 0, 0, 0, 32, 32, 32, ax, ay, 0.2, cx, cy, 170, 88);
      } else if (stage === 1) {
        const ay = 0.78 + sp * Math.PI * 0.9 + t * 0.35;
        const ax = 0.68;
        const step = 9.5;
        addBoxFaces(faces, 0, 5, 0, 52, 4, 52, ax, ay, 0, cx, cy, 185, 108);
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5; c++) {
            if (!MAZE_GRID[r][c]) continue;
            const bx = (c - 2) * step;
            const bz = (r - 2) * step;
            const lift = 6 + Math.sin(r + c + sp * 6) * 3;
            addBoxFaces(
              faces,
              bx,
              -lift / 2 + 2,
              bz,
              step - 1.5,
              lift,
              step - 1.5,
              ax,
              ay,
              0,
              cx,
              cy,
              185,
              108
            );
          }
        }
      } else {
        const ay = sp * Math.PI * 1.6 + t * 0.55;
        const ax = 0.45 + Math.cos(t * 0.5) * 0.15;
        const spread = 1 + Math.sin(sp * Math.PI) * 0.55;
        for (const v of VOXEL_SEEDS) {
          addBoxFaces(
            faces,
            v.x * spread,
            v.y * spread,
            v.z * spread,
            v.s,
            v.s,
            v.s,
            ax,
            ay,
            0,
            cx,
            cy,
            180,
            105
          );
        }
      }

      drawShadedFaces(b, faces);
    };

    const drawChallengesAndBrainScene = (
      b: CanvasRenderingContext2D,
      w: number,
      h: number,
      lp: number,
      t: number
    ) => {
      if (lp < 0.46) {
        const dp = lp / 0.46;
        const cx = w * 0.5;
        const cy = h * 0.78;
        const radius = w * (0.14 + dp * 0.24);
        const grad = b.createRadialGradient(cx, cy, 2, cx, cy, radius);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.55, "#888888");
        grad.addColorStop(1, "#000000");
        b.fillStyle = grad;
        b.beginPath();
        b.arc(cx, cy, radius, Math.PI, 0);
        b.closePath();
        b.fill();
      } else {
        const bp = (lp - 0.46) / 0.54;
        const cx = w * 0.64;
        const cy = h * 0.5;
        const r = Math.min(w, h) * 0.24;

        const lobes = [
          { dx: -r * 0.34, dy: 0, rx: r * 0.55, ry: r * 0.72 },
          { dx: r * 0.34, dy: 0, rx: r * 0.55, ry: r * 0.72 },
        ];

        for (const lobe of lobes) {
          const grad = b.createRadialGradient(
            cx + lobe.dx - 4,
            cy - 6,
            2,
            cx + lobe.dx,
            cy,
            lobe.ry
          );
          grad.addColorStop(0, "#ffffff");
          grad.addColorStop(0.65, "#9c9c9c");
          grad.addColorStop(1, "#181818");
          b.fillStyle = grad;
          b.beginPath();
          b.ellipse(cx + lobe.dx, cy + lobe.dy, lobe.rx, lobe.ry, 0, 0, Math.PI * 2);
          b.fill();
        }

        b.strokeStyle = "#111111";
        b.lineWidth = 1.8;
        for (let i = -3; i <= 3; i++) {
          b.beginPath();
          b.arc(cx - r * 0.32, cy + i * 5.5, r * 0.32, -0.8, 0.9);
          b.stroke();
          b.beginPath();
          b.arc(cx + r * 0.32, cy + i * 5.5, r * 0.32, 2.2, 3.9);
          b.stroke();
        }

        b.fillStyle = "#050505";
        b.fillRect(cx - 1.5, cy - r * 0.72, 3, r * 1.44);
        b.fillStyle = "#b0b0b0";
        b.fillRect(cx - 3.5, cy + r * 0.62, 7, r * 0.25);

        b.fillStyle = "#ffffff";
        for (let i = 0; i < 28; i++) {
          const drift = (bp * 1.6 + (i % 7) * 0.14 + t * 0.12) % 1;
          const px = cx - r * 0.75 - drift * w * 0.22;
          const py = cy + Math.sin(i * 2.1) * r * 0.8;
          if (drift < 0.85) b.fillRect(px, py, 2, 2);
        }
      }
    };

    const drawStepBeyondScene = (
      b: CanvasRenderingContext2D,
      w: number,
      h: number,
      lp: number
    ) => {
      const cx = w * 0.5;
      const floorY = h * 0.73;

      const fGrad = b.createLinearGradient(0, floorY, 0, floorY + 14);
      fGrad.addColorStop(0, "#b8b8b8");
      fGrad.addColorStop(1, "#000000");
      b.fillStyle = fGrad;
      b.fillRect(w * 0.22, floorY, w * 0.56, 14);

      const spread = 8 + clamp(lp * 1.6) * 26;
      b.strokeStyle = "#e0e0e0";
      b.lineWidth = 10;
      b.lineCap = "butt";

      b.beginPath();
      b.moveTo(cx - 4, h * 0.22);
      b.lineTo(cx - spread, floorY - 4);
      b.stroke();

      b.beginPath();
      b.moveTo(cx + 4, h * 0.22);
      b.lineTo(cx + spread, floorY - 4);
      b.stroke();

      b.fillStyle = "#ffffff";
      b.fillRect(cx - spread - 6, floorY - 6, 15, 6);
      b.fillRect(cx + spread - 3, floorY - 6, 16, 6);
    };

    const render = (time: number) => {
      rafId = requestAnimationFrame(render);
      if (!visible || document.hidden) return;

      frame++;
      const t = time * 0.001;

      if (frame % 15 === 1) {
        const cssAccent = getComputedStyle(document.documentElement)
          .getPropertyValue("--accent")
          .trim();
        if (cssAccent) accentHex = cssAccent;
      }

      const rect = trackEl.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const targetP = clamp(-rect.top / scrollable);

      smoothPRef.current += (targetP - smoothPRef.current) * 0.11;
      const p = smoothPRef.current;

      if (frame % 2 === 0 && Math.abs(p - lastUiPRef.current) > 0.0004) {
        lastUiPRef.current = p;
        setUiProgress(p);
      }

      bufCtx.fillStyle = "#000000";
      bufCtx.fillRect(0, 0, cols, rows);

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      let tintColor = accentHex;

      if (p < 0.12) {
        drawEvolutionScene(bufCtx, cols, rows, p / 0.12, t);
        tintColor = accentHex;
      } else if (p < 0.23) {
        drawToolsScene(bufCtx, cols, rows, (p - 0.12) / 0.11, t);
        tintColor = accentHex;
      } else if (p < 0.34) {
        drawSkylineScene(bufCtx, cols, rows, (p - 0.23) / 0.11);
        tintColor = "#e62248";
      } else if (p < 0.44) {
        const lp = (p - 0.34) / 0.1;
        drawWavesAndStairsScene(bufCtx, cols, rows, lp, t);
        tintColor = lp < 0.5 ? accentHex : "#d8d8d8";
      } else if (p < 0.53) {
        drawWarpTunnelScene(bufCtx, cols, rows, (p - 0.44) / 0.09, t);
        tintColor = accentHex;
      } else if (p < 0.73) {
        const reP = (p - 0.53) / 0.2;
        if (reP < 0.333) {
          drawRe3DScene(bufCtx, cols, rows, 0, reP / 0.333, t);
          tintColor = "#e62248";
        } else if (reP < 0.666) {
          drawRe3DScene(bufCtx, cols, rows, 1, (reP - 0.333) / 0.333, t);
          tintColor = accentHex;
        } else {
          drawRe3DScene(bufCtx, cols, rows, 2, (reP - 0.666) / 0.334, t);
          tintColor = "#e0e0e0";
        }
      } else if (p < 0.85) {
        const lp = (p - 0.73) / 0.12;
        drawChallengesAndBrainScene(bufCtx, cols, rows, lp, t);
        tintColor = lp < 0.46 ? "#a0a0a0" : "#e5e5e5";
      } else if (p < 0.94) {
        drawStepBeyondScene(bufCtx, cols, rows, (p - 0.85) / 0.09);
        tintColor = "#d6d6d6";
      }

      if (p < 0.94 && cols > 2 && rows > 2) {
        const data = bufCtx.getImageData(0, 0, cols, rows).data;
        const dotW = Math.max(1, cellSize - 1);

        ctx.fillStyle = tintColor;
        for (let y = 0; y < rows; y++) {
          const bRow = (y & 3) * 4;
          const rowOff = y * cols;
          for (let x = 0; x < cols; x++) {
            const lum = data[(rowOff + x) * 4];
            if (lum < 18) continue;
            const threshold = (BAYER_4X4[bRow + (x & 3)] + 0.5) * 16;
            if (lum > threshold && lum < 238) {
              ctx.fillRect(x * cellSize, y * cellSize, dotW, dotW);
            }
          }
        }

        ctx.fillStyle = "#ffffff";
        for (let y = 0; y < rows; y++) {
          const rowOff = y * cols;
          for (let x = 0; x < cols; x++) {
            const lum = data[(rowOff + x) * 4];
            if (lum >= 238) {
              ctx.fillRect(x * cellSize, y * cellSize, dotW, dotW);
            }
          }
        }
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  const p = uiProgress;
  const pct = Math.round(p * 100);

  const reP = clamp((p - 0.53) / 0.2);
  const reStage = reP < 0.333 ? 0 : reP < 0.666 ? 1 : 2;
  const reLocal =
    reStage === 0
      ? reP / 0.333
      : reStage === 1
      ? (reP - 0.333) / 0.333
      : (reP - 0.666) / 0.334;
  const reWord =
    reStage === 0
      ? typeHoldErase("VISIT", reLocal)
      : reStage === 1
      ? typeHoldErase("IMAGINE", reLocal)
      : typeSlice("DEFINE", reLocal * 2.2);
  const reRight =
    reStage === 0
      ? typeHoldErase("first principles", reLocal)
      : reStage === 1
      ? typeHoldErase("workflows", reLocal)
      : typeSlice("what's possible", reLocal * 2.1);
  const reBoxBg =
    reStage === 0
      ? "#e62248"
      : reStage === 1
      ? "var(--accent, #ffffff)"
      : "#ffffff";

  return (
    <section
      ref={trackRef}
      aria-label="Interactive halftone engineering sequence"
      className="cstory"
    >
      <div className="cstory__cue">
        <span>// INTERACTIVE SEQUENCE</span>
        <span className="cstory__cue-accent">SCROLL TO PLAY ↓</span>
      </div>

      <div className="cstory__sticky">
        <canvas ref={canvasRef} className="cstory__canvas" aria-hidden="true" />

        <div className="cstory__stage">
          {p < 0.12 && (
            <div className="cstory__s0">
              {typeSlice("EVOLUTION OF CRAFT", p / 0.08)}
              <span className="cstory__blink">_</span>
            </div>
          )}

          {p >= 0.12 && p < 0.23 && (() => {
            const lp = (p - 0.12) / 0.11;
            return (
              <div className="cstory__s1">
                <div className="cstory__display">
                  {typeSlice("THE TOOLS", lp * 2.6)}
                </div>
                <div className="cstory__s1-bot cstory__display">
                  <span>{typeSlice("HAVE", (lp - 0.25) * 3)}</span>
                  {lp > 0.45 && (
                    <span
                      className="cstory__box"
                      style={{ backgroundColor: "var(--accent, #ffffff)" }}
                    >
                      {typeSlice("EVOLVED", (lp - 0.45) * 2.5)}
                    </span>
                  )}
                  <span
                    className="cstory__caret"
                    style={{ backgroundColor: "var(--accent, #ffffff)" }}
                  />
                </div>
              </div>
            );
          })()}

          {p >= 0.23 && p < 0.34 && (() => {
            const lp = (p - 0.23) / 0.11;
            return (
              <div className="cstory__s2">
                <div className="cstory__s2-top cstory__display">
                  {typeSlice("HOW WE BUILD HAS", lp * 2.2)}
                  {lp < 0.55 && (
                    <span className="cstory__caret" style={{ backgroundColor: "#ffffff", marginLeft: "0.25rem" }} />
                  )}
                </div>
                {lp > 0.52 && (
                  <div className="cstory__s2-bot cstory__display">
                    {typeSlice("CHANGED", (lp - 0.52) * 3)}
                  </div>
                )}
              </div>
            );
          })()}

          {p >= 0.34 && p < 0.44 && (() => {
            const lp = (p - 0.34) / 0.1;
            const isWaves = lp < 0.5;
            const subP = isWaves ? lp / 0.5 : (lp - 0.5) / 0.5;
            return (
              <div className="cstory__s3">
                <span className="cstory__pill">
                  {typeSlice(
                    isWaves ? "We've made waves" : "We've levelled up",
                    subP * 1.9
                  )}
                  <span className="cstory__blink" style={{ marginLeft: "0.15rem" }}>|</span>
                </span>
              </div>
            );
          })()}

          {p >= 0.44 && p < 0.53 && (() => {
            const lp = (p - 0.44) / 0.09;
            return lp < 0.34 ? (
              <div className="cstory__s4-pre">
                {typeSlice("In 2026 we", lp / 0.25)}
                <span
                  className="cstory__caret cstory__caret--thin"
                  style={{ backgroundColor: "var(--accent, #ffffff)" }}
                />
              </div>
            ) : (
              <h2 className="cstory__s4-go">
                {typeSlice("GO DEEPER", (lp - 0.34) * 3.5)}
              </h2>
            );
          })()}

          {p >= 0.53 && p < 0.73 && (
            <div className="cstory__re">
              <div className="cstory__re-left">
                <span
                  className="cstory__re-badge"
                  style={{ backgroundColor: reBoxBg, color: "#000000" }}
                >
                  RE
                </span>
                <span>{reWord}</span>
              </div>

              <div className="cstory__re-gap" />

              <div className="cstory__re-right">
                {reRight}
                <span className="cstory__blink" style={{ marginLeft: "0.15rem" }}>_</span>
              </div>
            </div>
          )}

          {p >= 0.73 && p < 0.85 && (() => {
            const lp = (p - 0.73) / 0.12;
            return lp < 0.46 ? (
              <div className="cstory__s6-a cstory__display">
                <span className="cstory__box" style={{ backgroundColor: "#ffffff" }}>
                  REAL
                </span>
                <span style={{ color: "var(--accent, #ffffff)" }}>
                  {typeSlice("CHALLENGES", (lp / 0.46) * 2)}
                </span>
              </div>
            ) : (
              <div className="cstory__s6-b">
                <span>
                  {typeSlice("Stretch your thinking", ((lp - 0.46) / 0.54) * 2.2)}
                  <span className="cstory__blink" style={{ marginLeft: "0.15rem" }}>|</span>
                </span>
              </div>
            );
          })()}

          {p >= 0.85 && p < 0.94 && (() => {
            const lp = (p - 0.85) / 0.09;
            return (
              <div className="cstory__s7">
                <span className="cstory__pill">Step beyond</span>
                <span className="cstory__s7-badge cstory__display">
                  {typeSlice("WHAT'S NEXT", lp * 2.4)}
                </span>
              </div>
            );
          })()}

          {p >= 0.94 && (() => {
            const lp = (p - 0.94) / 0.06;
            return (
              <div className="cstory__finale">
                <p className="cstory__finale-text">
                  {typeSlice("Welcome to what we build next.", lp * 2.2)}
                  <span className="cstory__blink" style={{ marginLeft: "0.15rem" }}>|</span>
                </p>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="cstory__back"
                >
                  BACK TO CONTACT FORM ↑
                </button>
              </div>
            );
          })()}
        </div>

        <div className="cstory__rail" aria-hidden="true">
          <span className="cstory__rail-lbl">{String(pct).padStart(2, "0")}%</span>
          <div className="cstory__rail-bar">
            <div
              className="cstory__rail-fill"
              style={{ height: `${pct}%` }}
            />
          </div>
          <span className="cstory__rail-lbl cstory__rail-lbl--dim">08</span>
        </div>
      </div>
    </section>
  );
}
