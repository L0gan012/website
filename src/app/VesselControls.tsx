import { useState } from "react";
import { initial, type Design } from "./studio";
import { dimensions } from "./measure";
import { accent, coverage, glazes, glazeName, patterns } from "./vessel";

const groups = {
  Size: [],
  Texture: ["Ridges", "Flutes"],
  Glaze: ["Gloss"],
} as const;
const textures = {
  Smooth: [0, 0],
  Ribbed: [60, 0],
  Fluted: [0, 70],
  Woven: [45, 55],
};
const sheens = { Matte: 5, Satin: 60, Glossy: 90 };
const presets: Record<string, Design> = {
  Vase: initial,
  Bowl: {
    ...initial,
    form: "Bowl",
    Height: 7,
    Belly: 69,
    Foot: 35,
    Neck: 98,
    Rim: 77,
    Shoulder: 75,
  },
  Mug: { ...initial, form: "Mug", Height: 13 },
  Plate: { ...initial, form: "Plate", Height: 4 },
};
export default function VesselControls({
  design,
  change,
}: {
  design: Design;
  change: (d: Design) => void;
}) {
  const [group, setGroup] = useState<keyof typeof groups>("Size");
  const [second, setSecond] = useState(false);
  const twoTone = design.pattern === 2 || design.pattern === 3;
  const editingSecond = twoTone && second;
  const activeColor = editingSecond ? accent(design) : design.glaze;
  function choose(color: string) {
    change(
      editingSecond
        ? { ...design, secondary: color }
        : { ...design, glaze: color },
    );
  }
  const texture = design.Ridges
    ? design.Flutes
      ? "Woven"
      : "Ribbed"
    : design.Flutes
      ? "Fluted"
      : "Smooth";
  const sheen =
    design.Gloss < 33 ? "Matte" : design.Gloss < 78 ? "Satin" : "Glossy";
  return (
    <div className="controls">
      <div className="tabs">
        {(Object.keys(groups) as (keyof typeof groups)[]).map((tab) => (
          <button
            key={tab}
            aria-pressed={tab === group}
            onClick={() => setGroup(tab)}
          >
            {tab}
          </button>
        ))}
      </div>
      {group === "Size" && (
        <>
          <div className="presets">
            {Object.entries(presets).map(([name, preset]) => (
              <button
                key={name}
                aria-pressed={design.form === name}
                onClick={() =>
                  change({
                    ...preset,
                    pattern: design.pattern,
                    secondary: design.secondary,
                    dip: design.dip,
                    rim: design.rim,
                    scale: design.scale,
                    glaze: design.glaze,
                    Gloss: design.Gloss,
                    Flutes: design.Flutes,
                    Ridges: design.Ridges,
                  })
                }
              >
                {name}
              </button>
            ))}
          </div>
          <Measurements design={design} change={change} />
        </>
      )}
      {group === "Texture" && (
        <>
          <div className="texture-grid">
            {Object.entries(textures).map(([name, [Ridges, Flutes]]) => (
              <button
                key={name}
                aria-pressed={texture === name}
                onClick={() => change({ ...design, Ridges, Flutes })}
              >
                <i className={name} style={{ backgroundColor: design.glaze }} />
                {name}
              </button>
            ))}
          </div>
          <p className="finish-caption">Adjust the depth of each pattern.</p>
        </>
      )}
      {group === "Glaze" && (
        <>
          <div className="color-heading">
            {twoTone ? (
              <div className="color-slots">
                <button
                  aria-pressed={!editingSecond}
                  onClick={() => setSecond(false)}
                >
                  <i style={{ background: design.glaze }} />
                  Body
                </button>
                <button
                  aria-pressed={editingSecond}
                  onClick={() => setSecond(true)}
                >
                  <i style={{ background: accent(design) }} />
                  {design.pattern === 2 ? "Dip color" : "Rim color"}
                </button>
              </div>
            ) : (
              <strong>{glazeName(design)}</strong>
            )}
            <label>
              Custom
              <input
                aria-label="Custom color"
                type="color"
                value={activeColor}
                onChange={(e) => choose(e.target.value)}
              />
            </label>
          </div>
          <section className="palette">
            {Object.entries(glazes).map(([name, c]) => (
              <button
                key={name}
                aria-label={name}
                title={name}
                aria-pressed={activeColor === c}
                style={{ background: c }}
                onClick={() => choose(c)}
              />
            ))}
          </section>
          <div className="presets finishes">
            {patterns.map((name, pattern) => (
              <button
                key={name}
                aria-pressed={(design.pattern ?? 0) === pattern}
                onClick={() => {
                  setSecond(pattern >= 2);
                  change({ ...design, pattern });
                }}
              >
                {name}
              </button>
            ))}
          </div>
          {twoTone && (
            <label className="coverage">
              {design.pattern === 2 ? "Dip height" : "Rim depth"}
              <input
                type="range"
                aria-label={design.pattern === 2 ? "Dip height" : "Rim depth"}
                min="0"
                max="100"
                value={coverage(design)}
                onChange={(e) =>
                  change({
                    ...design,
                    [design.pattern === 2 ? "dip" : "rim"]: +e.target.value,
                  })
                }
              />
              <span>{coverage(design)}%</span>
            </label>
          )}
          <div className="presets finishes">
            {Object.entries(sheens).map(([name, Gloss]) => (
              <button
                key={name}
                aria-pressed={sheen === name}
                onClick={() => change({ ...design, Gloss })}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      )}
      {groups[group].map((k) => (
        <label key={k}>
          {k}
          <input
            aria-label={k}
            type="range"
            value={design[k]}
            onChange={(e) => change({ ...design, [k]: +e.target.value })}
          />
          <span>{design[k]}</span>
        </label>
      ))}
    </div>
  );
}

function Measurements({
  design,
  change,
}: {
  design: Design;
  change: (d: Design) => void;
}) {
  const size = dimensions(design);
  const [draft, setDraft] = useState<{
    key: "height" | "maxDiameter";
    text: string;
  } | null>(null);
  return (
    <>
      <p className="size-note">
        Finished size in inches. Change either measurement to scale the whole
        piece.
      </p>
      <div className="measurements">
        {(["height", "maxDiameter"] as const).map((key) => (
          <label key={key}>
            {key === "height" ? "Height" : "Max diameter"}
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              min={Math.ceil((size[key] / design.scale) * 50) / 100}
              max={Math.floor((size[key] / design.scale) * 6000) / 100}
              value={draft?.key === key ? draft.text : size[key].toFixed(2)}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const text = e.target.value;
                setDraft({ key, text });
                const scale =
                  Math.round(
                    ((Number(text) * design.scale) / size[key]) * 10000,
                  ) / 10000;
                if (scale >= 0.5 && scale <= 60) change({ ...design, scale });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={() => setDraft(null)}
            />
          </label>
        ))}
      </div>
      <div className="diameters">
        <span>Opening Ø {size.openingDiameter.toFixed(2)}″</span>
        <span>Foot Ø {size.footDiameter.toFixed(2)}″</span>
        {size.overallWidth && (
          <span className="handle-size">
            With handle {size.overallWidth.toFixed(2)}″ wide
          </span>
        )}
      </div>
    </>
  );
}
