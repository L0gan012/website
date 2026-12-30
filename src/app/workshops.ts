import * as T from "three";

export const rooms = {
  kitchen: "Kitchen",
  lounge: "Living room",
  pottery: "Pottery shed",
  wood: "Woodworking garage",
  lab: "Electronics & 3D printing office",
};
export type Room = keyof typeof rooms;
type Paint = string | T.Material;
type Tools = {
  box: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: Paint,
    r?: number,
  ) => T.Mesh;
  cyl: (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: Paint,
    b?: number,
    n?: number,
  ) => T.Mesh;
  mesh: (
    g: T.BufferGeometry,
    c: Paint,
    x: number,
    y: number,
    z: number,
  ) => T.Mesh;
  shadow: (x: number, y: number, z: number, w: number, d?: number) => void;
  plant: (x: number, y: number, z: number, s: number) => void;
};

function taperedLeg(
  cyl: Tools["cyl"],
  x: number,
  z: number,
  h: number,
  a: number,
  b: number,
) {
  const leg = cyl(x, h / 2, z, 0.096, h * 1.04, "#61331e", 0.044);
  leg.rotation.set(-b * 0.17, 0, a * 0.17);
  cyl(x + a * h * 0.085, 0.065, z + b * h * 0.085, 0.052, 0.13, "#c18639");
}
export function kitchen({ box, cyl, plant, shadow }: Tools) {
  const sage = "#57786c",
    stone = "#ffebc6",
    oak = "#99532c",
    brass = "#e3b55d",
    iron = "#353c3a";
  for (let i = 0; i < 7; i++) {
    const x = -5 + i * 1.5;
    box(x, 0.72, -2.95, 1.49, 1.44, 1.56, sage);
    box(x, 0.77, -2.14, 1.32, 1.15, 0.09, i === 4 ? iron : "#759181");
    box(x, 1.19, -2.06, 0.62, 0.07, 0.1, brass);
    if (i >= 2) {
      box(x, 3.87, -3.59, 1.47, 1.57, 0.69, sage);
      box(x, 3.88, -3.2, 1.434, 1.52, 0.08, i % 2 ? "#934c29" : "#a3572c");
      box(x - 0.44, 3.45, -3.13, 0.06, 0.36, 0.07, brass);
    }
  }
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 3; j++)
      box(
        -2.41 + i * 0.41,
        1.83 + j * 0.414,
        -3.963,
        0.395,
        0.398,
        0.056,
        ["#e5b95b", "#e4d8b8", "#62a190", "#d07843"][(i + j * 3) % 4],
        0.013,
      );
  box(-0.5, 1.5, -2.91, 10.72, 0.16, 1.78, stone);
  box(1, 1.61, -2.9, 1.49, 0.07, 1.38, iron);
  for (const x of [0.65, 1.35])
    for (const z of [-3.21, -2.6]) cyl(x, 1.67, z, 0.24, 0.04, "#687373");
  box(-3.97, 1.6, -2.89, 1.81, 0.06, 1.05, "#758081");
  cyl(-3.97, 1.91, -3.45, 0.065, 0.69, iron);
  box(-3.97, 2.25, -3.19, 0.13, 0.12, 0.56, iron);
  plant(-2.26, 1.58, -2.99, 0.75);
  for (let i = 0; i < 3; i++) {
    cyl(2.54 + i * 0.55, 1.91, -2.93, 0.23, 0.65, stone);
    cyl(2.54 + i * 0.55, 2.26, -2.93, 0.24, 0.08, oak);
  }
  shadow(0.45, 0, 1.24, 6);
  for (const side of [-1, 1]) {
    for (const z of [0.41, 2.07])
      taperedLeg(cyl, 0.45 + side * 2, z, 1.43, side, z < 1 ? -1 : 1);
    for (const x of [-0.7, 1.6]) {
      const z = 1.24 + side * 1.72;
      const fabric = side === 1 ? "#d47a30" : sage;
      for (const dx of [-1, 1])
        for (const dz of [-1, 1])
          taperedLeg(cyl, x + dx * 0.29, z + dz * 0.28, 0.92, dx, dz);
      cyl(x, 0.96, z, 0.54, 0.15, fabric);
      for (const dx of [-1, 1])
        cyl(x + dx * 0.36, 1.28, z + side * 0.36, 0.036, 0.69, oak).rotation.x =
          side * 0.19;
      box(x, 1.64, z + side * 0.46, 1.09, 0.48, 0.19, oak, 0.094).rotation.x =
        side * 0.19;
    }
  }
  box(0.45, 1.48, 1.24, 4.85, 0.19, 2.28, oak, 0.08);
  plant(0.42, 1.58, 1.24, 0.58);
  for (const x of [-0.85, 1.75])
    for (const z of [0.66, 1.81]) cyl(x, 1.61, z, 0.42, 0.065, stone);
}
export function livingRoom({ box, cyl, plant, shadow }: Tools) {
  const pine = "#275450",
    sage = "#47807a",
    oak = "#955027",
    linen = "#ffe1ad";
  // Sofa and a low reading table leave the central garden route clear.
  for (const side of [-1, 1]) {
    const x = side * 3.38;
    if (side > 0) {
      const walnut = "#74432e";
      box(x, 2.14, -3.81, 3.78, 4.28, 0.19, walnut);
      for (const dx of [-1.84, 1.84])
        box(x + dx, 2.13, -3.49, 0.14, 4.26, 0.76, oak);
      for (let row = 0; row < 5; row++) {
        const y = 0.18 + row * 1.01;
        box(x, y, -3.47, 3.86, 0.12, 0.79, oak);
        if (row === 4) break;
        for (let k = 0; k < 12; k++) {
          const h = 0.53 + ((k * 7 + row * 3) % 5) * 0.076;
          box(
            x - 1.59 + k * 0.286,
            y + 0.06 + h / 2,
            -3.44,
            0.26,
            h,
            0.49,
            [pine, linen, "#ad4832", "#dc973f", sage][
              (row * 3 + k + Math.floor(k / 3)) % 5
            ],
          );
        }
      }
      cyl(x, 0.055, 0.57, 1.93, 0.09, "#d59948");
      cyl(x, 0.109, 0.57, 1.76, 0.02, "#efc584");
      const fabric = "#b54f31";
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          taperedLeg(cyl, x + a * 0.72, 0.32 + b * 0.67, 0.61, a, b);
      box(x, 0.63, 0.31, 2.02, 0.16, 1.87, walnut, 0.06);
      box(x, 0.82, 0.31, 1.96, 0.33, 1.83, fabric, 0.14);
      box(x, 1.1, 0.38, 1.57, 0.32, 1.54, "#dc794d", 0.16);
      box(x, 1.57, -0.45, 1.96, 1.86, 0.43, fabric, 0.19).rotation.x = -0.21;
      for (const d of [-1, 1]) {
        box(x + d * 0.95, 1.39, 0.26, 0.21, 0.128, 1.66, walnut, 0.051);
        box(x + d * 0.95, 1, 0.87, 0.125, 0.78, 0.13, walnut).rotation.x = 0.28;
      }
      box(x, 1.62, -0.02, 1.12, 0.84, 0.37, linen, 0.15).rotation.z = -0.18;
      cyl(4.97, 0.11, -1.37, 0.41, 0.2, walnut);
      cyl(4.97, 1.55, -1.37, 0.04, 3, walnut);
      cyl(4.97, 3.01, -1.37, 0.44, 0.78, linen, 0.74);
      plant(5, 0, 3.6, 1.18);
      continue;
    }
    box(x, 0.042, 0.42, 3.94, 0.08, 5.72, "#b55034");
    for (const dx of [-1.8, 1.8])
      box(x + dx, 0.089, 0.42, 0.06, 0.015, 5.43, linen);
    for (const z of [-2.14, 2.98]) box(x, 0.089, z, 3.65, 0.015, 0.07, linen);
    shadow(x, 0, -1.45, 4);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        taperedLeg(cyl, x + a * 1.45, -1.53 + b * 0.61, 0.54, a, b);
    box(x, 0.56, -1.53, 3.64, 0.17, 1.73, oak, 0.048);
    box(x, 0.74, -1.53, 3.54, 0.24, 1.7, pine, 0.08);
    box(x, 1.32, -2.22, 3.61, 1.77, 0.44, pine, 0.17);
    for (const d of [-1, 1]) {
      box(x + d * 0.76, 1, -1.37, 1.48, 0.36, 1.26, sage, 0.15);
      box(x + d * 1.62, 1, -1.51, 0.39, 1, 1.71, pine, 0.16);
      box(
        x + d * 0.97,
        1.54,
        -1.77,
        0.84,
        0.82,
        0.32,
        d === 1 ? linen : "#dfa044",
        0.14,
      ).rotation.z = d * 0.18;
    }
    for (let j = 0; j < 3; j++) {
      const theta = (j * Math.PI * 2) / 3;
      taperedLeg(
        cyl,
        x + 0.71 * Math.sin(theta),
        1.06 + 0.49 * Math.cos(theta),
        0.9,
        Math.sin(theta),
        Math.cos(theta),
      );
    }
    cyl(x, 0.91, 1.06, 1.11, 0.14, oak).scale.set(1.27, 1, 0.84);
    plant(x + 0.43, 0.98, 1.1, 0.54);
    for (let j = 0; j < 3; j++)
      box(
        x - 0.37,
        1.04 + 0.12 * j,
        0.96,
        0.8,
        0.11,
        0.55,
        [linen, pine, "#ce6944"][j],
      ).rotation.y = 0.16 * j;
    plant(side * 5.34, 0, 3.5, 1.48);
    // Brass sunburst above the settee.
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      box(
        x + 0.91 * Math.sin(a),
        3.61 + 0.91 * Math.cos(a),
        -3.84,
        i % 2 ? 0.043 : 0.087,
        i % 2 ? 0.86 : 1.29,
        0.07,
        i % 2 ? "#b07831" : oak,
      ).rotation.z = -a;
      if (i % 2 === 0)
        cyl(
          x + 0.49 * Math.sin(a),
          3.61 + 0.49 * Math.cos(a),
          -3.58,
          0.038,
          0.038,
          "#744023",
        ).rotation.x = Math.PI / 2;
    }
    cyl(x, 3.61, -3.74, 0.69, 0.16, "#bd8134").rotation.x = Math.PI / 2;
    cyl(x, 3.61, -3.64, 0.604, 0.078, linen).rotation.x = Math.PI / 2;
    for (const a of [-1.05, 1.04])
      box(
        x + 0.21 * Math.sin(a),
        3.61 + 0.21 * Math.cos(a),
        -3.54,
        0.044,
        0.48,
        0.05,
        pine,
      ).rotation.z = -a;
    cyl(x, 3.61, -3.49, 0.073, 0.08, "#b74d25").rotation.x = Math.PI / 2;
  }
}

