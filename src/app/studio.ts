import type { ShirtColor } from "./longSleeve";
import { staircase, landing, upperFloor as level } from "./staircase";
import { bedroom } from "./bedroom";
import { exterior } from "./exterior";
import { signFont, signs, door, depthOf, layout, order } from "./doors";
import { kitchen, livingRoom, workshop, type Room } from "./workshops";
import { upcoming } from "./upcoming";
import { windowSky, updateDaylight } from "./daylight";
import { finish } from "./finish";
import {
  mugHandle,
  defaultScale,
  proportions,
  outline,
  wall,
  lip,
  fluteDepth,
} from "./measure";
import { pull } from "./sculpt";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const initial = {
  pattern: 0,
  secondary: "",
  dip: 32,
  rim: 7,
  scale: defaultScale,
  form: "Vase" as "Vase" | "Bowl" | "Mug" | "Plate",
  profile: [] as number[],
  Height: 55,
  Belly: 63,
  Neck: 30,
  Foot: 40,
  glaze: "#cd6844",
  Shoulder: 50,
  Rim: 50,
  Ridges: 0,
  Flutes: 0,
  Gloss: 60,
};
export type Design = typeof initial;

export function studio(
  canvas: HTMLCanvasElement,
  roomTip: HTMLDivElement,
  upstairs: HTMLButtonElement,
  label: HTMLElement,
  shelf: HTMLElement,
  kilnTip: HTMLElement,
  enter: () => void,
  select: (id: number) => void,
  sculpt: (design: Design) => void,
  remember: (design: Design) => void,
  adjustBrush: (steps: number) => void,
  openKiln: () => void,
  toggleMachine: () => void,
  go: (room: Room) => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 1, 0.05, 400);
  scene.background = new T.Color("#f4b191");
  const wood = "#83472a",
    edge = "#6d3926",
    oak = "#b77340",
    cream = "#ffdfad",
    teal = "#398580",
    dark = "#303634",
    clay = "#ce613b";
  const colors = [
    cream,
    clay,
    "#e59749",
    "#447f79",
    "#803d30",
    "#f5bc8f",
    "#425968",
  ];
  let seed = 42;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function mesh(
    g: T.BufferGeometry,
    c: string | T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const m = new T.Mesh(
      g,
      typeof c === "string"
        ? new T.MeshStandardMaterial({ color: c, roughness: 0.73 })
        : c,
    );
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string | T.Material,
    r = 0.025,
  ) {
    return mesh(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  }
  function cyl(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: string | T.Material,
    b = r,
    n = 48,
  ) {
    return mesh(new T.CylinderGeometry(r, b, h, n), c, x, y, z);
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    c: string,
  ) {
    const m = mesh(new T.TorusGeometry(r, t, 10, 64), c, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  const pad = document.createElement("canvas");
  pad.width = pad.height = 128;
  const ctx = pad.getContext("2d")!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#351207bf");
  grad.addColorStop(0.5, "#39100166");
  grad.addColorStop(1, "#39100100");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const shade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(pad),
    transparent: true,
    depthWrite: false,
  });
  function shadow(x: number, y: number, z: number, w: number, d = w) {
    const m = mesh(new T.PlaneGeometry(w, d), shade, x, y + 0.007, z);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
  }
  let baseline: number[] = [];
  function profile(
    h: number,
    b: number,
    n: number,
    f: number,
    design?: Design,
    capture = false,
  ) {
    const { pts, textured } = outline(
      h,
      b,
      n,
      f,
      design,
      capture
        ? (values) => {
            baseline = values;
          }
        : undefined,
    );
    const inner = pts
      .slice(textured ? 18 : 6)
      .reverse()
      .map((p) => new T.Vector2(p.x - wall, p.y));
    const geometry = new T.LatheGeometry(
      [
        new T.Vector2(0, 0),
        ...pts,
        new T.Vector2(pts[pts.length - 1].x - wall / 2, h + lip),
        ...inner,
        new T.Vector2(0, inner.at(-1)!.y),
      ],
      design?.Flutes ? 160 : 64,
    );
    if (design?.Flutes) {
      const pos = geometry.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          z = pos.getZ(i),
          y = pos.getY(i);
        const factor =
          1 +
          fluteDepth(design.Flutes, y / h) * Math.cos(16 * Math.atan2(x, z));
        pos.setXYZ(i, x * factor, y, z * factor);
      }
      geometry.computeVertexNormals();
      // The lathe duplicates its first column at the UV seam.
      const normals = geometry.getAttribute("normal");
      const column = pts.length + inner.length + 3;
      const blended = new T.Vector3(),
        end = new T.Vector3();
      for (let i = 0; i < column; i++) {
        const last = normals.count - column + i;
        blended
          .fromBufferAttribute(normals, i)
          .add(end.fromBufferAttribute(normals, last))
          .normalize();
        normals.setXYZ(i, blended.x, blended.y, blended.z);
        normals.setXYZ(last, blended.x, blended.y, blended.z);
      }
    }
    return geometry;
  }
  function pot(
    x: number,
    y: number,
    z: number,
    h: number,
    r: number,
    c: string,
    type = 0,
  ) {
    shadow(x, y, z, r * 3);
    const n = [0.45, 0.79, 1, 0.31][type];
    const m = mesh(profile(h, r, n * r, r * 0.61), c, x, y, z);
    if (type === 1 || type === 3) {
      ring(x, y + h * 0.51, z, r, 0.015, cream);
      ring(x, y + h * 0.58, z, r * 0.985, 0.012, cream);
    }
    return m;
  }
  function plant(x: number, y: number, z: number, s: number) {
    cyl(x, y + s * 0.29, z, s * 0.39, s * 0.58, clay, s * 0.28);
    ring(x, y + s * 0.56, z, s * 0.39, s * 0.04, wood);
    cyl(x, y + s * 0.56, z, s * 0.365, 0.02, edge);
    shadow(x, y, z, s * 1.4);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        l = s * (0.34 + rand() * 0.43),
        tilt = 0.2 + i * 0.053;
      const dir = new T.Vector3(
        Math.cos(a) * Math.sin(tilt),
        Math.cos(tilt),
        Math.sin(a) * Math.sin(tilt),
      );
      const leaf = mesh(
        new T.SphereGeometry(1, 10, 8),
        ["#56763f", "#365937", "#879737", "#304e35"][i % 4],
        x,
        y + s * 0.52,
        z,
      );
      leaf.scale.set(s * 0.125, l, s * 0.045);
      leaf.position.addScaledVector(dir, l * 0.87);
      leaf.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    }
  }

  const doors: ReturnType<typeof door>[] = [];
  let currentRoom: Room = "pottery";
  const glow = new T.MeshBasicMaterial({ color: "#fff4cc" });
  const sky = windowSky();
  const dome = mesh(new T.SphereGeometry(145, 64, 32), sky, 0, 0, 0);
  dome.layers.set(1);
  dome.castShadow = dome.receiveShadow = false;
  const glass = new T.MeshStandardMaterial({
    color: "#acdedd",
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    roughness: 0.1,
    side: T.DoubleSide,
  });
  function glazedWall(
    z: number,
    start: number,
    end: number,
    x: number,
    y: number,
    w: number,
    h: number,
    count: number,
    color: string,
    side = false,
  ) {
    const inward = -Math.sign(z);
    function board(
      u: number,
      v: number,
      offset: number,
      width: number,
      height: number,
      d: number,
      paint: string | T.Material,
    ) {
      if (width <= 0.001 || height <= 0.001) return;
      const depth = z + offset * inward;
      const m = side
        ? box(depth, v, u, d, height, width, paint, 0)
        : box(u, v, depth, width, height, d, paint, 0);
      if (paint === glass) {
        m.castShadow = false;
        m.receiveShadow = false;
        m.layers.set(1);
      }
    }
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2;
    board((start + l) / 2, 2.9, 0, l - start, 5.8, 0.29, color);
    board((r + end) / 2, 2.9, 0, end - r, 5.8, 0.29, color);
    board(x, b / 2, 0, w, b, 0.29, color);
    board(x, (5.8 + t) / 2, 0, w, 5.8 - t, 0.29, color);
    board(x, y, 0, w, h, 0.018, glass);
    for (let i = 0; i <= count; i++)
      board(l + (i * w) / count, y, 0.07, 0.083, h, 0.21, "#3a3029");
    for (const v of [b, y + h * 0.32, t])
      board(x, v, 0.08, w + 0.1, 0.088, 0.23, "#3a3029");
    board(x, b, 0.19, w + 0.26, 0.15, 0.55, wood);
  }
  const backStart = scene.children.length;
  glazedWall(-4.15, -6.3, 6.3, -3.91, 2.97, 3.35, 3.86, 3, "#eac999");
  for (const side of [-1, 1]) box(side * 6, 2.9, -3.8, 0.32, 5.8, 0.34, edge);
  box(0, 0.17, -3.92, 12.6, 0.34, 0.15, wood);
  box(0, 5.58, -3.83, 12.6, 0.34, 0.35, wood);
  plant(-4.99, 1.12, -3.54, 0.78);
  const back = new T.Group();
  back.add(...scene.children.slice(backStart));
  const potteryStart = scene.children.length;
  pot(-4.19, 1.12, -3.52, 0.4, 0.22, teal);
  const products: {
    merch?: boolean;
    parts: T.Mesh[];
    name: string;
    price: number;
    description: string;
    h: number;
    r: number;
  }[] = [];
  let potteryEnabled = false;
  const targets = new Map<T.Object3D, number>();
  // Display shelves
  for (const x of [-1.54, 2.08]) box(x, 2.62, -3.88, 0.13, 3.95, 0.2, wood);
  for (let j = 0; j < 3; j++) {
    const y = 1.86 + j * 1.18;
    box(0.27, y, -3.58, 4.49, 0.14, 0.83, wood);
    for (const x of [-1.54, 2.08])
      box(x, y - 0.24, -3.59, 0.1, 0.58, 0.12, edge).rotation.x = 0.78;
    for (let i = 0; i < 6; i++) {
      const x = -1.53 + i * 0.71;
      if (j === 2 && i === 5) plant(x, y + 0.07, -3.5, 0.68);
      else {
        const start = scene.children.length;
        const h = 0.33 + rand() * 0.61,
          r = 0.22 + rand() * 0.12;
        const tone = (i + j * 3) % 7,
          shape = (i + 2 * j) % 4;
        pot(x, y + 0.07, -3.51, h, r, colors[tone], shape);
        const parts = scene.children.slice(start + 1) as T.Mesh[];
        parts.forEach((part) => targets.set(part, products.length));
        const color = [
          "Ivory",
          "Terracotta",
          "Honey",
          "Lagoon",
          "Chestnut",
          "Apricot",
          "Slate",
        ][tone];
        const form = ["Vase", "Jar", "Bowl", "Bud Vase"][shape];
        const detail = [
          "Rounded shoulders taper to a slender neck that gathers a small bouquet.",
          "Two fine ivory bands trace the curve of this wide jar. Use it to hold brushes or dried stems.",
          "A flared lip and a narrow foot give this open bowl a light silhouette. Set it by the door for keys and keepsakes.",
          "A pair of ivory lines wraps the belly beneath a small opening sized for a single stem.",
        ][shape];
        products.push({
          parts,
          h,
          r,
          name: color + " " + form,
          price: Math.round(14 + h * 18) * 2,
          description: detail,
        });
      }
    }
  }
  function table(x: number, z: number, w: number, h: number, d: number) {
    box(x, h - 0.09, z, w, 0.18, d, oak, 0.045);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const leg = cyl(
          x + i * (w / 2 - 0.16),
          h / 2 - 0.08,
          z + j * (d / 2 - 0.15),
          0.113,
          h - 0.13,
          edge,
          0.055,
        );
        leg.rotation.z = i * 0.16;
        leg.rotation.x = -j * 0.13;
      }
    box(x, 0.29, z, w - 0.2, 0.1, d - 0.16, wood);
    shadow(x, 0, z, w * 1.6, d * 2);
  }
  table(0.26, -3.12, 4.54, 1.03, 1.34);
  for (let i = 0; i < 5; i++)
    pot(-1.34 + i * 0.79, 0.34, -2.95, 0.55, 0.31, colors[i], i % 3);
  for (let i = 0; i < 4; i++)
    cyl(-1.3, 1.08 + i * 0.09, -3, 0.39, 0.1, cream, 0.3);
  pot(0.7, 1.03, -3, 0.58, 0.31, clay, 1);
  pot(1.5, 1.03, -3, 0.37, 0.33, teal, 2);
  // Kiln
  const kx = 4.32,
    kz = -2.54;
  shadow(kx, 0, kz, 3.8);
  const kilnStart = scene.children.length;
  const embers = new T.MeshBasicMaterial({ color: 0x312623 });
  for (const y of [0.94, 1.55, 2.17])
    cyl(kx, y, kz, 1.092, 0.048, embers, 1.092, 16);
  cyl(kx, 2.284, kz, 1.108, 0.036, embers, 1.108, 16);
  cyl(kx, 0.26, kz, 0.91, 0.46, dark);
  cyl(kx, 1.31, kz, 1.08, 1.85, "#617a74", 1.08, 16);
  for (const y of [0.42, 1.01, 1.62, 2.23])
    cyl(kx, y, kz, 1.12, 0.085, "#343f3c", 1.12, 16);
  cyl(kx, 2.34, kz, 1.12, 0.16, "#b4aaa0", 1.12, 16);
  box(kx, 2.49, kz + 0.68, 0.55, 0.15, 0.12, dark);
  box(kx, 1.28, kz + 1.06, 0.65, 1.04, 0.26, dark, 0.06);
  box(kx, 1.51, kz + 1.2, 0.44, 0.22, 0.02, embers);
  for (const x of [kx - 0.14, kx + 0.14])
    cyl(x, 1.13, kz + 1.22, 0.092, 0.11, cream).rotation.x = Math.PI / 2;
  const kiln = new Set(scene.children.slice(kilnStart));
  const fire = new T.PointLight(0xff6016, 0, 5);
  fire.position.set(kx - 0.7, 1.88, kz + 1.32);
  scene.add(fire);
  const bounce = new T.PointLight(0xff7021, 0, 4);
  bounce.position.set(kx, 2.58, kz - 0.86);
  scene.add(bounce);
  const powered = upcoming.length > 0;
  let heat = 0;
  const cold = new T.Color(0x312623),
    hot = new T.Color(0xff8a24);
  for (let i = 0; i < 2; i++)
    box(kx, 3.37 + i * 0.8, -3.81, 2.26, 0.11, 0.38, wood);
  for (let i = 0; i < 5; i++) {
    cyl(3.48 + i * 0.42, 3.65, -3.65, 0.165, 0.44, colors[i]);
    cyl(3.48 + i * 0.42, 3.9, -3.65, 0.17, 0.07, edge);
  }
  plant(5.19, 4.23, -3.62, 0.82);
  plant(-5.14, 0, -1.69, 1.69);
  const pottery = scene.children.slice(potteryStart);
  const lamps: T.PointLight[] = [];
  // Hanging lights
  for (const x of [-2.3, 2.93]) {
    const y = x < 0 ? 4.24 : 4.64;
    const lamp = new T.PointLight(0xffc583, 0, 9);
    lamp.position.set(x, y - 0.52, -1.29);
    lamps.push(lamp);
    scene.add(lamp);
    const ceiling = 5.93;
    cyl(x, (y + ceiling) / 2, -1.29, 0.023, ceiling - y, dark);
    cyl(x, y + 0.27, -1.29, 0.111, 0.28, "#aa6533");
    cyl(x, y, -1.29, 0.14, 0.24, "#276453", 0.64);
    cyl(x, y - 0.13, -1.29, 0.63, 0.034, "#cc9447");
    mesh(new T.SphereGeometry(0.25), glow, x, y - 0.22, -1.29);
  }
  const pendants = new T.Group();
  pendants.add(
    ...scene.children
      .slice(scene.children.indexOf(lamps[0]))
      .filter((m) => !(m instanceof T.Light)),
  );
  const floorStart = scene.children.length;
  // Rug and wheel
  cyl(0, 0.021, 0.39, 2.62, 0.04, "#69344d", 2.62, 96);
  for (const r of [1.81, 1.88, 2.02, 2.41, 2.49])
    ring(0, 0.04, 0.39, r, 0.018, "#fcf3f0");
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32;
    box(
      2.22 * Math.sin(a),
      0.042,
      0.39 + 2.22 * Math.cos(a),
      0.087,
      0.01,
      0.19,
      "#f4b191",
      0,
    ).rotation.y = a + 0.4;
  }
  const wz = 0.51;
  shadow(0, 0.05, wz, 3.9, 3.3);
  const wheel: T.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + Math.PI;
    wheel.push(
      cyl(
        0.76 * Math.sin(a),
        0.46,
        wz + 0.76 * Math.cos(a),
        0.088,
        0.84,
        dark,
        0.119,
      ),
    );
  }
  wheel.push(
    cyl(0, 0.7, wz, 0.81, 0.53, "#225a59"),
    cyl(0, 0.99, wz, 1.09, 0.37, teal, 0.91),
    ring(0, 1.17, wz, 1.064, 0.055, "#71b7a6"),
    cyl(0, 1.17, wz, 1.017, 0.016, "#224946"),
    cyl(0, 1.239, wz, 0.81, 0.13, "#b0ada0"),
  );
  for (const r of [0.45, 0.56, 0.68, 0.77])
    wheel.push(ring(0, 1.304, wz, r, 0.007, "#716757"));
  // Uneven index marks make rotation visible even with a smooth pot.
  const marks = [0, 2.2, 4.3].map((angle, i) => {
    const mark = mesh(
      new T.RingGeometry(0.69, 0.76, 12, 1, angle, i === 0 ? 0.58 : 0.17),
      "#66452b",
      0,
      1.306,
      wz,
    );
    mark.rotation.x = -Math.PI / 2;
    mark.castShadow = false;
    wheel.push(mark);
    return mark;
  });
  const glaze = new T.MeshStandardMaterial({
    roughness: 0.38,
    vertexColors: true,
  });
  const vessel = mesh(profile(1, 0.5, 0.2, 0.3), glaze, 0, 1.305, wz);
  const handle = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshStandardMaterial(),
  );
  handle.castShadow = handle.receiveShadow = true;
  vessel.add(handle);
  // Draw only on the live clay, leaving the material used for saved photos untouched.
  const guide = new T.Mesh(
    vessel.geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      uniforms: {
        center: { value: 0 },
        width: { value: 0.12 },
        vesselHeight: { value: 1 },
      },
      vertexShader: `
      uniform float vesselHeight;
      varying float level;
      void main(){
        level = position.y / vesselHeight;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `
      uniform float center;
      uniform float width;
      varying float level;
      void main(){
        float delta = abs(level - center);
        float d = delta / width;
        // Match the Gaussian pressure used by pull().
        float influence = exp(-0.5 * d * d);
        float pixels = delta / max(fwidth(level), 0.00001);
        float line = 1. - smoothstep(0.55, 1.45, pixels);
        float edge = 1. - smoothstep(1.4, 2.6, pixels);
        vec3 color = mix(vec3(1., .75, .31), vec3(.11, .04, .015), edge);
        gl_FragColor = vec4(mix(color, vec3(1., .95, .77), line),
          max(.38 * influence, .66 * edge + .34 * line));
        #include <colorspace_fragment>
      }`,
    }),
  );
  guide.visible = false;
  vessel.add(guide);
  wheel.push(vessel);
  shadow(0, 1.305, wz, 1.22);
  let height = 1;
  let current = initial;
  function shape(d: Design, capture = false) {
    const { h, b, n, f } = proportions(d);
    const geometry = profile(h, b, n, f, d, capture);
    // Subtle variations in the thrown clay turn with the vessel.
    const uv = geometry.getAttribute("uv");
    const colors = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) {
      const a = uv.getX(i) * Math.PI * 2,
        v = uv.getY(i);
      const shade =
        0.96 +
        0.055 * Math.sin(3 * a + 9 * v) +
        0.025 * Math.cos(7 * a - 12 * v);
      colors.fill(shade, i * 3, i * 3 + 3);
    }
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    geometry.computeBoundingBox();
    return { h, r: geometry.boundingBox!.max.x, geometry };
  }
  function update(d: Design) {
    if (d.form === "Mug" && current.form !== "Mug") {
      vessel.rotation.y = 0;
      for (const mark of marks) mark.rotation.z = 0;
    }
    current = d;
    const form = shape(d, true);
    height = form.h;
    vessel.geometry.dispose();
    vessel.geometry = form.geometry;
    guide.geometry = form.geometry;
    guide.material.uniforms.vesselHeight.value = height;
    finish(glaze, d);
    handle.visible = d.form === "Mug";
    if (handle.visible) {
      handle.geometry.dispose();
      handle.geometry = mugHandle(d);
      finish(handle.material, d);
    }
  }
  update(initial);
  box(0.99, 0.13, 1.85, 0.43, 0.14, 0.59, dark).rotation.x = 0.21;
  for (let i = 0; i < 6; i++)
    box(
      0.99,
      0.176 + i * 0.017,
      2.04 - i * 0.08,
      0.35,
      0.025,
      0.029,
      "#777268",
    );
  // Seat, workbench and tools
  shadow(-1.57, 0.05, 0.94, 1.8);
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      box(
        -1.57 + i * 0.29,
        0.46,
        0.94 + j * 0.29,
        0.098,
        0.85,
        0.098,
        wood,
      ).rotation.z = i * 0.13;
  cyl(-1.57, 0.88, 0.94, 0.55, 0.15, oak);
  ring(-1.57, 0.42, 0.94, 0.41, 0.036, edge);
  function brushes(x: number, y: number, z: number) {
    cyl(x, y + 0.24, z, 0.23, 0.48, teal, 0.19);
    ring(x, y + 0.48, z, 0.23, 0.024, cream);
    for (let i = 0; i < 10; i++) {
      const tilt = (rand() - 0.5) * 0.76,
        h = 0.58 + rand() * 0.35;
      const brush = cyl(
        x + (tilt * h) / 2,
        y + 0.21 + h / 2,
        z + rand() * 0.23 - 0.12,
        0.023,
        h,
        oak,
      );
      brush.rotation.z = -tilt;
      cyl(
        x + tilt * h,
        y + 0.21 + h,
        brush.position.z,
        0.016,
        0.19,
        i % 2 ? edge : cream,
        0.052,
      ).rotation.z = -tilt;
    }
  }
  table(-4.03, 0.68, 2.37, 1.22, 1.88);
  brushes(-3.46, 1.22, 0.31);
  pot(-4.28, 1.22, 0.36, 0.92, 0.42, cream, 3);
  pot(-4.17, 1.22, 1.21, 0.36, 0.34, clay, 2);
  for (let i = 0; i < 3; i++)
    cyl(-3.56 + i * 0.16, 1.26, 1.1, 0.032, 0.73, edge).rotation.x =
      Math.PI / 2;
  table(3.92, 1.06, 2.15, 1.16, 1.7);
  for (let i = 0; i < 3; i++)
    pot(3.29 + i * 0.61, 0.34, 1.27, 0.61, 0.28, colors[i + 2], 1);
  brushes(3.37, 1.16, 0.72);
  plant(4.38, 1.16, 0.68, 0.88);
  pot(3.66, 1.16, 1.5, 0.39, 0.43, cream, 2);
  pot(2.68, 0.01, -0.51, 1.27, 0.54, clay, 3);
  pot(3.4, 0.01, -0.55, 0.78, 0.4, cream, 1);
  plant(-3.35, 0, 3.19, 1.32);
  pot(3.04, 0, 3.22, 1.27, 0.55, teal, 1);
  pottery.push(...scene.children.slice(floorStart));
  const spaces = new Map<Room, ReturnType<typeof workshop>>();

  let shirt: ReturnType<typeof bedroom>["shirt"] | undefined;
  const refreshCloset = () => {
    dirty = true;
    cache.clear();
  };
  const logo = new T.TextureLoader().load(
    "/noodlin-wordmark.svg",
    refreshCloset,
  );
  logo.colorSpace = T.SRGBColorSpace;
  const stairs = staircase();
  scene.add(stairs.group);
  // Downward-facing boards extend past the cutaway walls so the orbiting
  // camera can look up without seeing sky or being blocked from above.
  const timber = ["#b57950", "#be8257", "#b97c52", "#b4774e"].map(
    (color) => new T.Color(color),
  );
  const board = new T.Object3D();
  board.rotation.x = Math.PI / 2;
  const columns = 120;
  // Each column has a board per floor and may split at the stairwell.
  const ceilings = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshStandardMaterial({
      emissive: "#b57950",
      emissiveIntensity: 0.32,
      roughness: 0.85,
    }),
    columns * 3,
  );
  ceilings.count = 0;
  ceilings.layers.set(1);
  scene.add(ceilings);
  const stairX = layout.bedroom + landing.x;
  const stairZ = depthOf.bedroom + landing.z;
  function ceilingBoard(
    x: number,
    y: number,
    near: number,
    far: number,
    color: T.Color,
  ) {
    board.scale.set(0.7, far - near, 1);
    board.position.set(x, y, (near + far) / 2);
    board.updateMatrix();
    ceilings.setMatrixAt(ceilings.count, board.matrix);
    ceilings.setColorAt(ceilings.count, color);
    ceilings.count++;
  }
  for (let i = -columns / 2; i < columns / 2; i++) {
    const x = stairX + (i + 0.5) * 0.7;
    const color = timber[Math.abs(i) % timber.length];
    if (Math.abs(x - stairX) < landing.half) {
      ceilingBoard(x, 5.8, -36, stairZ - landing.half, color);
      ceilingBoard(x, 5.8, stairZ + landing.half, 60, color);
    } else ceilingBoard(x, 5.8, -36, 60, color);
    ceilingBoard(x, level + 5.8, -36, 60, color);
  }
  const bedroomTrim = new T.Group();
  const house = ([...order, "bedroom"] as Room[]).map((id) => {
    const sleeping = id === "bedroom";
    const root = new T.Group(),
      front = new T.Group(),
      rear = id === "pottery" ? back : new T.Group(),
      fittings = new T.Group();
    root.position.set(layout[id], sleeping ? level : 0, depthOf[id]);
    root.userData.room = id;
    scene.add(root);
    if (id === "pottery") fittings.add(...pottery);
    else if (id === "bedroom") {
      const index = scene.children.length;
      const closet = bedroom(
        scene,
        { box, cyl, mesh, plant, shadow },
        logo,
        refreshCloset,
      );
      shirt = closet.shirt;
      for (const product of closet.items) {
        for (const part of product.parts) targets.set(part, products.length);
        products.push(product);
      }
      fittings.add(...scene.children.slice(index));
    } else if (id === "lounge" || id === "kitchen") {
      const index = scene.children.length;
      (id === "kitchen" ? kitchen : livingRoom)({
        box,
        cyl,
        mesh,
        plant,
        shadow,
      });
      fittings.add(...scene.children.slice(index));
    } else {
      const space = workshop(id, scene, { box, cyl, mesh, shadow, plant });
      spaces.set(id, space);
      fittings.add(...space.group.children.slice());
      scene.remove(space.group);
    }
    // Cut away the wall-mounted pieces along with the plaster.
    for (const part of fittings.children.slice())
      if (part.position.z < (sleeping ? -2.14 : -3.05)) rear.add(part);
    root.add(fittings, rear, front);
    const garage = id === "wood",
      shed = id === "pottery";
    const lounge = id === "lounge";
    const paint = sleeping
      ? "#eec698"
      : id === "kitchen"
        ? "#efd7b0"
        : lounge
          ? "#eed6ae"
          : garage
            ? "#839185"
            : "#305957";
    function gate(x: number, z: number, target: Room, wall: T.Group) {
      const entry = door(1, target);
      entry.group.position.set(x, 0, z);
      entry.group.rotation.y = z > 0 ? Math.PI : 0;
      entry.label(target);
      doors.push(entry);
      wall.add(entry.group);
    }
    if (shed) root.add(pendants);
    else {
      const mark = scene.children.length;
      if (sleeping) {
        // Continue the floor to the portrait camera's cutaway edge.
        for (let i = 0; i < 18; i++) {
          const x = (i - 8.5) * 0.7;
          const floor = box(
            x,
            -0.055,
            11.8,
            0.697,
            0.11,
            13,
            i % 2 ? "#996040" : "#a06549",
            0,
          );
          bedroomTrim.add(floor);
        }
        root.add(bedroomTrim);
        box(0, 2.9, -4.15, 12.6, 5.8, 0.3, paint);
      } else if (lounge) {
        for (const sign of [-1, 1])
          box(sign * 3.75, 2.9, -4.15, 5.1, 5.8, 0.3, paint);
        box(0, 4.85, -4.15, 2.4, 1.9, 0.3, paint);
        gate(0, -3.95, "pottery", rear);
      } else if (id === "kitchen") {
        glazedWall(-4.15, -6.3, 6.3, -4, 3.25, 3.3, 2.6, 3, paint);
      } else {
        box(-5.75, 2.9, -4.15, 1.1, 5.8, 0.3, paint);
        box(1.75, 2.9, -4.15, 9.1, 5.8, 0.3, paint);
        box(-4, 4.85, -4.15, 2.4, 1.9, 0.3, paint);
        gate(-4, -3.95, garage ? "kitchen" : "lounge", rear);
      }
      box(0, 5.63, -3.88, 12.5, 0.25, 0.22, garage ? dark : oak);
      rear.add(...scene.children.slice(mark));
      if (garage) {
        for (const z of [-1.5, 2.8]) {
          box(0, 5.25, z, 11.9, 0.24, 0.19, dark);
          for (const x of [-2.95, 2.95]) {
            box(x, 5.08, z, 3.9, 0.16, 0.55, dark);
            box(x, 4.97, z, 3.72, 0.08, 0.4, glow);
          }
        }
      } else {
        for (const x of sleeping
          ? [-5.07]
          : id === "lab"
            ? [-2.12, 3.68]
            : [-3.68, 3.68]) {
          const y = x < 0 ? 4.42 : 4.72;
          cyl(x, (y + 5.93) / 2, -0.97, 0.021, 5.93 - y, dark);
          cyl(x, y + 0.21, -0.97, 0.107, 0.28, "#d8a75c");
          mesh(new T.SphereGeometry(0.362, 32, 24), glow, x, y - 0.14, -0.97);
          cyl(x, y, -0.97, 0.16, 0.137, "#a45828", 0.49);
        }
      }
      root.add(...scene.children.slice(mark));
    }
    const start = scene.children.length;
    if (sleeping) {
      const { x, z, half } = landing;
      const left = x - half,
        right = x + half;
      for (const [a, b, c, d] of [
        [-6.3, left, -4.3, 5.3],
        [right, 6.3, -4.3, 5.3],
        [left, right, -4.3, z - half],
        [left, right, z + half, 5.3],
      ]) {
        box((a + b) / 2, -0.2, (c + d) / 2, b - a, 0.32, d - c, edge, 0);
      }
    } else box(0, -0.2, 0.5, 12.6, 0.32, 9.6, edge);
    if (garage) {
      for (let x = -2; x <= 2; x++)
        for (let z = -1; z <= 1; z++)
          box(
            x * 2.52,
            -0.055,
            0.5 + z * 3.2,
            2.51,
            0.11,
            3.19,
            (x + z) % 2 ? "#969590" : "#9b9b97",
            0.01,
          );
      for (const x of [-3, 3]) box(x, 0.006, 1.1, 0.076, 0.01, 6.3, "#dfa849");
    } else
      for (let j = 0; j < 18; j++) {
        const split = ((j % 3) - 1) * 1.7;
        const x = (j - 8.5) * 0.7;
        const intervals =
          sleeping && Math.abs(x - landing.x) < landing.half
            ? [
                [-4.3, landing.z - landing.half],
                [landing.z + landing.half, 5.3],
              ]
            : [
                [-4.3, split],
                [split, 5.3],
              ];
        for (const [a, b] of intervals)
          box(
            x,
            -0.055,
            (a + b) / 2,
            0.698,
            0.11,
            b - a - 0.003,
            (shed
              ? ["#c48555", "#b87547", "#d08d58", "#bf7b50"]
              : ["#966044", "#a06549", "#995c40", "#ae7554"])[
              Math.floor(rand() * 4)
            ],
            0.009,
          );
      }
    root.add(...scene.children.slice(start));
    if (garage) {
      for (let j = 0; j < 5; j++)
        box(0, 0.386 + j * 0.77, 5.1, 10.4, 0.756, 0.17, "#865035");
      box(0, 4.89, 5.1, 10.4, 0.97, 0.17, wood);
      for (let j = 0; j < 5; j++) {
        const x = -4.08 + j * 2.04;
        const pane = box(x, 4.13, 5.1, 1.82, 0.55, 0.02, glass);
        pane.castShadow = false;
        pane.layers.set(1);
        for (const s of [-1, 1])
          box(x + s * 0.97, 4.13, 5.1, 0.12, 0.56, 0.18, edge);
      }
      for (const side of [-1, 1])
        box(side * 5.75, 2.9, 5.1, 1.1, 5.8, 0.27, dark);
      box(0, 5.56, 5.1, 10.6, 0.47, 0.28, dark);
    } else if (sleeping) {
      glazedWall(5.15, -6.3, 6.3, 0, 3, 8, 3.21, 5, paint);
    } else if (lounge || id === "kitchen") {
      box(-5.75, 2.9, 5.15, 1.1, 5.8, 0.3, paint);
      box(1.75, 2.9, 5.15, 9.1, 5.8, 0.3, paint);
      box(-4, 4.85, 5.15, 2.4, 1.9, 0.3, paint);
      gate(-4, 4.92, lounge ? "lab" : "wood", front);
      box(0, 5.58, 4.92, 12.6, 0.34, 0.21, wood);
    } else {
      if (shed) {
        for (const side of [-1, 1]) {
          glazedWall(
            5.15,
            side < 0 ? -6.3 : 1.2,
            side < 0 ? -1.2 : 6.3,
            side * 3.94,
            3.17,
            3.22,
            2.69,
            2,
            "#edcb9a",
          );
        }
        gate(0, 4.92, "lounge", front);
        box(0, 4.85, 5.15, 2.4, 1.9, 0.3, "#edcb9a");
      } else glazedWall(5.15, -6.3, 6.3, 2.08, 2.98, 6.03, 3.82, 4, paint);
      box(0, 5.58, 4.92, 12.6, 0.34, 0.21, wood);
    }
    front.add(...scene.children.slice(start));
    const sides = [-1, 1].map((side, i) => {
      const wall = new T.Group(),
        x = side * 6.225,
        dest: Room | null =
          lounge && i === 0
            ? "kitchen"
            : id === "kitchen" && i === 1
              ? "lounge"
              : null;
      const spans = dest
        ? [
            [-4.3, -0.6],
            [1.8, 5.3],
          ]
        : [[-4.3, 5.3]];
      for (const [a, b] of spans) {
        if (sleeping || shed || side === (layout[id] === 0 ? 1 : -1))
          glazedWall(
            side * 6.15,
            a,
            b,
            0.5,
            3.1,
            6,
            3.3,
            3,
            shed ? "#eac999" : paint,
            true,
          );
        else box(x, 2.9, (a + b) / 2, 0.15, 5.8, b - a, paint, 0);
        box(side * 6.1, 0.17, (a + b) / 2, 0.16, 0.34, b - a, wood);
      }
      box(side * 6.12, 5.58, 0.5, 0.21, 0.34, 9.6, wood);
      if (dest) {
        box(x, 4.85, 0.6, 0.15, 1.9, 2.4, "#da9671", 0);
        const entry = door(side, dest);
        entry.label(dest);
        doors.push(entry);
        wall.add(entry.group);
      }
      wall.add(...scene.children.slice(start));
      root.add(wall);
      return wall;
    });
    return { id, root, front, rear, sides };
  });
  // The shed sits across a fenced garden from the attached garage and office.
  const trees: T.Group[] = [];
  const garden = new T.Group(),
    gardenStart = scene.children.length;
  box(-6.3, -0.64, 13.5, 29, 0.62, 39, "#81563d", 0.3);
  box(-6.3, -0.34, 13.5, 29, 0.32, 39, "#77975b", 0.15);
  box(-12.6, -0.12, 31.35, 10.4, 0.16, 3.2, "#aa9987");
  for (let j = 0; j < 4; j++)
    box(-3 + j * 2.7, -0.1, 31.38, 2.53, 0.17, 1.25, "#d4b187");
  for (const side of [-1, 1]) {
    for (let j = 0; j < 31; j++)
      box(-6.3 + side * 14.1, 0.58, -5.3 + j * 1.21, 0.16, 1.56, 1.14, oak);
    for (const y of [0.26, 1])
      box(-6.3 + side * 14, y, 13.3, 0.13, 0.12, 38, wood);
    if (side === 1) continue;
    for (let j = 0; j < 6; j++) {
      const treeStart = scene.children.length;
      const x = side * (9.2 + (j % 2) * 2 + Math.floor(j / 3) * 6.5),
        z = -3 + (j % 3) * 4.5;
      cyl(x, 1.13, z, 0.32, 2.6, wood);
      for (let k = 0; k < 3; k++)
        mesh(
          new T.DodecahedronGeometry(1.9 - k * 0.28),
          ["#345c42", "#528151", "#79a452"][k],
          x + 0.32 * k,
          2.26 + k * 0.86,
          z,
        );
      shadow(x, 0, z, 5);
      const tree = new T.Group();
      tree.add(...scene.children.slice(treeStart));
      trees.push(tree);
      scene.add(tree);
    }
    for (let i = 0; i < 18; i++)
      mesh(
        new T.DodecahedronGeometry(0.53 + (i % 3) * 0.12),
        i % 2 ? "#426b3a" : "#5d8647",
        side * (7.3 + i * 0.64),
        0.25,
        9.69,
      );
  }
  for (let i = 0; i < 25; i++)
    box(-20.22 + i * 1.16, 0.57, -5.7, 1.1, 1.56, 0.16, oak);
  for (let j = 0; j < 5; j++)
    box(0, -0.09, 5.82 + j * 1.08, 2.35, 0.21, 1, "#e7bd8b", 0.06);
  for (const x of [-5.5, 5.5]) {
    box(x, 0.08, 6.12, 2.62, 0.56, 1, wood);
    for (let k = 0; k < 6; k++) {
      const px = x - 1 + k * 0.39;
      cyl(px, 0.59, 6.12, 0.038, 0.6, "#426638");
      mesh(
        new T.IcosahedronGeometry(0.24),
        k % 2 ? "#ed8862" : "#ffd47d",
        px,
        0.92,
        6.12,
      );
    }
  }
  for (let i = 0; i < 11; i++) {
    const x = -6.17 + 0.39 * i;
    mesh(
      new T.DodecahedronGeometry(0.43 + 0.08 * (i % 4)),
      ["#376348", "#568146", "#749153"][i % 3],
      x,
      0.44,
      -5.06,
    );
  }
  garden.add(...scene.children.slice(gardenStart));
  scene.add(garden);
  const centerX = -6.3,
    centerZ = 13.5;
  camera.layers.enable(1);
  const showExterior = exterior(scene);
  let floorY = 0,
    fromY = 0,
    sunY = 7;
  let focusZ = centerZ,
    fromZ = 0,
    sunZ = 2;
  let opening: ReturnType<typeof door> | undefined;
  let overview = true,
    focus = centerX,
    lift = 1,
    travel = 1,
    from = 0,
    fromLift = 0;
  let active: ReturnType<typeof workshop> | undefined;
  let playing = true,
    elapsed = 0;
  const ambient = new T.HemisphereLight();
  const fill = new T.AmbientLight(0xffe2c8, 0);
  scene.add(fill);
  scene.add(ambient);
  const sun = new T.DirectionalLight(0xffe4b9, 2.36);
  sun.position.set(-4, 7, 2);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    near: 0.1,
    far: 24,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.00025;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const warm = new T.PointLight(0xffcc80, 15, 8);
  warm.position.set(-3.6, 3, -2.61);
  scene.add(warm);
  const workLight = new T.PointLight(0xfff5e7, 0, 5);
  workLight.position.set(-1.2, 3.6, 2.65);
  scene.add(workLight);
  let editing = false,
    t = 0,
    yaw = 0,
    pitch = 0,
    zoom = 1,
    dirty = true;
  const wrap = (value: number) => Math.atan2(Math.sin(value), Math.cos(value));
  const mobileLayout = matchMedia("(max-width: 900px), (max-height: 540px)");
  const orbit = {
    azimuth: mobileLayout.matches ? 0.57 : 0.82,
    elevation: mobileLayout.matches ? 0.6 : 0.75,
    zoom: 1,
  };
  const desired = { ...orbit };
  const ray = new T.Raycaster();
  function aim(e: MouseEvent) {
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
  }
  function pickClay(e: MouseEvent) {
    aim(e);
    const point = ray.intersectObject(vessel, false)[0]?.point;
    if (!point) return;
    const y = (point.y - vessel.position.y) / height;
    const pixels =
      innerHeight /
      (2 *
        Math.tan(T.MathUtils.degToRad(camera.fov / 2)) *
        camera.position.distanceTo(point));
    return {
      center: T.MathUtils.clamp(y, 0, 1),
      radii: baseline,
      side: point.x < 0 ? -1 : 1,
      pixels,
      base: current,
    } as const;
  }
  function hit(e: PointerEvent) {
    aim(e);
    if (travel < 1) return;
    const meshes: T.Mesh[] = [];
    scene.traverseVisible((obj) => {
      if (obj instanceof T.Mesh && obj.material !== shade) meshes.push(obj);
    });
    const first = ray.intersectObjects(meshes, false)[0];
    if (!first) return overview ? showExterior.over(ray.ray) : undefined;
    if (first.object.parent === stairs.group) return "stairs";
    let node: T.Object3D | null = first.object;
    while (node && !node.userData.room) node = node.parent;
    const picked: Room | undefined = node?.userData.room;
    if (picked && (overview || picked !== currentRoom)) return picked;
    if (overview) return showExterior.over(ray.ray);
    const exit = doors.find(
      (entry) =>
        first.object.parent === entry.group ||
        first.object.parent?.parent === entry.group,
    );
    if (exit) return exit;
    if (active) return active.machine.has(first.object) ? "machine" : undefined;
    if (kiln.has(first.object)) return "kiln";
    if (wheel.includes(first.object as T.Mesh)) return "wheel";
    const product = targets.get(first.object);
    return product !== undefined && (potteryEnabled || products[product].merch)
      ? product
      : undefined;
  }
  type Target = ReturnType<typeof hit>;
  let hovered: Target;
  let pointer: PointerEvent | undefined;
  function highlight(target?: Target) {
    if (hovered === target) return;
    function tint(id: Target, color: number) {
      if (id === "stairs") stairs.hover(color !== 0);
      if (typeof id === "object") id.hover(color !== 0);
      if (typeof id !== "number") return;
      const parts = products[id].parts;
      for (const { material } of parts) {
        if (material instanceof T.MeshStandardMaterial)
          material.emissive.setHex(color);
      }
    }
    tint(hovered, 0);
    tint(target, 0xb48248);
    hovered = target;
    canvas.style.cursor =
      target === undefined || target === "houseRoof" || target === "shedRoof"
        ? "grab"
        : "pointer";
    dirty = true;
  }
  let brush = 0.12;
  let guideDirty = false;
  function showBrush(center?: number) {
    if (center === undefined && !guide.visible) return;
    guide.visible = center !== undefined;
    guide.material.uniforms.center.value = center ?? 0;
    guide.material.uniforms.width.value = brush;
    guideDirty = true;
  }
  let shaping: ReturnType<typeof pickClay>;
  canvas.onpointerleave = () => {
    pointer = undefined;
    highlight();
    if (!shaping) showBrush();
  };
  let drag: PointerEvent | null = null,
    moved = false;
  let scroll = 0,
    lastScroll = 0;
  function resizeBrush(e: WheelEvent) {
    if (overview && !drag && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      desired.zoom = T.MathUtils.clamp(
        desired.zoom * Math.exp(e.deltaY * (e.deltaMode === 0 ? 0.001 : 0.025)),
        0.56,
        1.6,
      );
      return;
    }
    if (!editing || drag || e.ctrlKey || e.metaKey || !e.deltaY) return;
    const contact = pickClay(e);
    if (!contact) return;
    e.preventDefault();
    showBrush(contact.center);
    // Accumulate small trackpad deltas without magnifying mouse-wheel ticks.
    if (e.timeStamp - lastScroll > 180 || scroll * e.deltaY < 0) scroll = 0;
    lastScroll = e.timeStamp;
    const unit = e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 50 : 1;
    scroll += T.MathUtils.clamp(e.deltaY / unit, -2, 2);
    const steps = Math.trunc(scroll);
    scroll -= steps;
    if (steps) adjustBrush(-steps);
  }
  canvas.addEventListener("wheel", resizeBrush, { passive: false });
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = undefined;
    highlight();
    if (overview && e.pointerType === "touch") highlight(hit(e));
    shaping = editing ? pickClay(e) : undefined;
    showBrush(shaping?.center);

    drag = e;
    moved = false;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
    if (!drag) {
      if (e.pointerType === "touch") return;
      pointer = e;
      if (editing) {
        const contact = pickClay(e);
        showBrush(contact?.center);
        canvas.style.cursor = contact ? "move" : "grab";
      } else highlight(hit(e));
      return;
    }
    const dx = e.clientX - drag.clientX,
      dy = e.clientY - drag.clientY;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    if (shaping && !moved) remember(shaping.base);
    moved = true;
    if (shaping) {
      const { base, radii, center, side, pixels } = shaping;
      const result = pull(
        base,
        radii,
        center,
        brush,
        (side * dx) / pixels,
        -dy / pixels,
      );
      showBrush(result.target);
      sculpt(result.design);
      return;
    }
    drag = e;
    if (overview) {
      highlight();
      desired.azimuth -= dx * 0.006;
      desired.elevation = T.MathUtils.clamp(
        desired.elevation + dy * 0.004,
        0.36,
        1.43,
      );
    } else {
      if (!editing) yaw = wrap(yaw - dx * 0.006);
      pitch = T.MathUtils.clamp(pitch + dy * 0.009, -1.6, 3);
    }
    dirty = true;
  };
  canvas.onpointerup = (e) => {
    if (e.pointerId !== drag?.pointerId) return;
    if (drag && !moved && !editing) {
      const target = hit(e);
      if (target === "stairs")
        go(currentRoom === "bedroom" && !overview ? "lounge" : "bedroom");
      else if (typeof target === "object") {
        opening = target;
        go(target.destination);
      } else if (
        target === "kitchen" ||
        target === "lounge" ||
        target === "pottery" ||
        target === "lab" ||
        target === "wood"
      )
        go(target);
      else if (target === "machine") toggleMachine();
      else if (target === "kiln") openKiln();
      else if (target === "wheel") enter();
      else if (typeof target === "number") select(target);
    }
    endDrag();
    if (editing && e.pointerType === "mouse") showBrush(pickClay(e)?.center);
  };
  function endDrag() {
    shaping = undefined;
    showBrush();
    drag = null;
  }
  canvas.onpointercancel = endDrag;

  let panelWidth = 0,
    panelHeight = 0;
  function resize() {
    const landscape = innerHeight <= 540 && innerWidth >= 500;
    // Reserve the room directory's footprint without changing ray coordinates.
    panelWidth = landscape ? Math.min(272, innerWidth * 0.36) : 0;
    panelHeight =
      mobileLayout.matches && !landscape
        ? T.MathUtils.clamp(innerHeight * 0.31, 216, 278)
        : 0;
    highlight();
    showBrush();
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, mobileLayout.matches ? 1.5 : 2),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  resize();
  window.addEventListener("resize", resize);
  let spinning = true,
    lastTime = 0;
  renderer.shadowMap.autoUpdate = false;
  let minute = -1;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function draw(time: number) {
    const stamp = Math.floor(Date.now() / 60000);
    if (minute !== stamp) {
      minute = stamp;
      updateDaylight(new Date(), sky, ambient, sun, warm, lamps);
      sunY = sun.position.y;
      sunZ = sun.position.z;
      dirty = true;
    }
    const dt = Math.min(0.05, (time - lastTime) / 1000);
    lastTime = time;
    const turning = !active && (editing ? spinning : !reduced.matches);
    const running = active && playing;
    if (active && running) {
      elapsed += dt;
      active.tick(elapsed);
    }
    const changing = heat !== Number(powered);
    if (changing || powered) {
      heat = T.MathUtils.damp(heat, Number(powered), powered ? 3.2 : 2.1, dt);
      if (Math.abs(heat - Number(powered)) < 0.003) heat = Number(powered);
      const pulse = reduced.matches
        ? 1
        : 1 + 0.055 * Math.sin(time * 0.004) + 0.03 * Math.sin(time * 0.011);
      embers.color
        .copy(cold)
        .lerp(hot, heat)
        .multiplyScalar(1 + heat * pulse);
      fire.intensity = heat * pulse * 12;
      bounce.intensity = heat * pulse * 7;
    }
    if (turning) {
      vessel.rotation.y += dt * (editing ? 1.6 : 1.05);
      for (const mark of marks) mark.rotation.z = vessel.rotation.y;
    }
    // Ease orbit input independently of the room transition, retaining the last garden angle.
    for (const axis of ["azimuth", "elevation", "zoom"] as const) {
      if (desired[axis] === orbit[axis]) continue;
      orbit[axis] =
        reduced.matches || Math.abs(desired[axis] - orbit[axis]) < 0.0001
          ? desired[axis]
          : T.MathUtils.damp(orbit[axis], desired[axis], drag ? 20 : 10, dt);
      dirty = true;
    }
    if (travel < 1) {
      travel = Math.min(1, travel + dt * (overview || fromLift ? 0.76 : 1.08));
      if (opening) {
        opening.open(Math.min(1, travel * 4, (1 - travel) * 4));
        if (travel === 1) opening = undefined;
      }
      const progress = opening ? Math.max(0, (travel - 0.18) / 0.82) : travel;
      const ease = T.MathUtils.smootherstep(progress, 0, 1);
      floorY = T.MathUtils.lerp(
        fromY,
        !overview && currentRoom === "bedroom" ? level : 0,
        ease,
      );
      focus = T.MathUtils.lerp(
        from,
        overview ? centerX : layout[currentRoom],
        ease,
      );
      focusZ = T.MathUtils.lerp(
        fromZ,
        overview ? centerZ : depthOf[currentRoom],
        ease,
      );
      lift = T.MathUtils.lerp(fromLift, Number(overview), ease);
      dirty = true;
    }
    if (dirty) renderer.shadowMap.needsUpdate = true;
    const goal = editing ? 1 : 0;
    const redrawGuide = guideDirty;
    guideDirty = false;
    if (!dirty && goal === t) {
      if (running || turning || redrawGuide || powered || changing)
        renderer.render(scene, camera);
      return;
    }
    t += (goal - t) * 0.095;
    if (Math.abs(goal - t) < 0.001) t = goal;
    workLight.intensity = t * (2 + 14 * (1 - sky.uniforms.day.value));
    dirty = false;
    const portrait = camera.aspect < 0.85,
      compact = innerWidth <= 760 && !panelWidth;
    const upstairsView = floorY / level;
    const portraitWeight = T.MathUtils.smoothstep(1 / camera.aspect, 1.1, 1.9);
    const narrow = portraitWeight * upstairsView;
    // Fade the framing adjustment as the camera leaves each workbench.
    const nearRoom = (id: Room) =>
      Math.max(
        0,
        1 - Math.hypot(focus - layout[id], focusZ - depthOf[id]) / 3,
      ) *
      (1 - upstairsView) *
      portraitWeight;
    const framing = T.MathUtils.lerp(
      portrait
        ? 10.4 + nearRoom("wood") * Math.max(0, 6.1 / camera.aspect - 10.4)
        : 9,
      Math.max(10.4, 9.2 / camera.aspect - 2.4),
      narrow,
    );
    const dist = T.MathUtils.lerp(
      framing * zoom,
      compact
        ? Math.max(5.65, 2.8 / camera.aspect)
        : Math.max(
            3.59,
            (2.7 * innerHeight) / (innerWidth - (panelWidth ? 290 : 350)),
          ),
      t,
    );
    // Interpolate spherical coordinates on the shortest arc, with a curved approach.
    const roomAngle = yaw * (1 - t);
    const delta = wrap(orbit.azimuth - roomAngle);
    const a =
      roomAngle +
      delta * lift +
      (Math.abs(delta) < 1.2 ? 0.28 : 0) * Math.sin(Math.PI * lift);
    const arc =
      overview || fromLift || travel === 1 || floorY > 0
        ? 0
        : Math.sin(Math.PI * travel);
    const span =
      (mobileLayout.matches
        ? Math.max(
            (66 * innerHeight) / (innerWidth - panelWidth),
            (60 * innerHeight) / Math.max(180, innerHeight - panelHeight - 66),
          )
        : Math.max(71, (portrait ? 52 : 65) / camera.aspect)) * orbit.zoom;
    fill.intensity = lift * 1.36;
    canvas.classList.toggle("reversed", Math.cos(a) < -0.01);

    const framingOffset =
      1.84 * narrow + 1.48 * nearRoom("lounge") + 2.26 * nearRoom("lab");
    const aimX = focus + framingOffset * Math.max(0, Math.cos(a));
    const targetY = T.MathUtils.lerp(
      1.73 + 0.32 * upstairsView,
      1.305 + height * 0.51,
      t,
    );
    const rise =
      T.MathUtils.lerp(5.1 + pitch, 2.91 + pitch * 0.34, t) - targetY;
    const angle =
      0.23 * Math.sin(Math.PI * lift) +
      T.MathUtils.lerp(Math.atan2(rise, dist), orbit.elevation, lift);
    const distance = Math.hypot(dist, rise);
    const range = distance * Math.pow(span / distance, lift);
    const radius = range * Math.cos(angle) + arc * 3;
    const climbing =
      !overview &&
      !fromLift &&
      travel < 1 &&
      (fromY > 0 || currentRoom === "bedroom");
    const bend = climbing ? Math.sin((Math.PI * floorY) / level) : 0;
    camera.position.set(
      aimX + bend * 2.4 + radius * Math.sin(a),
      floorY + targetY + range * Math.sin(angle) + arc * 9,
      focusZ + radius * Math.cos(a) + wz * t,
    );
    camera.lookAt(aimX + 3 * bend, floorY + targetY, focusZ + wz * t);
    bedroomTrim.visible =
      narrow > 0.25 && Math.cos(a) > 0.87 && camera.position.y < level + 5.8;
    ceilings.visible = lift < 0.01 && arc < 0.01;
    dome.visible = lift < 0.46;
    const wide = lift > 0.43 || arc > 0.4;
    stairs.group.visible =
      wide ||
      currentRoom === "lounge" ||
      currentRoom === "bedroom" ||
      floorY > 0;
    for (const tree of trees) {
      const trunk = tree.children[0].position;
      tree.visible =
        wide ||
        Math.hypot(camera.position.x - trunk.x, camera.position.z - trunk.z) >
          5.4;
    }
    for (const { id, root, front, rear, sides } of house) {
      const dx = layout[id] - focus,
        dz = depthOf[id] - focusZ;
      root.visible =
        id === "bedroom"
          ? floorY > level * 0.54
          : floorY < level * 0.9 &&
            (wide ||
              id === currentRoom ||
              dx * Math.sin(a) + dz * Math.cos(a) < 3);
      front.visible = wide
        ? id === "lounge" || id === "kitchen" || Math.cos(a) < 0
        : camera.position.z - depthOf[id] < 4.9;
      rear.visible = wide
        ? id === "lab" || id === "wood" || Math.cos(a) > 0
        : camera.position.z - depthOf[id] > -3.95;
      sides.forEach((side, i) => {
        const sign = i ? 1 : -1;
        side.visible = wide
          ? (id !== "pottery" && sign * layout[id] + sign * 6.3 < 0) ||
            sign * Math.sin(a) < 0
          : sign * (camera.position.x - layout[id]) < 6.1;
      });
    }
    sun.position.y = sunY + floorY;
    sun.target.position.y = floorY;
    sun.position.z = focusZ + sunZ;
    sun.target.position.z = focusZ;
    warm.position.z = focusZ - 2.61;
    for (const lamp of lamps) {
      lamp.position.z = focusZ - 1.29;
      lamp.position.y = floorY + (lamp === lamps[0] ? 3.72 : 4.12) + lift * 6;
    }
    warm.position.y = floorY + 3 + lift * 6;
    sun.position.x = focus - 4;
    sun.target.position.x = focus;
    warm.position.x = focus - 3.6;
    lamps[0].position.x = focus - 2.3;
    lamps[1].position.x = focus + 2.93;
    label.style.visibility = travel < 1 ? "hidden" : "visible";
    shelf.style.visibility =
      travel < 1 || !house.find((space) => space.id === "pottery")!.rear.visible
        ? "hidden"
        : "visible";
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      (panelWidth / 2) * lift + (compact ? 0 : (panelWidth ? 145 : 175) * t),
      (panelHeight ? (panelHeight - 68) / 2 : panelWidth ? -22 : 0) * lift +
        (compact ? innerHeight * 0.16 * t : 0),
      innerWidth,
      innerHeight,
    );
    camera.updateMatrixWorld();
    const pin = new T.Vector3(-3.7, 13.4, 19.1).project(camera);
    upstairs.style.left =
      T.MathUtils.clamp(((1 + pin.x) * innerWidth) / 2, 83, innerWidth - 83) +
      "px";
    upstairs.style.top =
      T.MathUtils.clamp(
        ((1 - pin.y) * innerHeight) / 2 - 22,
        119,
        innerHeight - 92,
      ) + "px";
    upstairs.style.visibility = overview && travel === 1 ? "visible" : "hidden";
    if (overview && travel === 1 && pointer && !drag) highlight(hit(pointer));
    const room =
      overview &&
      travel === 1 &&
      typeof hovered === "string" &&
      hovered in signs
        ? (hovered as Room)
        : undefined;
    if (
      showExterior.update(
        lift,
        room,
        hovered === "stairs"
          ? "houseRoof"
          : hovered === "houseRoof" || hovered === "shedRoof"
            ? hovered
            : room === "pottery" && pointer
              ? showExterior.over(ray.ray)
              : undefined,
        dt,
        reduced.matches,
      )
    )
      dirty = true;
    roomTip.hidden = !room && hovered !== "stairs";
    if (room || hovered === "stairs") {
      const spot = (
        room
          ? new T.Vector3(layout[room], 2.6, depthOf[room] + 0.5)
          : stairs.group.position.clone().setY(floorY + 1.5)
      ).project(camera);
      roomTip.textContent = room
        ? signs[room]
        : currentRoom === "bedroom" && !overview
          ? "↓ Living room"
          : "↑ Bedroom";
      roomTip.style.left =
        T.MathUtils.clamp(
          ((1 + spot.x) * innerWidth) / 2,
          87,
          innerWidth - 87,
        ) + "px";
      roomTip.style.top =
        T.MathUtils.clamp(
          ((1 - spot.y) * innerHeight) / 2,
          90,
          innerHeight - 32,
        ) + "px";
    }

    const p = new T.Vector3(0, 1.03, wz + 1).project(camera);
    label.style.left = (1 + p.x) * 50 + "%";
    label.style.setProperty("--anchor", (1 - p.y) * 50 + "%");
    const point = new T.Vector3(2.52, 3.04, -3.16).project(camera);
    const x = ((1 + point.x) * innerWidth) / 2;
    const y = ((1 - point.y) * innerHeight) / 2;
    const docked = compact || x + 190 > innerWidth || y < 120;
    shelf.classList.toggle("compact-shop", docked);
    // When zooming in, keep the header shortcut clear of the upper row.
    const overlaps =
      docked &&
      products.some(({ parts, h, r, merch }) => {
        if (merch) return false;
        const top = parts[0].position.clone();
        top.y += h;
        const radius =
          (r * innerHeight) / (top.distanceTo(camera.position) * 0.7);
        top.project(camera);
        const dx = ((1 + top.x) / 2 - (compact ? 0.47 : 0.49)) * innerWidth;
        return (
          Math.abs(dx) < 50 + radius &&
          ((1 - top.y) * innerHeight) / 2 < (compact ? 66 : 90)
        );
      });
    shelf.classList.toggle("lower-shop", overlaps);
    shelf.style.setProperty("--edge", x + "px");
    shelf.style.setProperty("--anchor", y + "px");
    const anchor = new T.Vector3(kx + 0.36, 1.95, kz + 1.05).project(camera);
    const kilnX = ((1 + anchor.x) * innerWidth) / 2;
    const kilnY = ((1 - anchor.y) * innerHeight) / 2;
    kilnTip.style.left = kilnX + "px";
    kilnTip.style.top = kilnY + Math.max(0, -yaw * 40) + "px";
    kilnTip.classList.toggle("left-side", kilnX + 185 > innerWidth);
    kilnTip.style.visibility =
      travel < 1 ||
      Math.abs(Math.sin(a)) > 0.92 ||
      kilnX > innerWidth - 6 ||
      kilnX < 6 ||
      kilnY < 95 ||
      kilnY > innerHeight - 60
        ? "hidden"
        : "visible";
    renderer.render(scene, camera);
  }
  // Canvas textures need repainting after the local heading font loads.
  let disposed = false;
  void document.fonts
    .load(signFont())
    .then(() => {
      if (disposed) return;
      for (const entry of doors) entry.label(entry.destination);
      dirty = true;
    })
    .catch(() => {
      /* Keep the initial fallback if loading fails. */
    });
  renderer.setAnimationLoop(draw);
  let photo: T.WebGLRenderer | undefined;
  const gallery = new T.Scene(),
    key = new T.DirectionalLight(0xfff1dc, 2.55);
  key.position.set(-3, 4, 2);
  gallery.add(key, new T.HemisphereLight(0xfffaff, 0xffd9bd, 1.6));
  const cache = new Map<string, string>();
  function picture(id: number, view: number) {
    const code = id + "-" + view;
    if (cache.has(code)) return cache.get(code)!;
    const { parts, h, r } = products[id];
    const src = renderPhoto(parts, h, r, view, false, 0, products[id].merch);
    cache.set(code, src);
    return src;
  }
  function preview(d: Design) {
    const { h, r, geometry } = shape(d);
    const material = glaze.clone();
    finish(material, d);
    try {
      const body = new T.Mesh(geometry, material);
      if (d.form !== "Mug") return renderPhoto([body], h, r, 0, true);
      const loop = new T.Mesh(mugHandle(d), material.clone());
      loop.material.vertexColors = false;
      finish(loop.material, d);
      loop.geometry.computeBoundingBox();
      const reach = loop.geometry.boundingBox!.max.x;
      try {
        return renderPhoto(
          [body, loop],
          h,
          (r + reach) / 2,
          0,
          true,
          (r - reach) / 2,
        );
      } finally {
        loop.geometry.dispose();
        loop.material.dispose();
      }
    } finally {
      geometry.dispose();
      material.dispose();
    }
  }
  function renderPhoto(
    parts: T.Mesh[],
    h: number,
    r: number,
    view: number,
    custom = false,
    offset = 0,
    merch = false,
  ) {
    if (!photo) {
      photo = new T.WebGLRenderer({ alpha: true, antialias: true });
      photo.setSize(640, 640);
    }
    gallery.background = custom ? new T.Color("#fcf3f0") : null;
    const model = new T.Group();
    for (const part of parts) {
      const copy = part.clone();
      if (merch && part.material instanceof T.MeshStandardMaterial) {
        const material = part.material.clone();
        material.emissive.setHex(0);
        copy.material = material;
      }
      copy.position.sub(parts[0].position);
      copy.position.y -= h / 2;
      model.add(copy);
    }
    if (merch) {
      const center = new T.Box3()
        .setFromObject(model)
        .getCenter(new T.Vector3());
      for (const child of model.children) child.position.sub(center);
      model.rotation.y = [0, -0.61, 0.9][view];
    }
    model.position.x = offset;
    gallery.add(model);
    const size = Math.max(h, r * 2.15) * 0.69;
    const lens = new T.OrthographicCamera(-size, size, size, -size, 0.01, 12);
    const angle = merch
      ? [0.035, 0.25, 0.41][view]
      : custom
        ? h < 0.35
          ? 0.65
          : 0.27
        : [0.16, 0.83, 1.56][view];
    lens.position.set(0, 4 * Math.sin(angle), 4 * Math.cos(angle));
    lens.lookAt(0, 0, 0);
    photo.render(gallery, lens);
    const src = photo.domElement.toDataURL();
    gallery.remove(model);
    if (merch)
      model.children.forEach((child, i) => {
        if (child instanceof T.Mesh && child.material !== parts[i].material)
          child.material.dispose();
      });

    return src;
  }
  return {
    products,
    picture,
    preview,
    focusRoom(room?: Room) {
      pointer = undefined;
      highlight(room);
    },
    switchRoom(room: Room, whole = false) {
      pointer = undefined;
      if (room === currentRoom && overview === whole) return;
      if (opening && travel < 1) {
        opening.open(0);
        opening = undefined;
      }
      if (
        (overview || room === "bedroom" || currentRoom === "bedroom") &&
        !whole
      ) {
        yaw = 0;
        desired.azimuth = orbit.azimuth;
      }
      from = focus;
      fromY = floorY;
      fromZ = focusZ;
      fromLift = lift;
      travel = 0;
      overview = whole;
      currentRoom = room;
      if (reduced.matches) {
        opening = undefined;
        floorY = !whole && room === "bedroom" ? level : 0;
        focusZ = whole ? centerZ : depthOf[room];
        focus = whole ? centerX : layout[room];
        lift = Number(whole);
        travel = 1;
      }
      endDrag();
      highlight();
      canvas.style.cursor = "grab";
      active = spaces.get(room);
      elapsed = 0;
      if (!whole) {
        zoom = 1;
        pitch = 0;
      }
      dirty = true;
    },
    changeShirt(color: ShirtColor) {
      shirt?.change(color);
      refreshCloset();
    },
    enablePotteryShop(enabled: boolean) {
      potteryEnabled = enabled;
    },
    run(on: boolean) {
      playing = on;
      dirty = true;
    },
    setBrush(size: number) {
      brush = size;
      if (guide.visible) showBrush(guide.material.uniforms.center.value);
    },
    spin(enabled: boolean) {
      spinning = enabled;
    },
    edit(v: boolean) {
      endDrag();
      canvas.style.cursor = "grab";
      highlight();
      editing = v;
      pitch = 0;
      dirty = true;
    },
    change(d: Design) {
      update(d);
      dirty = true;
    },
    zoom(delta: number) {
      highlight();
      if (overview) {
        desired.zoom = T.MathUtils.clamp(desired.zoom + delta, 0.56, 1.6);
        return;
      }
      zoom = T.MathUtils.clamp(zoom + delta, 0.72, 1.34);
      dirty = true;
    },
    dispose() {
      disposed = true;
      canvas.removeEventListener("wheel", resizeBrush);
      window.removeEventListener("resize", resize);
      renderer.setAnimationLoop(null);
      scene.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
      for (const entry of doors) entry.dispose();
      shirt?.dispose();
      logo.dispose();
      shade.map?.dispose();
      sun.shadow.dispose();
      photo?.dispose();
      ceilings.dispose();
      renderer.dispose();
    },
  };
}
