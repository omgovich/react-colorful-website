"use client";

import { useEffect, useState } from "react";
import { links } from "@/lib/links";
import { CopyButton } from "./CopyButton";
import { GamutChart } from "./GamutChart";

/**
 * Only for visitors whose screen can show Display P3: on an sRGB screen the pitch ("your screen
 * shows more colors") would not be true. Rendered on the client only, so sRGB screens never see it.
 */
export function GamutSection() {
  const [p3, setP3] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(color-gamut: p3)");
    const update = () => setP3(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  if (!p3) return null;

  return (
    <section id="gamut" className="section gamut">
      <div className="gamut-layout">
        <div className="section-head">
          <p className="kicker">New in 5.9 · Display P3</p>
          <h2 className="h2">
            <span>Your screen has more colors.</span> <span>Now your picker does too.</span>
          </h2>
        </div>
        <div className="gamut-copy">
          <p className="lead gamut-lead">
            Most pickers stop at sRGB, the dashed triangle. The OKLCH and OKLab pickers in react-colorful reach the
            whole Display P3 gamut your screen shows.
          </p>
          <CopyButton value='<OklchColorPicker gamut="p3" />' className="gamut-code" label="Copy the P3 picker snippet">
            <code>
              {"<"}
              <span className="t-f">OklchColorPicker</span> gamut=<span className="t-s">&quot;p3&quot;</span> {"/>"}
            </code>
          </CopyButton>
          <div className="gamut-actions">
            <a className="pill pill--light" href={`${links.playground}/#oklch-gamuts`} target="_blank" rel="noreferrer">
              Open playground
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M7 17 17 7M7 7h10v10" />
              </svg>
            </a>
            <a className="pill pill--ghost" href={links.docs} target="_blank" rel="noreferrer">
              Read the docs
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M7 17 17 7M7 7h10v10" />
              </svg>
            </a>
          </div>
        </div>
        <GamutChart />
      </div>
    </section>
  );
}
