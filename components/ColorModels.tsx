"use client";

import { useState, type ComponentType } from "react";
import { colord, extend } from "colord";
import oklchPlugin from "colord/plugins/oklch";
import { HexColorPicker, HslaStringColorPicker, OklchStringColorPicker, RgbaStringColorPicker } from "react-colorful";

// The glow under each picker is parsed by colord, which needs this for oklch()
extend([oklchPlugin]);

const toColord = (value: unknown) => colord(value as never);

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

export function ColorModels() {
  return (
    // Every value is a CSS color string, from the oldest format to the newest
    <div className="models-grid">
      <Model name="HexColorPicker" Picker={HexColorPicker} initial="#2ebee6" format={(c) => JSON.stringify(c)} />
      <Model
        name="RgbaStringColorPicker"
        Picker={RgbaStringColorPicker}
        initial="rgba(224, 170, 34, 0.8)"
        format={(c) => JSON.stringify(c)}
      />
      <Model
        name="HslaStringColorPicker"
        Picker={HslaStringColorPicker}
        initial="hsla(268, 69%, 51%, 0.9)"
        format={(c) => JSON.stringify(c)}
      />
      <Model
        name="OklchStringColorPicker"
        Picker={OklchStringColorPicker}
        initial="oklch(0.72 0.17 150)"
        format={(c) => JSON.stringify(c)}
      />
    </div>
  );
}
