"use client";

import { useState, type ComponentType } from "react";
import { colord, extend } from "colord";
import oklchPlugin from "colord/plugins/oklch";
import {
  HexColorPicker,
  HsvaStringColorPicker,
  OklchStringColorPicker,
  RgbaColorPicker,
  type RgbaColor,
} from "react-colorful";

// The glow under each picker is parsed by colord, which needs this for oklch()
extend([oklchPlugin]);

// colord parses HSV objects but not "hsv(a)(…)" strings
const toColord = (value: unknown) => {
  if (typeof value === "string") {
    const m = /^hsva?\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%(?:[,\s/]+([\d.]+))?/i.exec(value);
    if (m) return colord({ h: +m[1], s: +m[2], v: +m[3], a: m[4] === undefined ? 1 : +m[4] });
  }
  return colord(value as never);
};

type PickerProps<T> = { color: T; onChange: (c: T) => void };

function Model<T extends string | object>({
  name,
  Picker,
  initial,
  format,
}: {
  name: string;
  Picker: ComponentType<PickerProps<T>>;
  initial: T;
  format: (c: T) => string;
}) {
  const [color, setColor] = useState<T>(initial);
  const glow = toColord(color).alpha(0.7).toRgbString();

  return (
    <figure className="model">
      <div className="model-stage">
        <span className="glow" style={{ background: glow }} aria-hidden />
        <div className="picker picker--model">
          <Picker color={color} onChange={setColor} />
        </div>
      </div>
      <figcaption>
        <code className="model-name">{`<${name} />`}</code>
        <code className="model-value">{format(color)}</code>
      </figcaption>
    </figure>
  );
}

const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

export function ColorModels() {
  return (
    <div className="models-grid">
      <Model name="HexColorPicker" Picker={HexColorPicker} initial="#2ebee6" format={(c) => JSON.stringify(c)} />
      <Model<RgbaColor>
        name="RgbaColorPicker"
        Picker={RgbaColorPicker}
        initial={{ r: 224, g: 170, b: 34, a: 0.8 }}
        format={(c) => `{ r: ${c.r}, g: ${c.g}, b: ${c.b}, a: ${round(c.a, 2)} }`}
      />
      <Model
        name="OklchStringColorPicker"
        Picker={OklchStringColorPicker}
        initial="oklch(0.72 0.17 150)"
        format={(c) => JSON.stringify(c)}
      />
      <Model
        name="HsvaStringColorPicker"
        Picker={HsvaStringColorPicker}
        initial="hsva(268, 80%, 85%, 1)"
        format={(c) => JSON.stringify(c)}
      />
    </div>
  );
}
