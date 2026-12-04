"use client";

import { useEffect, useMemo, useState } from "react";
import { OklchColorPicker, type OklchColor } from "react-colorful";
import { okhsvToOklch, pastEdge, type ColorGamut } from "@/lib/okhsv";

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
const css = ({ l, c, h }: OklchColor) => `oklch(${round(l, 2)} ${round(c, 3)} ${round(h, 0)})`;

const ROWS = 48;

/**
 * Where sRGB ends inside the P3 square of a hue, as an SVG path in square units (0..1, x =
 * saturation, y = 1 − value). Each row is bisected for the first saturation past the sRGB edge;
 * the shape to the right of it holds colors that only P3 can show.
 */
const srgbEdge = (h: number) => {
  const points: [number, number][] = [];
  // The very top row (v = 1) sits on the edge of both gamuts and reads as "outside" from float
  // noise alone, so the curve starts a hair below it
  for (let i = 0; i <= ROWS; i++) {
    // …and ends a hair above black, where every color fits both gamuts and the edge would
    // collapse into the corner
    const v = 1 - Math.min(Math.max(i, 0.25), ROWS - 0.25) / ROWS;
    const outside = (s: number) => {
      const [l, c] = okhsvToOklch(h, s, v, "p3");
      return pastEdge(l, c, h, "srgb");
    };
    let s = 1;
    if (outside(1)) {
      let lo = 0;
      let hi = 1;
      for (let step = 0; step < 24; step++) {
        const mid = (lo + hi) / 2;
        if (outside(mid)) hi = mid;
        else lo = mid;
      }
      s = lo;
    }
    points.push([s, 1 - v]);
  }
  const line = points.map(([x, y], i) => `${i ? "L" : "M"}${round(x, 4)} ${round(y, 4)}`).join(" ");
  return { line, area: `${line} L1 1 L1 0 Z` };
};

/** Twelve stops around the hue circle, so both strips use the same hues */
const HUES = Array.from({ length: 13 }, (_, i) => i * 30);
const hslStrip = `linear-gradient(to right, ${HUES.map((h) => `hsl(${h} 100% 50%)`).join(", ")})`;
const oklchStrip = `linear-gradient(to right, ${HUES.map((h) => `oklch(0.72 0.15 ${h})`).join(", ")})`;

export function GamutSection() {
  const [gamut, setGamut] = useState<ColorGamut>("p3");
  const [color, setColor] = useState<OklchColor>({ l: 0.84, c: 0.26, h: 146 });
  const [gray, setGray] = useState(false);
  const [screenP3, setScreenP3] = useState<boolean | null>(null);

  useEffect(() => {
    const query = window.matchMedia("(color-gamut: p3)");
    const update = () => setScreenP3(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const edge = useMemo(() => srgbEdge(color.h), [color.h]);
  const p3Only = pastEdge(color.l, color.c, color.h, "srgb");

  return (
    <section id="gamut" className="section gamut">
      <div className="section-head">
        <p className="kicker">New in 5.9 · OKLCH and OKLab</p>
        <h2 className="h2">Beyond sRGB.</h2>
        <p className="lead gamut-lead">
          The OKLCH and OKLab pickers reach the wide-gamut Display P3 colors that modern screens can show, and move
          through hues the way people see them.
        </p>
      </div>

      <div className="gamut-grid">
        <div className="gamut-card">
          <div className="gamut-toolbar">
            <div className="segmented" role="group" aria-label="Gamut">
              {(["srgb", "p3"] as const).map((g) => (
                <button key={g} type="button" aria-pressed={gamut === g} onClick={() => setGamut(g)}>
                  {g === "srgb" ? "sRGB" : "Display P3"}
                </button>
              ))}
            </div>
            <span className="screen-note" data-p3={screenP3 ?? undefined}>
              {screenP3 === null
                ? ""
                : screenP3
                  ? "Your screen shows P3"
                  : "Your screen is sRGB: P3 colors look clipped here"}
            </span>
          </div>

          <div className="picker picker--gamut">
            <OklchColorPicker color={color} onChange={setColor} gamut={gamut} aria-label="Pick an OKLCH color" />
            {gamut === "p3" && (
              <svg className="gamut-edge" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
                <path d={edge.area} className="gamut-edge-area" />
                <path d={edge.line} className="gamut-edge-line" />
              </svg>
            )}
          </div>

          <p className="gamut-legend" data-visible={gamut === "p3" || undefined}>
            <i aria-hidden /> Right of the line: colors only Display P3 can show
          </p>

          <div className="gamut-value">
            <span className="gamut-swatch" style={{ background: css(color) }} />
            <code>{css(color)}</code>
            <span className="gamut-badge" data-p3={p3Only || undefined}>
              {p3Only ? "P3 only" : "fits sRGB"}
            </span>
          </div>
          <code className="gamut-snippet">
            {"<"}
            <span className="t-f">OklchColorPicker</span> gamut=<span className="t-s">&quot;{gamut}&quot;</span> {"/>"}
          </code>
        </div>

        <div className="gamut-card gamut-even">
          <div className="gamut-toolbar">
            <p className="gamut-card-title">Even hues</p>
            <button type="button" className="toggle" aria-pressed={gray} onClick={() => setGray(!gray)}>
              <span className="toggle-knob" aria-hidden />
              Grayscale
            </button>
          </div>
          <p className="gamut-card-text">
            The same hue circle at a fixed lightness. In HSL, yellow glares and blue sinks; in OKLCH every hue
            looks equally bright. Turn on grayscale to see it.
          </p>
          <div className="strips" data-gray={gray || undefined}>
            <div className="strip-row">
              <code>hsl</code>
              <span className="strip" style={{ background: hslStrip }} />
            </div>
            <div className="strip-row">
              <code>oklch</code>
              <span className="strip" style={{ background: oklchStrip }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
