import * as T from "three";
import { bodyHeight, steps, sample } from "./sculpt";
import type { Design } from "./studio";

export const defaultScale = 6;
export const wall = 0.032,
  lip = 0.01;
export function proportions(d: Design) {
  const h = bodyHeight(d),
    b = 0.29 + d.Belly * 0.004,
    n = 0.103 + d.Neck * 0.004,
    f = 0.17 + d.Foot * 0.0033;

  return { h, b, n, f };
}
export function outline(
  h: number,
  b: number,
  n: number,
  f: number,
  design?: Design,
  capture?: (values: number[]) => void,
) {
  const shoulder = b * (0.92 + ((design?.Shoulder ?? 50) - 50) * 0.006);
  const rim = n * (1.06 + ((design?.Rim ?? 50) - 50) * 0.008);
  const textured =
    design && (design.Ridges || design.Flutes || design.profile.length);
  const points =
    design?.form === "Mug"
      ? [
          [0.253, 0],
          [0.257, 0.06],
          [0.294, 0.16],
          [0.304, 0.48],
          [0.309, 0.72],
          [0.31, 0.92],
          [0.316, 1],
        ]
      : design?.form === "Plate"
        ? [
            [0.36, 0],
            [0.36, 0.16],
            [0.49, 0.26],
            [0.59, 0.45],
            [0.665, 0.76],
            [0.718, 0.91],
            [0.735, 1],
          ]
        : design?.form === "Bowl"
          ? [
              [0.245, 0],
              [0.25, 0.07],
              [0.375, 0.19],
              [0.492, 0.39],
              [0.558, 0.63],
              [0.59, 0.85],
              [0.603, 1],
            ]
          : [
              [f, 0],
              [f, 0.07],
              [b * 0.89, 0.28],
              [b, 0.51],
              [shoulder, 0.68],
              [n, 0.91],
              [rim, 1],
            ];
  const pts = new T.SplineCurve(
    points.map(([x, y]) => new T.Vector2(x, y * h)),
  ).getPoints(textured ? 192 : 64);
  if (capture) {
    let j = 1;
    capture(
      Array.from({ length: steps + 1 }, (_, i) => {
        const y = (h * i) / steps;
        while (j < pts.length - 1 && pts[j].y < y) j++;
        const a = pts[j - 1],
          b = pts[j];
        return T.MathUtils.lerp(a.x, b.x, (y - a.y) / (b.y - a.y));
      }),
    );
  }
  if (design?.profile.length) {
    for (const p of pts)
      p.x = T.MathUtils.clamp(
        p.x + sample(design.profile, p.y / h) / 1000,
        0.07,
        0.75,
      );
  }
  if (design?.Ridges) {
    for (const p of pts) {
      const y = p.y / h;
      p.x +=
        ((0.028 * design.Ridges) / 100) *
        Math.sin(Math.PI * y) *
        Math.cos(24 * Math.PI * y);
    }
  }

  return { pts, textured };
}
export function fluteDepth(flutes: number, y: number) {
  return ((0.055 * flutes) / 100) * Math.sin(Math.PI * y);
}

export function mugHandle(d: Design) {
  const { h, b, n, f } = proportions(d);
  const { pts } = outline(h, b, n, f, d);
  const edge = (p: T.Vector2) => p.x * (1 + fluteDepth(d.Flutes, p.y / h));
  const at = (y: number) =>
    edge(
      pts.reduce((a, p) =>
        Math.abs(p.y / h - y) < Math.abs(a.y / h - y) ? p : a,
      ),
    );
  const outer = Math.max(...pts.map(edge)) + 0.245;
  const path = new T.CatmullRomCurve3(
    [
      [at(0.8) - 0.016, 0.8],
      [outer - 0.085, 0.83],
      [outer, 0.69],
      [outer - 0.016, 0.47],
      [outer - 0.12, 0.29],
      [at(0.22) - 0.016, 0.22],
    ].map(([x, y]) => new T.Vector3(x, y * h, 0)),
  );
  return new T.TubeGeometry(path, 48, 0.043, 14, false);
}
export function dimensions(d: Design) {
  const { h, b, n, f } = proportions(d);
  const { pts } = outline(h, b, n, f, d);
  // The lathe has 16 equally spaced flutes with opposite crests.
  const radius = Math.max(
    ...pts.map((p) => p.x * (1 + fluteDepth(d.Flutes, p.y / h))),
  );
  const rim = pts[pts.length - 1].x;
  let overallWidth: number | undefined;
  if (d.form === "Mug") {
    const handle = mugHandle(d);
    handle.computeBoundingBox();
    overallWidth = (handle.boundingBox!.max.x + radius) * d.scale;
    handle.dispose();
  }
  return {
    overallWidth,
    height: (h + lip) * d.scale,
    maxDiameter: 2 * radius * d.scale,
    openingDiameter: 2 * (rim - wall) * d.scale,
    footDiameter: 2 * pts[0].x * d.scale,
  };
}
export function finishedSize(d: Design) {
  const size = dimensions(d);
  function convert(ratio: number) {
    const round = (n: number) => Number((n * ratio).toFixed(2));
    return {
      overallWidth: size.overallWidth ? round(size.overallWidth) : undefined,
      height: round(size.height),
      maxDiameter: round(size.maxDiameter),
      openingDiameter: round(size.openingDiameter),
      footDiameter: round(size.footDiameter),
    };
  }
  return { inches: convert(1), centimeters: convert(2.54) };
}
