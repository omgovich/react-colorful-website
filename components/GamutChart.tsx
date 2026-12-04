"use client";

import { useEffect, useRef } from "react";

// Gamut primaries as CIE 1931 chromaticities (x, y): red, green, blue
const SRGB: [number, number][] = [[0.64, 0.33], [0.3, 0.6], [0.15, 0.06]];
const P3: [number, number][] = [[0.68, 0.32], [0.265, 0.69], [0.15, 0.06]];

// XYZ (D65) → linear RGB
const TO_P3 = [
  [2.4934969, -0.9313836, -0.4027108],
  [-0.829489, 1.7626641, 0.0236247],
  [0.0358458, -0.0761724, 0.9568845],
];
const TO_SRGB = [
  [3.2404542, -1.5371385, -0.4985314],
  [-0.969266, 1.8760108, 0.041556],
  [0.0556434, -0.2040259, 1.0572252],
];

// Turned so the P3 triangle stands on its blue–red edge, green vertex up. (u, v) are the turned
// coordinates around the white point.
const WHITE: [number, number] = [0.3127, 0.329];
const ANGLE = Math.atan2(P3[0][1] - P3[2][1], P3[0][0] - P3[2][0]);
const COS = Math.cos(ANGLE);
const SIN = Math.sin(ANGLE);
const turn = ([x, y]: [number, number]): [number, number] => {
  const dx = x - WHITE[0];
  const dy = y - WHITE[1];
  return [dx * COS + dy * SIN, -dx * SIN + dy * COS];
};
const unturn = (u: number, v: number): [number, number] => [
  WHITE[0] + u * COS - v * SIN,
  WHITE[1] + u * SIN + v * COS,
];

// The window around the turned P3 triangle, with room for the lines' width
const PAD = 0.006;
const corners = P3.map(turn);
const U0 = Math.min(...corners.map(([u]) => u)) - PAD;
const U1 = Math.max(...corners.map(([u]) => u)) + PAD;
const V0 = Math.min(...corners.map(([, v]) => v)) - PAD;
const V1 = Math.max(...corners.map(([, v]) => v)) + PAD;
const ASPECT = (U1 - U0) / (V1 - V0);
const at = (point: [number, number]) => {
  const [u, v] = turn(point);
  return { left: `${((u - U0) / (U1 - U0)) * 100}%`, top: `${(1 - (v - V0) / (V1 - V0)) * 100}%` };
};
const SRGB_CENTER: [number, number] = [
  (SRGB[0][0] + SRGB[1][0] + SRGB[2][0]) / 3,
  (SRGB[0][1] + SRGB[1][1] + SRGB[2][1]) / 3,
];

const encode = (v: number) =>
  Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));

/**
 * Every color Display P3 can show, as a triangle of chromaticities at full brightness, with the
 * smaller sRGB triangle dashed inside. Painted in the P3 color space where the browser supports it.
 */
export function GamutChart() {
  const ref = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    canvas.width = w;
    canvas.height = h;

    let p3 = true;
    let ctx = canvas.getContext("2d", { colorSpace: "display-p3" }) as CanvasRenderingContext2D | null;
    if (!ctx || ctx.getContextAttributes?.().colorSpace !== "display-p3") {
      p3 = false;
      ctx = canvas.getContext("2d");
    }
    if (!ctx) return;
    const matrix = p3 ? TO_P3 : TO_SRGB;
    const toCanvas = (point: [number, number]): [number, number] => {
      const [u, v] = turn(point);
      return [((u - U0) / (U1 - U0)) * w, (1 - (v - V0) / (V1 - V0)) * h];
    };
    const path = (points: [number, number][]) => {
      ctx!.beginPath();
      points.map(toCanvas).forEach(([cx, cy], k) => (k ? ctx!.lineTo(cx, cy) : ctx!.moveTo(cx, cy)));
      ctx!.closePath();
    };

    // Every pixel as its chromaticity at full brightness
    const image = p3 ? ctx.createImageData(w, h, { colorSpace: "display-p3" }) : ctx.createImageData(w, h);
    for (let j = 0; j < h; j++) {
      const v = V0 + (1 - (j + 0.5) / h) * (V1 - V0);
      for (let i = 0; i < w; i++) {
        const [x, y] = unturn(U0 + ((i + 0.5) / w) * (U1 - U0), v);
        if (y <= 0.001) continue;
        const X = x / y;
        const Z = (1 - x - y) / y;
        const rgb = matrix.map(([a, b, c]) => Math.max(0, a * X + b + c * Z));
        const max = Math.max(...rgb) || 1;
        const o = (j * w + i) * 4;
        image.data[o] = encode(rgb[0] / max);
        image.data[o + 1] = encode(rgb[1] / max);
        image.data[o + 2] = encode(rgb[2] / max);
        image.data[o + 3] = 255;
      }
    }
    const buffer = document.createElement("canvas");
    buffer.width = w;
    buffer.height = h;
    const bctx = (p3 ? buffer.getContext("2d", { colorSpace: "display-p3" }) : buffer.getContext("2d")) as CanvasRenderingContext2D;
    bctx.putImageData(image, 0, 0);

    // Only the P3 triangle is painted: no screen here shows the colors outside it
    ctx.save();
    path(P3);
    ctx.clip();
    ctx.drawImage(buffer, 0, 0);
    ctx.restore();

    path(SRGB);
    ctx.setLineDash([7 * dpr, 6 * dpr]);
    ctx.lineWidth = 2 * dpr;
    // Dark and translucent: a quiet line that reads on the pale middle
    ctx.strokeStyle = "rgba(11,11,15,0.32)";
    ctx.stroke();

    // The triangle's own light, blurred by CSS into the dark background. A small copy is enough
    const glow = glowRef.current;
    const gctx = glow
      ? ((p3 ? glow.getContext("2d", { colorSpace: "display-p3" }) : glow.getContext("2d")) as CanvasRenderingContext2D | null)
      : null;
    if (glow && gctx) {
      glow.width = Math.round(w / 8);
      glow.height = Math.round(h / 8);
      gctx.drawImage(canvas, 0, 0, glow.width, glow.height);
    }
  }, []);

  return (
    <div className="gamut-chart" style={{ aspectRatio: ASPECT }}>
      <canvas ref={glowRef} className="gamut-chart-glow" aria-hidden />
      <canvas ref={ref} className="gamut-chart-canvas" aria-hidden />
      <span className="gamut-chart-label gamut-chart-label--top" style={at(P3[1])}>
        Display P3
      </span>
      <span className="gamut-chart-label gamut-chart-label--dim gamut-chart-label--center" style={at(SRGB_CENTER)}>
        sRGB
      </span>
    </div>
  );
}
