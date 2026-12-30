import { defaultScale, finishedSize } from "./measure";
import { steps } from "./sculpt";
import type { Design } from "./studio";
export const glazes = {
  Terracotta: "#cd6844",
  Honey: "#e4a14c",
  Ivory: "#ffe4bc",
  Sage: "#9ea688",
  Lagoon: "#297975",
  Midnight: "#304455",
  Blush: "#dc9990",
  Plum: "#75475a",
  Celadon: "#a4cbba",
  Cobalt: "#345a9c",
  Chalk: "#faf5e9",
  Charcoal: "#383536",
};
export const patterns = ["Solid", "Speckled", "Dipped", "Rim"] as const;
export const recipient = "logan.kiln.time@gmail.com";
const extras = ["Shoulder", "Rim", "Ridges", "Flutes", "Gloss"] as const;
const defaults = [50, 50, 0, 0, 60];
const dimensions = ["Height", "Belly", "Neck", "Foot"] as const;

export function accent(d: Design) {
  return d.secondary || (d.pattern === 3 ? "#feeccb" : "#d0a47e");
}
export function coverage(d: Design) {
  return d.pattern === 3 ? (d.rim ?? 7) : (d.dip ?? 32);
}
export function encode(d: Design) {
  const fields = [...dimensions.map((k) => d[k]), d.glaze.slice(1)];
  if (extras.some((k, i) => d[k] !== defaults[i]))
    fields.push(...extras.map((k) => d[k]));
  const twoTone = d.pattern === 2 || d.pattern === 3;
  const contrast =
    twoTone && (d.secondary || coverage(d) !== (d.pattern === 3 ? 7 : 32))
      ? accent(d).slice(1) + "." + coverage(d) + "!"
      : "";
  const code =
    (d.pattern ? d.pattern + "!" : "") +
    contrast +
    (d.form === "Vase" ? "" : d.form + ".") +
    fields.join("-") +
    (d.scale === defaultScale ? "" : ":" + Math.round(d.scale * 10000));
  if (!d.profile.length) return code;
  return (
    code +
    "~" +
    d.profile.map((v) => (v + 1024).toString(16).padStart(3, "0")).join("")
  );
}

export function decode(code: string): Design | null {
  const pattern = code[1] === "!" ? Number(code[0]) : 0;
  if (code[1] === "!") {
    if (!Number.isInteger(pattern) || pattern < 1 || pattern >= patterns.length)
      return null;
    code = code.slice(2);
  }
  const contrast = code.match(/^([0-9a-f]{6})\.(100|[1-9]?\d)!/);
  if (contrast) {
    if (pattern !== 2 && pattern !== 3) return null;
    code = code.slice(contrast[0].length);
  }
  const prefix = code.match(/^(Bowl|Mug|Plate)\./);
  const form = (prefix?.[1] ?? "Vase") as Design["form"];
  const [settings, curve, ...rest] = code
    .slice(prefix?.[0].length ?? 0)
    .split("~");
  if (rest.length) return null;
  const profile: number[] = [];
  if (curve !== undefined) {
    if (curve.length !== (steps + 1) * 3 || !/^[a-f0-9]+$/.test(curve))
      return null;
    for (let i = 0; i < curve.length; i += 3) {
      const value = parseInt(curve.slice(i, i + 3), 16) - 1024;
      if (Math.abs(value) > 1000) return null;
      profile.push(value);
    }
  }
  const [params, physical, ...extra] = settings.split(":");
  if (extra.length || (physical !== undefined && !/^\d{4,6}$/.test(physical)))
    return null;
  const scale =
    physical === undefined ? defaultScale : Number(physical) / 10000;
  if (scale < 0.5 || scale > 60) return null;
  const parts = params.split("-");
  if (parts.length !== 5 && parts.length !== 10) return null;
  const glaze = "#" + parts[4];
  if (
    !/^#[0-9a-f]{6}$/.test(glaze) ||
    !parts
      .filter((_, i) => i !== 4)
      .every((value) => /^(100|[1-9]?\d)$/.test(value))
  )
    return null;
  const [Height, Belly, Neck, Foot] = parts.map(Number);
  const [Shoulder, Rim, Ridges, Flutes, Gloss] =
    parts.length === 5 ? defaults : parts.slice(5).map(Number);
  return {
    pattern,
    secondary: contrast ? "#" + contrast[1] : "",
    dip: contrast && pattern === 2 ? Number(contrast[2]) : 32,
    rim: contrast && pattern === 3 ? Number(contrast[2]) : 7,
    form,
    scale,
    profile,
    Height,
    Belly,
    Neck,
    Foot,
    glaze,
    Shoulder,
    Rim,
    Ridges,
    Flutes,
    Gloss,
  };
}

export function glazeName(d: Design) {
  return (
    Object.entries(glazes).find(([, hex]) => hex === d.glaze)?.[0] ?? d.glaze
  );
}

export function details(d: Design) {
  const m = finishedSize(d).inches;
  return (
    (d.pattern >= 2
      ? glazeName({ ...d, glaze: accent(d) }) +
        " " +
        (d.pattern === 2 ? "dip" : "rim") +
        " " +
        coverage(d) +
        "% · "
      : "") +
    m.height +
    "″ tall · " +
    m.maxDiameter +
    "″ wide · " +
    m.openingDiameter +
    "″ opening · " +
    m.footDiameter +
    "″ foot" +
    (m.overallWidth ? " · " + m.overallWidth + "″ with handle" : "")
  );
}
