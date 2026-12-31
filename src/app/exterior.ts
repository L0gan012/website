import * as T from "three";
import { layout, depthOf } from "./doors";
import type { Room } from "./workshops";

export function exterior(scene: T.Scene) {
  const shell = new T.Group();
  scene.add(shell);
  const cube = new T.BoxGeometry(1, 1, 1);
  const ivory = "#f1d5a1",
    cedar = "#ae582c",
    teak = "#743a24",
    steel = "#26383a",
    bronze = "#44362c",
    stone = "#bc9165",
    aqua = "#277f76";
  const glass = "#a9dedf";
  const colors = [cedar, "#ca753c", "#b86637", "#99532e"];
  function section() {
    const group = new T.Group();
    shell.add(group);
    const mats = new Map<string, T.MeshStandardMaterial>();
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
      light = 0,
    ) {
      const key = color + light;
      let m = mats.get(key);
      if (!m) {
        m = new T.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: light || 0.16,
          roughness: 0.78,
        });
        if (color === glass) {
          m.transparent = true;
          m.depthWrite = false;
          m.opacity = 0.18;
          m.roughness = 0.12;
          m.userData.glass = true;
        }
        mats.set(key, m);
      }
      const part = new T.Mesh(cube, m);
      part.position.set(x, y, z);
      part.scale.set(w, h, d);
      part.layers.set(1);
      group.add(part);
      return part;
    }
    // Resolve the nearest surface before blending the shell. Otherwise the
    // transparent pass sorts entire panels by center, exposing hidden layers.
    const depthPass = new T.Group();
    function prepareFade() {
      const depth = new T.MeshBasicMaterial({
        transparent: true,
        colorWrite: false,
        depthWrite: true,
      });
      for (const part of group.children) {
        if (!(part instanceof T.Mesh)) continue;
        if (part.material.userData.glass) {
          part.renderOrder = 3;
          continue;
        }
        const mask = new T.Mesh(part.geometry, depth);
        mask.position.copy(part.position);
        mask.quaternion.copy(part.quaternion);
        mask.scale.copy(part.scale);
        mask.layers.set(1);
        mask.raycast = () => {};
        mask.renderOrder = 1;
        depthPass.add(mask);
        part.renderOrder = 2;
      }
      depthPass.visible = false;
      group.add(depthPass);
    }
    let opacity = 1;
    function fade(goal: number, dt: number, instant: boolean) {
      const prev = opacity;
      opacity = instant ? goal : T.MathUtils.damp(prev, goal, 13, dt);
      if (Math.abs(goal - opacity) < 0.006) opacity = goal;
      group.visible = opacity > 0;
      depthPass.visible = opacity > 0 && opacity < 1;
      if (prev !== opacity)
        for (const m of mats.values()) {
          const translucent = opacity < 1 || !!m.userData.glass;
          if (m.transparent !== translucent) {
            m.transparent = translucent;
            m.depthWrite = !translucent;
            m.needsUpdate = true;
          }
          m.opacity = opacity * (m.userData.glass ? 0.18 : 1);
        }
      return opacity !== goal;
    }
    return { group, box, fade, prepareFade };
  }
  const ground = section(),
    upper = section(),
    shedRoof = section();
  const b = ground.box,
    u = upper.box;
  type Box = typeof b;
  // Face coordinates run left to right when viewed from outside.
  function wall(
    box: Box,
    cx: number,
    cz: number,
    w: number,
    d: number,
    i: number,
    openings: number[][],
  ) {
    const angle = (i * Math.PI) / 2,
      s = Math.sin(angle),
      c = Math.cos(angle);
    function panel(
      x: number,
      y: number,
      offset: number,
      width: number,
      height: number,
      thickness: number,
      color: string,
      light = 0,
      index = 0,
    ): void {
      // Split every layer of the facade, including individual cedar boards.
      if (offset < 0.31)
        for (let k = index; k < openings.length; k++) {
          const [px, py, pw, ph] = openings[k];
          const x0 = x - width / 2,
            x1 = x + width / 2,
            y0 = y - height / 2,
            y1 = y + height / 2;
          const l = Math.max(x0, px - pw / 2),
            r = Math.min(x1, px + pw / 2),
            b = Math.max(y0, py - ph / 2),
            t = Math.min(y1, py + ph / 2);
          if (r - l < 0.001 || t - b < 0.001) continue;
          const piece = (a: number, b: number, c: number, d: number) => {
            if (c - a > 0.001 && d - b > 0.001)
              panel(
                (a + c) / 2,
                (b + d) / 2,
                offset,
                c - a,
                d - b,
                thickness,
                color,
                light,
                k + 1,
              );
          };
          piece(x0, y0, l, y1);
          piece(r, y0, x1, y1);
          piece(l, y0, r, b);
          piece(l, t, r, y1);
          return;
        }
      const z = (i % 2 ? w : d) / 2 + offset;
      const m = box(
        cx + c * x + s * z,
        y,
        cz - s * x + c * z,
        width,
        height,
        thickness,
        color,
        light,
      );
      m.rotation.y = angle;
    }
    return panel;
  }
  type Face = ReturnType<typeof wall>;
  function windows(
    f: Face,
    x: number,
    y: number,
    width: number,
    h: number,
    n: number,
  ) {
    f(x, y, 0.315, width, h, 0.023, glass);
    for (let i = 0; i <= n; i++)
      f(x - width / 2 + (i * width) / n, y, 0.34, 0.094, h + 0.17, 0.16, steel);
    for (const dy of [-h / 2, h * 0.32, h / 2])
      f(x, y + dy, 0.34, width + 0.12, 0.09, 0.16, steel);
    f(x, y - h / 2 - 0.13, 0.28, width + 0.52, 0.15, 0.42, ivory);
  }
  function door(f: Face, x: number) {
    f(x, 2.31, 0.19, 3.07, 4.62, 0.26, steel);
    f(x, 2.22, 0.34, 2.75, 4.42, 0.1, aqua);
    for (let i = 0; i < 4; i++)
      f(x - 0.24, 1.56 + i * 0.72, 0.41, 1.64, 0.43, 0.05, "#ffd17f", 0.97);
    f(x + 1.05, 2.03, 0.48, 0.1, 0.94, 0.14, ivory);
  }
  function cladding(
    f: Face,
    x: number,
    y: number,
    w: number,
    h: number,
    n: number,
  ) {
    for (let k = 0; k < n; k++)
      f(
        x - w / 2 + ((k + 0.5) * w) / n,
        y,
        0.08,
        w / n - 0.028,
        h,
        0.12,
        colors[k % 4],
      );
  }
  // Continuous lower walls remain opaque when the upper floor lifts away.
  for (let i = 0; i < 4; i++) {
    const panes =
      i === 0
        ? [
            [8.38, 2.98, 6.03, 3.82, 4],
            ...Array.from({ length: 5 }, (_, k) => [
              -10.38 + k * 2.04,
              4.13,
              1.82,
              0.55,
              1,
            ]),
          ]
        : i === 2
          ? [[10.3, 3.25, 3.3, 2.6, 3]]
          : [
              [-4.8, 3.1, 6, 3.3, 3],
              [4.8, 3.1, 6, 3.3, 3],
            ];
    const f = wall(b, -6.3, 20.3, 25.2, 19.2, i, panes),
      w = i % 2 ? 19.2 : 25.2;
    f(0, 2.8, 0.01, w, 6, 0.11, ivory);
    f(0, 0.22, 0.09, w, 0.46, 0.17, stone);
    f(0, 5.6, 0.14, w, 0.35, 0.3, bronze);
    if (i === 0) {
      f(-6.3, 2.51, 0.14, 10.96, 5.02, 0.22, steel);
      for (let k = 0; k < 12; k++)
        f(
          -6.3,
          0.23 + k * 0.41,
          0.28,
          10.54,
          0.375,
          0.14,
          colors[Math.floor(k / 3) % 4],
        );
      cladding(f, 2.21, 2.77, 5.36, 5.46, 19);
      door(f, 2.86);

      for (let k = 0; k < 7; k++)
        f(-0.19 + 0.29 * k, 2.61, 0.53, 0.135, 5.22, 0.65, teak);
      f(3.01, 5.11, 1.15, 6.95, 0.22, 2.54, steel);
      f(3.01, 4.92, 1.14, 6.87, 0.14, 2.48, cedar);
      for (const x of [0.21, 5.85]) f(x, 2.47, 2.18, 0.18, 4.95, 0.18, steel);
      f(3.06, 0.13, 1.32, 5.67, 0.31, 2.66, stone);
      f(3.06, -0.02, 2.74, 6.13, 0.22, 0.65, ivory);
    } else if (i === 2) {
      cladding(f, -6.3, 2.69, 12.4, 5.4, 34);
      door(f, -6.3);
    } else {
      cladding(f, 0, 2.76, 5.2, 5.47, 17);
    }
    for (const [x, y, w, h, n] of panes) windows(f, x, y, w, h, n);
  }
  // Low masonry planters with alternating clusters of sword leaves.
  function planter(x: number, z: number, count: number, side: boolean) {
    const length = count * 1.05;
    b(x, 0.35, z, side ? 1 : length, 0.85, side ? length : 1, stone);
    b(
      x,
      0.78,
      z,
      side ? 0.84 : length - 0.14,
      0.06,
      side ? length - 0.14 : 0.84,
      teak,
    );
    for (let i = 0; i < count; i++) {
      const shift = (i - (count - 1) / 2) * 1.05;
      for (let j = -1; j <= 1; j++) {
        const leaf = b(
          x + (side ? 0 : shift) + j * 0.16,
          1.1,
          z + (side ? shift : 0),
          0.22,
          0.95 + 0.24 * Math.cos(i * 3 + j),
          0.35,
          ["#617337", "#37745a", "#98a44a"][j + 1],
        );
        leaf.rotation.z = -j * 0.52;
        leaf.rotation.x = 0.41 * Math.sin(i + j);
      }
    }
  }
  planter(2.74, 30.75, 5, false);
  planter(6.97, 20.3, 14, true);
  for (const z of [14.8, 25.8]) {
    b(6.62, 2.87, z, 0.48, 1.54, 0.33, bronze);
    b(6.91, 2.87, z, 0.29, 1.21, 0.29, "#ffcf74", 1.35);
  }
  // Set-back second story, ribbon windows, and a masonry chimney.
  u(-6.3, 5.95, 20.3, 26.75, 0.34, 20.72, teak);
  u(-6.3, 6.26, 20.3, 26.88, 0.3, 20.84, steel);
  u(-6.3, 6.45, 20.3, 26.48, 0.11, 20.44, "#52605a");
  const cx = -3.7,
    cz = 19.1;
  // Interior partitions and a long low walnut credenza behind the ribbon windows.
  u(cx, 8.52, cz - 1.8, 17.5, 4.08, 0.13, ivory);
  u(cx + 1, 8.52, cz + 2.7, 0.14, 4.08, 8.95, teak);
  u(cx - 3, 7.31, cz, 6.4, 1.61, 1.1, cedar);
  for (let j = 0; j < 4; j++) {
    u(cx - 5.35 + j * 1.56, 7.3, cz + 0.58, 1.49, 1.37, 0.09, teak);
    u(cx - 5.35 + j * 1.56, 7.65, cz + 0.66, 0.37, 0.06, 0.09, ivory);
  }
  for (const x of [-8, 1.5]) {
    u(x, 10.08, 22, 0.055, 1.33, 0.055, bronze);
    u(x, 9.37, 22, 1.17, 0.63, 1.17, "#ffce85", 1);
  }
  for (let i = 0; i < 4; i++) {
    const w = i % 2 ? 14.6 : 17.7,
      f = wall(u, cx, cz, 17.7, 14.6, i, [[-0.52, 9.19, w - 3.72, 2.23]]);
    f(0, 7.15, 0.11, w, 1.42, 0.22, ivory);
    cladding(f, 0, 9.22, w, 2.86, Math.round(w * 2.3));
    windows(f, -0.52, 9.19, w - 3.72, 2.23, i % 2 ? 6 : 8);
    f(0, 10.62, 0.17, w + 0.32, 0.25, 0.38, steel);
  }
  function roof(
    box: Box,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    slope: number,
  ) {
    function course(h: number, th: number, color: string, extra = 0) {
      box(x, y + h, z, w + extra, th, d + extra, color).rotation.z = slope;
    }
    course(0, 0.28, cedar);
    course(0.26, 0.32, steel, 0.13);
    course(0.46, 0.12, "#62877a");
    for (let j = 1; j < 14; j++)
      box(
        x,
        y + 0.54,
        z - d / 2 + (j * d) / 14,
        w,
        0.048,
        0.065,
        "#395c52",
      ).rotation.z = slope;
    for (const side of [-1, 1])
      box(x, y + 0.28, z + (side * d) / 2, w, 0.18, 0.14, ivory).rotation.z =
        slope;
  }
  // Extrude the full butterfly section so both wings share a watertight valley.
  const valley = cx - 2.05;
  const slope = 0.138;
  function profile(
    points: number[][],
    depth: number,
    z: number,
    color: string,
  ) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const panel: T.Mesh = u(valley, 0, z - depth / 2, 1, 1, 1, color);
    panel.geometry = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
    });
  }
  function skin(
    bottom: number,
    top: number,
    depth: number,
    z: number,
    color: string,
  ) {
    const left = -8.3,
      right = 12.4;
    const y = (x: number, h: number) => 10.83 + Math.abs(x) * slope + h;
    profile(
      [
        [left, y(left, bottom)],
        [0, y(0, bottom)],
        [right, y(right, bottom)],
        [right, y(right, top)],
        [0, y(0, top)],
        [left, y(left, top)],
      ],
      depth,
      z,
      color,
    );
  }
  profile(
    [
      [-6.8, 10.52],
      [10.9, 10.52],
      [10.9, 10.72 + 10.9 * slope],
      [0, 10.72],
      [-6.8, 10.72 + 6.8 * slope],
    ],
    14.6,
    cz,
    bronze,
  );
  skin(-0.14, 0.12, 17.02, cz, cedar);
  skin(0.12, 0.37, 17.06, cz, steel);
  skin(0.37, 0.51, 17.08, cz, "#415959");
  for (let i = 1; i < 14; i++)
    skin(0.51, 0.56, 0.072, cz - 8.54 + (i * 17.08) / 14, "#263f42");
  for (const side of [-1, 1]) skin(0.16, 0.29, 0.055, cz + side * 8.55, ivory);
  for (let k = 0; k < 18; k++)
    u(
      -10.77,
      6.66 + k * 0.45,
      23.9,
      2.31,
      0.428,
      2.03,
      [stone, "#aa7551", "#cd9665"][k % 3],
    );
  u(-10.77, 14.66, 23.9, 2.55, 0.27, 2.25, steel);
  // Garden studio has its own entrance and removable roof.
  for (let i = 0; i < 4; i++) {
    const panes =
      i === 0
        ? [
            [-3.94, 3.17, 3.22, 2.69, 2],
            [3.94, 3.17, 3.22, 2.69, 2],
          ]
        : i === 2
          ? [[3.91, 2.97, 3.35, 3.86, 3]]
          : [[0, 3.1, 6, 3.3, 3]];
    const f = wall(b, 0, 0.5, 12.6, 9.6, i, panes);
    f(0, 2.8, 0.01, i % 2 ? 9.6 : 12.6, 6, 0.12, teak);
    cladding(f, 0, 2.86, i % 2 ? 9.6 : 12.6, 5.73, i % 2 ? 23 : 31);
    if (!i) door(f, 0);
    for (const [x, y, w, h, n] of panes) windows(f, x, y, w, h, n);
  }
  roof(shedRoof.box, 0, 6.29, 0.5, 14.09, 11.04, -0.068);
  shedRoof.box(0, 5.95, 0.5, 12.62, 0.49, 9.61, bronze);
  upper.prepareFade();
  shedRoof.prepareFade();
  const highlight = new T.Group();
  scene.add(highlight);
  const gold = new T.MeshBasicMaterial({
    color: "#f4b191",
    transparent: true,
    opacity: 0.97,
    depthTest: false,
    depthWrite: false,
  });
  const wash = gold.clone();
  wash.opacity = 0.17;
  function tile(x: number, z: number, w: number, d: number, m = gold) {
    const part = new T.Mesh(new T.PlaneGeometry(w, d), m);
    part.position.set(x, 0, z);
    part.layers.set(1);
    highlight.add(part);
    part.rotation.x = -Math.PI / 2;
    part.renderOrder = m === wash ? 10 : 11;
  }
  tile(0, 0, 12.5, 9.5, wash);
  for (const side of [-1, 1]) {
    tile(0, side * 4.74, 12.55, 0.13);
    tile(side * 6.21, 0, 0.13, 9.58);
  }
  const ray = new T.Raycaster();
  ray.layers.set(1);
  return {
    over(source: T.Ray) {
      ray.ray.copy(source);
      const part = ray.intersectObject(shell, true)[0]?.object;
      if (!part) return;
      return part.parent === shedRoof.group ||
        (part.parent === ground.group && part.position.z < 7)
        ? ("shedRoof" as const)
        : ("houseRoof" as const);
    },
    update(
      lift: number,
      room: Room | undefined,
      hover: "houseRoof" | "shedRoof" | undefined,
      dt: number,
      instant: boolean,
    ) {
      shell.visible = lift > 0.42;
      const shed = room === "pottery" || hover === "shedRoof";
      const main = (!!room && room !== "pottery") || hover === "houseRoof";
      const alpha = T.MathUtils.smoothstep(lift, 0.57, 1);
      const moving = upper.fade(main ? 0 : alpha, dt, instant);
      const other = shedRoof.fade(shed ? 0 : alpha, dt, instant);
      highlight.visible = !!room;
      if (room) highlight.position.set(layout[room], 0.13, depthOf[room] + 0.5);
      return moving || other;
    },
  };
}
