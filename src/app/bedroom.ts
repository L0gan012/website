import * as T from "three";
import type { Tools } from "./workshops";

export function bedroom(
  scene: T.Scene,
  { box, cyl, mesh, plant, shadow }: Tools,
  logo: T.Texture,
) {
  const walnut = "#75432c",
    oak = "#ba7243",
    cream = "#fcf3f0",
    pink = "#f4b191",
    berry = "#69344d",
    gold = "#d49a51",
    green = "#39756a";
  // Platform bed and nightstand
  box(-3.94, 0.04, 0.37, 4.53, 0.07, 6.93, "#bb673f");
  for (let j = 0; j < 7; j++)
    box(
      -3.94,
      0.079,
      3.02 + j * 0.102,
      4.45,
      0.01,
      0.044,
      j % 2 ? pink : cream,
    );
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      cyl(-3.98 + i * 1.36, 0.36, -0.18 + j * 2.14, 0.11, 0.73, walnut, 0.06);
  shadow(-3.98, 0, -0.22, 5, 7);
  box(-3.98, 1.4, -3.48, 3.83, 2.42, 0.22, walnut, 0.09);
  for (let i = 0; i < 18; i++)
    box(-5.68 + i * 0.2, 1.95, -3.33, 0.104, 1.16, 0.079, oak);
  box(-3.98, 0.72, -0.47, 3.68, 0.26, 5.69, oak, 0.08);
  box(-3.98, 1.01, -0.47, 3.49, 0.43, 5.48, cream, 0.17);
  box(-3.98, 1.21, 0.18, 3.63, 0.39, 4.25, green, 0.16);
  box(-3.98, 1.41, -1.53, 3.62, 0.16, 0.77, "#75aa92", 0.07);
  for (const side of [-1, 1])
    box(
      -3.98 + 0.82 * side,
      1.47,
      -2.65,
      1.57,
      0.39,
      1.03,
      cream,
      0.19,
    ).rotation.x = 0.32;
  box(-3.98, 1.42, 1.52, 3.67, 0.09, 1.1, pink, 0.04);
  for (let i = 0; i < 5; i++)
    box(-3.98, 1.47, 1.14 + i * 0.19, 3.65, 0.01, 0.078, berry);
  box(-1.43, 0.69, -1.94, 1.06, 1.18, 1.02, oak, 0.04);
  box(-1.43, 0.93, -1.4, 0.91, 0.47, 0.063, walnut);
  box(-1.43, 0.96, -1.34, 0.32, 0.05, 0.06, gold);
  cyl(-1.43, 1.49, -1.94, 0.085, 0.47, gold);
  mesh(
    new T.SphereGeometry(0.33),
    new T.MeshBasicMaterial({ color: "#fff0bf" }),
    -1.43,
    1.99,
    -1.94,
  );
  // Framed print
  box(-4.09, 3.86, -3.84, 2.75, 2.04, 0.14, walnut);
  box(-4.09, 3.86, -3.74, 2.56, 1.85, 0.06, cream);
  for (let j = 0; j < 3; j++)
    mesh(
      new T.CircleGeometry(0.59, 40),
      [pink, berry, green][j],
      -4.73 + 0.65 * j,
      4.07 - j * 0.22,
      -3.69 + j * 0.014,
    );
  plant(5.36, 0, 1.37, 1.85);
  plant(-5.12, 0, 3.72, 1.29);
  // Open walnut closet
  box(1.92, 2.54, -3.83, 7.02, 5.08, 0.18, walnut);
  for (let i = 0; i < 34; i++)
    box(-1.41 + i * 0.202, 2.52, -3.708, 0.17, 4.98, 0.052, "#965937");
  for (const x of [-1.58, 3.27, 5.42])
    box(x, 2.54, -3.06, 0.16, 5.08, 1.66, oak);
  for (const y of [0.14, 1.18, 4.98])
    box(1.92, y, -3.05, 7.19, 0.19, 1.76, oak);
  for (let i = 0; i < 3; i++) {
    const x = -0.41 + i * 2.34;
    box(x, 0.65, -3.02, 2.28, 0.84, 1.49, walnut);
    box(x, 0.65, -2.23, 2.23, 0.78, 0.095, "#ae6036");
    box(x, 0.81, -2.15, 0.61, 0.065, 0.08, gold);
  }
  for (const y of [2.28, 3.53]) box(4.34, y, -3.02, 2.11, 0.14, 1.59, oak);
  for (let i = 0; i < 4; i++)
    box(
      4.32,
      1.39 + i * 0.206,
      -2.98,
      1.56,
      0.204,
      1.13,
      [cream, pink, green, berry][i],
      0.09,
    );
  plant(4.36, 3.61, -2.89, 0.96);
  cyl(0.84, 4.52, -2.87, 0.052, 4.76, gold).rotation.z = Math.PI / 2;
  for (const x of [-0.21, 2.15]) {
    mesh(
      new T.TorusGeometry(0.13, 0.026, 8, 20, Math.PI * 1.55),
      gold,
      x,
      4.49,
      -2.87,
    );
    cyl(x, 4.25, -2.87, 0.029, 0.29, gold);
    for (const side of [-1, 1])
      box(x + side * 0.42, 3.98, -2.87, 0.93, 0.093, 0.11, oak).rotation.z =
        -side * 0.36;
  }
  const mark = (x: number, y: number, z: number, w: number) =>
    mesh(
      new T.PlaneGeometry(w, w * 0.272),
      new T.MeshBasicMaterial({
        map: logo,
        transparent: true,
        depthWrite: false,
      }),
      x,
      y,
      z,
    );
  const start = scene.children.length;
  // The first mesh of each item sits at its base for gallery framing.
  const shape = new T.Shape();
  shape.moveTo(-0.64, 0);
  for (const [x, y] of [
    [-0.61, 1.22],
    [-0.89, 1.04],
    [-1.11, 1.53],
    [-0.67, 1.87],
    [-0.31, 1.98],
  ])
    shape.lineTo(x, y);
  shape.bezierCurveTo(-0.26, 1.64, 0.26, 1.64, 0.31, 1.98);
  for (const [x, y] of [
    [0.67, 1.87],
    [1.11, 1.53],
    [0.89, 1.04],
    [0.61, 1.22],
    [0.64, 0],
  ])
    shape.lineTo(x, y);
  shape.closePath();
  mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.15,
      bevelThickness: 0.034,
      bevelSize: 0.035,
      bevelSegments: 4,
    }),
    pink,
    -0.21,
    1.99,
    -2.84,
  );
  mark(-0.21, 3.31, -2.646, 0.97);
  const second = scene.children.length;
  mesh(
    new T.TorusGeometry(0.43, 0.058, 10, 40, Math.PI),
    cream,
    2.15,
    3.55,
    -2.78,
  );
  for (const side of [-1, 1])
    box(2.15 + side * 0.43, 3.38, -2.78, 0.115, 0.39, 0.1, cream);
  box(2.15, 2.54, -2.78, 1.58, 1.56, 0.36, cream, 0.1);
  mark(2.15, 2.64, -2.59, 1.15);
  const third = scene.children.length;
  mesh(
    new T.SphereGeometry(0.69, 40, 22, 0, Math.PI * 2, 0, Math.PI / 2),
    berry,
    4.34,
    2.42,
    -3.02,
  ).scale.y = 0.84;
  cyl(4.34, 2.42, -2.57, 0.67, 0.094, berry).scale.z = 1.09;
  cyl(4.34, 3, -3.02, 0.066, 0.064, pink);
  box(4.34, 2.69, -2.39, 0.64, 0.245, 0.044, cream, 0.02);
  mark(4.34, 2.69, -2.36, 0.58);
  const parts = (a: number, b?: number) =>
    scene.children.slice(a, b) as T.Mesh[];
  return [
    {
      name: "Apricot studio tee",
      price: 32,
      description:
        "A relaxed apricot tee with the Noodlin wordmark in mulberry.",
      parts: parts(start, second),
      h: 2,
      r: 1.12,
    },
    {
      name: "Market tote",
      price: 24,
      description:
        "A cream carryall with long handles and a mulberry Noodlin print.",
      parts: parts(second, third),
      h: 2.26,
      r: 0.87,
    },
    {
      name: "Mulberry cap",
      price: 28,
      description:
        "A low-profile cap with a curved brim, cream logo patch and apricot top button.",
      parts: parts(third),
      h: 0.68,
      r: 0.78,
    },
  ].map((item) => ({ ...item, merch: true }));
}
