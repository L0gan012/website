import type { Design } from "./studio";

// Signed radial offsets, in thousandths of a scene unit, from foot to lip.
export const steps = 96;
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x));

export function sample(values: number[], y: number) {
  const pos = clamp(y, 0, 1) * steps;
  const i = Math.floor(pos);
  const f = pos - i;
  return values[i] * (1 - f) + values[Math.min(i + 1, steps)] * f;
}

export function bodyHeight(d: Design) {
  return (d.form === "Plate" ? 0.1 : 0.51) + d.Height * 0.013;
}
export function pull(
  base: Design,
  radii: number[],
  center: number,
  width: number,
  dx: number,
  dy: number,
): { design: Design; target: number } {
  const height = bodyHeight(base);
  const rim = clamp((center - 0.86) / 0.12, 0, 1);
  const Height = clamp(Math.round(base.Height + (dy * rim) / 0.013), 0, 100);
  const shift = (dy / height) * (1 - rim);
  const target = clamp(center + shift, center * 0.2, 1 - (1 - center) * 0.2);
  const start = Math.max(0, Math.min(target, center) - width * 2);
  const end = Math.min(1, Math.max(target, center) + width * 2);
  const profile = radii.map((radius, i) => {
    const y = i / steps;
    // Inverse stretch around the grab point keeps rings ordered even on long pulls.
    let source = y;
    if (y > start && y < end) {
      const weight =
        y < target
          ? (y - start) / (target - start)
          : (end - y) / (end - target);
      source += (center - target) * weight;
    }
    const distance = (y - target) / width;
    const pressure = Math.exp(-0.5 * distance * distance);
    const previous = base.profile.length
      ? sample(base.profile, source) / 1000
      : 0;
    const next = sample(radii, source) + previous + dx * pressure;
    return Math.round(1000 * (clamp(next, 0.07, 0.75) - radius));
  });
  return {
    target,
    design: { ...base, Height, profile: profile.some(Boolean) ? profile : [] },
  };
}