export function workshop(room: "wood" | "lab", scene: T.Scene, tools: Tools) {
  const { box, cyl, mesh, shadow, plant } = tools;
  const group = new T.Group();
  const start = scene.children.length;
  const lab = room === "lab";
  const ink = "#24313a",
    steel = "#adbdbe",
    brass = "#d69842",
    oak = "#d49a60",
    walnut = "#794127",
    green = "#246458",
    red = "#b64024",
    blue = "#22778c";
  const light = (color: string) => new T.MeshBasicMaterial({ color });
  const cyan = light("#59eaff"),
    amber = light("#ffb440"),
    white = light("#fff6d0");
  function rod(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: Paint,
  ) {
    const m = cyl(x, y, z, r, h, c);
    m.rotation.z = Math.PI / 2;
    return m;
  }
  function disc(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: Paint,
  ) {
    const m = cyl(x, y, z, r, h, c);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function wire(points: number[][], color: string, r = 0.02) {
    return mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          points.map(([x, y, z]) => new T.Vector3(x, y, z)),
        ),
        32,
        r,
        8,
        false,
      ),
      color,
      0,
      0,
      0,
    );
  }
  function bench(x: number, z: number, w: number, d: number, h: number) {
    shadow(x, 0, z, w * 1.55, d * 1.85);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        taperedLeg(
          cyl,
          x + a * (w / 2 - 0.24),
          z + b * (d / 2 - 0.21),
          h - 0.14,
          a,
          b,
        );
    box(x, 0.32, z, w - 0.22, 0.11, d - 0.15, lab ? blue : walnut);
    box(x, h - 0.12, z, w, 0.24, d, lab ? "#b57442" : oak, 0.045);
    if (!lab)
      for (let i = 1; i < 6; i++)
        box(
          x,
          h + 0.001,
          z - d / 2 + (i * d) / 6,
          w - 0.025,
          0.003,
          0.009,
          walnut,
          0,
        );
  }
  function drawers(
    x: number,
    y: number,
    z: number,
    cols: number,
    rows: number,
    w: number,
    h: number,
  ) {
    box(
      x,
      y + (rows * h) / 2,
      z,
      w * cols + 0.08,
      h * rows + 0.08,
      0.64,
      lab ? ink : walnut,
    );
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const a = x + (i - (cols - 1) / 2) * w,
          b = y + (j + 0.5) * h;
        box(
          a,
          b,
          z + 0.34,
          w - 0.034,
          h - 0.03,
          0.09,
          lab ? ["#577587", "#477187", "#7398a7"][(i + j) % 3] : oak,
        );
        box(a, b, z + 0.41, w * 0.39, 0.066, 0.055, lab ? cream : ink);
      }
  }
  const cream = "#f3deb6";
  bench(0.3, -3.02, 5.2, 1.42, 1.29);
  drawers(0.3, 0.41, -2.85, 5, 2, 0.89, 0.28);
  // Keep animated components in local coordinates on their own work island.
  const island = new T.Group();
  const collect = (index: number) => island.add(...scene.children.slice(index));
  let section = scene.children.length;
  bench(0, 0.52, 4.68, 2.14, 1.32);
  collect(section);
  if (!lab) bench(-4.31, -0.37, 2.2, 2.06, 1.23);
  if (!lab) plant(-4.43, 0, 2.34, 1.5);
  plant(5.12, 0, -1.45, 0.86);
  section = scene.children.length;
  if (!lab)
    for (const a of [-1, 1]) {
      shadow(a * 1.71, 0, 2.37, 1.4);
      for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI * 2) / 3;
        cyl(
          a * 1.71 + 0.26 * Math.sin(angle),
          0.41,
          2.37 + 0.26 * Math.cos(angle),
          0.055,
          0.82,
          ink,
        );
      }
      cyl(a * 1.71, 0.84, 2.37, 0.43, 0.14, lab ? blue : walnut);
    }
  if (!lab) collect(section);
  const machineStart = scene.children.length;
  let tick: (t: number) => void;
  if (!lab) {
    // Cast-iron wood lathe, centers, tool rest and maple spindle
    for (const x of [-1.42, 1.42]) box(x, 1.45, 0.5, 0.57, 0.26, 0.8, green);
    for (const z of [0.25, 0.75]) box(0, 1.64, z, 3.9, 0.16, 0.19, steel);
    box(-1.52, 2.04, 0.5, 0.77, 1.06, 0.94, green, 0.13);
    box(1.49, 1.93, 0.5, 0.49, 0.68, 0.64, green, 0.07);
    rod(1.5, 2.2, 0.5, 0.19, 0.55, green);
    rod(1.86, 2.2, 0.5, 0.063, 0.43, steel);
    rod(2.04, 2.2, 0.5, 0.245, 0.07, ink);
    rod(-1.11, 2.2, 0.5, 0.264, 0.21, ink);
    rod(1.15, 2.2, 0.5, 0.11, 0.31, steel);
    box(-1.53, 2.06, 0.99, 0.52, 0.38, 0.06, ink);
    disc(-1.64, 2.08, 1.05, 0.086, 0.09, red);
    disc(-1.41, 2.08, 1.05, 0.075, 0.09, amber);
    const turned = new T.SplineCurve(
      [
        [0.24, -1.02],
        [0.25, -0.88],
        [0.17, -0.78],
        [0.18, -0.57],
        [0.365, -0.34],
        [0.39, 0],
        [0.365, 0.34],
        [0.18, 0.57],
        [0.17, 0.78],
        [0.25, 0.88],
        [0.24, 1.02],
      ].map(([r, y]) => new T.Vector2(r, y)),
    ).getPoints(112);
    const blank = new T.LatheGeometry(turned, 64);
    blank.rotateZ(-Math.PI / 2);
    const colors = [];
    const uv = blank.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i) * Math.PI * 2,
        v = uv.getY(i);
      const grain =
        0.83 +
        0.115 * Math.sin(6 * u + 2 * Math.sin(v * 12)) +
        0.05 * Math.sin(24 * u + 3 * Math.sin(v * 18));
      const c = new T.Color(
        Math.abs(v - 0.5) > 0.32 && Math.abs(v - 0.5) < 0.35
          ? walnut
          : "#f2b56a",
      ).multiplyScalar(grain);
      colors.push(c.r, c.g, c.b);
    }
    blank.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const spindle = mesh(
      blank,
      new T.MeshStandardMaterial({ vertexColors: true }),
      0,
      2.2,
      0.5,
    );
    cyl(0.12, 1.68, 1.05, 0.061, 0.66, green);
    box(0.12, 1.99, 1.05, 1.61, 0.08, 0.11, ink);
    tick = (t) => {
      spindle.rotation.x = t * 3.8;
    };
  } else {
    // Printer gantry and a layer-by-layer spiral print
    box(0, 1.48, 0.48, 2.52, 0.32, 1.8, ink, 0.08);
    box(0, 1.67, 0.48, 1.97, 0.065, 1.48, steel);
    box(0, 1.72, 0.48, 1.85, 0.045, 1.43, "#243940");
    for (const x of [-1.14, 1.14]) {
      box(x, 2.65, -0.03, 0.16, 2.27, 0.17, ink);
      cyl(x, 2.64, 0.092, 0.033, 2.11, steel);
    }
    box(0, 3.78, -0.03, 2.45, 0.16, 0.19, ink);
    box(0, 3.68, 0.04, 2.1, 0.034, 0.04, white);
    box(0.64, 1.48, 1.4, 0.74, 0.24, 0.07, blue);
    box(0.57, 1.48, 1.445, 0.44, 0.14, 0.02, cyan);
    disc(0.91, 1.48, 1.46, 0.07, 0.055, steel);
    const rail = box(0, 3, -0.01, 2.4, 0.13, 0.13, steel);
    const carriage = box(0, 3, 0, 0.15, 0.13, 1, ink);
    const head = new T.Group();
    const headStart = scene.children.length;
    box(0, 0.27, 0, 0.45, 0.38, 0.42, "#ec6928", 0.05);
    disc(0, 0.27, 0.22, 0.15, 0.045, ink);
    disc(0, 0.27, 0.25, 0.064, 0.03, steel);
    cyl(0, 0.05, 0, 0.093, 0.1, brass, 0.022);
    head.add(...scene.children.slice(headStart));
    scene.add(head);
    const layers = 84,
      segments = 80;
    const path = (u: number, v: number) => {
      const a = u * Math.PI * 2,
        r =
          0.45 + 0.05 * Math.cos(9 * a + v * 5) - 0.12 * Math.sin(v * Math.PI);
      return new T.Vector3(
        r * Math.sin(a),
        1.75 + v * 1.27,
        0.48 + r * Math.cos(a),
      );
    };
    const vertices: number[] = [],
      indices: number[] = [];
    for (let j = 0; j <= layers; j++)
      for (let i = 0; i <= segments; i++) {
        vertices.push(...path(i / segments, j / layers).toArray());
        const n = j * (segments + 1) + i;
        if (i < segments && j < layers)
          indices.push(
            n,
            n + 1,
            n + segments + 1,
            n + 1,
            n + segments + 2,
            n + segments + 1,
          );
      }
    const print = new T.BufferGeometry();
    print.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    print.setIndex(indices);
    print.computeVertexNormals();
    mesh(
      print,
      new T.MeshStandardMaterial({ color: "#22b5ad", side: T.DoubleSide }),
      0,
      0,
      0,
    ).castShadow = false;
    tick = (t) => {
      const progress = (t * 0.65 + 42) % layers;
      const level = Math.floor(progress);
      print.setDrawRange(
        0,
        (level * segments + Math.floor((progress - level) * segments)) * 6,
      );
      head.position.copy(path(progress, progress / layers));
      rail.position.y = head.position.y + 0.24;
      carriage.position.set(
        head.position.x,
        rail.position.y,
        head.position.z / 2,
      );
      carriage.scale.z = Math.max(0.12, head.position.z);
    };
  }
  const machine = new Set<T.Object3D>();
  for (const part of scene.children.slice(machineStart))
    part.traverse((child) => machine.add(child));
  collect(machineStart);
  if (!lab) {
    // Pegboard with chisels, mallets, saws, squares and a circular blade
    box(0.33, 3.2, -3.81, 5.07, 2.83, 0.17, walnut);
    box(0.33, 3.2, -3.69, 4.91, 2.68, 0.09, "#c28b58");
    for (let i = 0; i < 6; i++) {
      const x = -1.82 + i * 0.3;
      cyl(x, 3.88, -3.52, 0.08, 0.52, i % 2 ? walnut : cream);
      box(x, 3.33, -3.52, 0.085 + i * 0.009, 0.62, 0.045, steel);
      cyl(x, 3.62, -3.52, 0.082, 0.1, brass);
    }
    box(-1.06, 3.61, -3.41, 1.95, 0.09, 0.1, green);
    for (const x of [0.42, 1.25]) {
      cyl(x, 3.54, -3.5, 0.06, 1.07, walnut);
      box(x, 4, -3.5, 0.68, 0.29, 0.24, x < 1 ? oak : ink);
    }
    disc(2.16, 3.56, -3.54, 0.54, 0.08, steel);
    disc(2.16, 3.56, -3.47, 0.115, 0.09, ink);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      box(
        2.16 + 0.54 * Math.sin(a),
        3.56 + 0.54 * Math.cos(a),
        -3.54,
        0.097,
        0.12,
        0.065,
        steel,
        0,
      ).rotation.z = -a + 0.6;
    }
    for (let j = 0; j < 2; j++) {
      const y = 2.24 + j * 0.36;
      box(-0.16, y, -3.54, 3.05, 0.195, 0.07, steel);
      box(-1.83, y, -3.54, 0.52, 0.28, 0.12, walnut);
    }
    box(2.05, 2.25, -3.52, 1.02, 0.13, 0.11, ink);
    box(2.5, 2.55, -3.52, 0.12, 0.73, 0.1, brass);
    for (let i = 0; i < 9; i++) {
      const x = 3.25 + i * 0.31,
        h = 3.05 + (i % 4) * 0.42;
      box(
        x,
        h / 2,
        -3.25 + 0.13 * (i % 3),
        0.26,
        h,
        0.23,
        [oak, walnut, cream][i % 3],
      ).rotation.z = -0.07;
    }
    for (const y of [0.31, 1.84]) box(4.42, y, -2.91, 3, 0.14, 0.16, green);
    section = scene.children.length;
    for (let i = 0; i < 6; i++)
      box(
        0.2,
        0.49 + i * 0.099,
        0.56,
        3.32 - i * 0.11,
        0.095,
        0.81,
        i % 2 ? oak : walnut,
      );
    collect(section);
    for (let i = 0; i < 4; i++)
      box(4, 0.13 + i * 0.26, 0.77, 1.82, 0.248, 1.42, i % 2 ? oak : walnut);
    for (const x of [-4.26, 4]) {
      const z = x < 0 ? -0.33 : 0.79,
        h = x < 0 ? 1.23 : 1.04;
      box(x, h + 0.14, z, 1.33, 0.28, 0.59, green);
      cyl(x, h + 0.96, z - 0.18, 0.08, 1.62, ink);
      box(x, h + 1.7, z, 0.94, 0.42, 0.64, green, 0.09);
      cyl(x, h + 1.34, z + 0.15, 0.115, 0.37, steel);
      cyl(x, h + 1.06, z + 0.15, 0.032, 0.36, ink);
      box(x, h + 0.69, z, 0.91, 0.1, 0.68, steel);
    }
    for (let i = 0; i < 7; i++) {
      const x = -1.71 + i * 0.54;
      cyl(x, 1.54, -2.87, 0.19, 0.5, [red, cream, green][i % 3]);
      cyl(x, 1.81, -2.87, 0.2, 0.05, steel);
    }
    section = scene.children.length;
    for (let i = 0; i < 3; i++) {
      rod(1.33, 1.37, 1.15 + i * 0.14, 0.054, 0.58, walnut);
      rod(0.78, 1.37, 1.15 + i * 0.14, 0.024, 0.55, steel);
    }
    collect(section);
    island.rotation.y = -0.32;
    island.position.z = 0.32;
  } else {
    drawers(1.7, 2.26, -3.5, 6, 6, 0.39, 0.34);
    // Writing desk, monitor, keyboard and swivel chair beside the printer.
    const deskStart = scene.children.length;
    bench(-2.86, -0.77, 3.78, 1.56, 1.29);
    box(-2.86, 1.53, -1.15, 0.16, 0.53, 0.14, ink);
    box(-2.86, 2.14, -1.15, 2.42, 1.34, 0.13, ink, 0.055);
    box(-2.86, 2.14, -1.07, 2.26, 1.18, 0.04, light("#21456a"));
    for (let j = 0; j < 8; j++)
      box(
        -3.42 + (j % 3) * 0.1,
        2.58 - j * 0.12,
        -1.04,
        0.79 - (j % 4) * 0.12,
        0.04,
        0.015,
        j % 2 ? cyan : amber,
      );
    box(-2.9, 1.33, -0.41, 1.4, 0.07, 0.42, ink);
    for (let i = 0; i < 12; i++)
      box(-3.52 + i * 0.11, 1.37, -0.41, 0.085, 0.02, 0.29, steel);
    plant(-4.32, 1.29, -0.82, 0.56);
    cyl(-2.73, 0.44, 0.86, 0.09, 0.85, ink);
    for (let i = 0; i < 3; i++)
      box(-2.73, 0.12, 0.86, 1.34, 0.1, 0.12, ink).rotation.y =
        (i * Math.PI) / 3;
    box(-2.73, 0.84, 0.86, 1.21, 0.23, 1.04, blue, 0.1);
    box(-2.73, 1.52, 1.34, 1.22, 1.44, 0.21, blue, 0.1).rotation.x = 0.13;
    box(-2.73, 0.024, 0.68, 4.4, 0.045, 4.24, "#487586");
    for (const x of [-4.74, -0.72])
      box(x, 0.05, 0.68, 0.055, 0.01, 4.12, cream);
    const desk = new T.Group();
    desk.add(...scene.children.slice(deskStart));
    desk.scale.x = 0.82;
    desk.position.x = 0.56;
    scene.add(desk);
    plant(-5.1, 0, 3.06, 1.38);
    const screen = light("#102033");
    box(-0.95, 3.32, -3.6, 2.72, 1.93, 0.21, ink, 0.07);
    box(-0.95, 3.32, -3.47, 2.51, 1.72, 0.06, screen);
    for (let j = 0; j < 13; j++) {
      const y = 4.02 - j * 0.117,
        x = -2 + (j % 3) * 0.12;
      for (let i = 0; i < 3; i++)
        box(
          x + 0.25 + i * 0.54,
          y,
          -3.43,
          0.22 + ((i + j) % 3) * 0.12,
          0.046,
          0.02,
          [cyan, amber, white][(j + i) % 3],
          0,
        );
    }
    for (let i = 0; i < 3; i++) {
      box(4.24, 1.4 + i * 1.34, -3.55, 2.65, 0.12, 0.8, ink);
      for (let j = 0; j < 3; j++) {
        const x = 3.43 + j * 0.81,
          y = 1.88 + i * 1.34;
        disc(
          x,
          y,
          -3.45,
          0.385,
          0.45,
          [red, "#22a59f", brass, cream][(i + j) % 4],
        );
        disc(x, y, -3.2, 0.16, 0.07, ink);
        disc(x, y, -3.15, 0.076, 0.06, steel);
      }
    }

    for (const x of [-1.6, 1.54]) {
      box(x, 1.69, -2.98, 1.53, 0.79, 0.79, steel);
      box(x - 0.18, 1.7, -2.56, 0.92, 0.54, 0.05, screen);
      wire(
        Array.from({ length: 55 }, (_, i) => [
          x - 0.59 + i * 0.015,
          1.7 + 0.15 * Math.sin(i * 0.36),
          -2.515,
        ]),
        "#43ffac",
        0.018,
      );
      for (let j = 0; j < 2; j++)
        disc(x + 0.48, 1.56 + j * 0.29, -2.54, 0.105, 0.11, ink);
    }
    section = scene.children.length;
    for (const x of [-1.78, 1.78]) {
      box(x, 1.35, 0.65, 0.79, 0.05, 1.34, green);
      for (let i = 0; i < 5; i++) {
        box(x, 1.41, 0.14 + i * 0.23, 0.32, 0.085, 0.14, ink);
        for (const side of [-1, 1])
          box(
            x + side * 0.26,
            1.41,
            0.14 + i * 0.23,
            0.09,
            0.08,
            0.085,
            i % 2 ? amber : cyan,
          );
      }
    }
    for (let i = 0; i < 4; i++)
      wire(
        [
          [-1.8 + i * 0.1, 1.43, 1.12],
          [-1.52, 1.6 + i * 0.07, 0.74],
          [-1.72, 1.43, 0.23],
        ],
        ["#f48022", "#3cbfff", red, cream][i],
        0.014,
      );
    for (let i = 0; i < 3; i++)
      box(0, 0.51 + i * 0.23, 0.5, 3.42, 0.21, 1.36, i % 2 ? blue : ink);
    island.position.set(2.36, 0, 0.19);
    island.rotation.y = -0.18;
    const led = new T.PointLight(0x71eeff, 8, 5);
    led.position.set(0, 3.32, 1.1);
    scene.add(led);
    collect(section);
  }
  group.add(...scene.children.slice(start));
  group.add(island);
  scene.add(group);
  tick(0);
  return { group, machine, tick };
}
