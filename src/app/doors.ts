import * as T from "three";
import type { Room } from "./workshops";

export const layout = {
  bedroom: -1.4,
  wood: -12.6,
  lounge: 0,
  lab: 0,
  kitchen: -12.6,
  pottery: 0,
};
export const depthOf = {
  bedroom: 16.2,
  pottery: 0,
  wood: 24.6,
  lab: 24.6,
  kitchen: 15,
  lounge: 15,
};
export const order = ["wood", "kitchen", "lounge", "lab", "pottery"] as const;
export const paths: Record<Room, [Room | null, Room | null]> = {
  bedroom: ["lounge", null],
  pottery: [null, "lounge"],
  wood: [null, "kitchen"],
  kitchen: ["wood", "lounge"],
  lab: ["lounge", null],
  lounge: ["kitchen", "lab"],
};
export const signs = {
  bedroom: "Bedroom",
  lounge: "Living room",
  kitchen: "Kitchen",
  pottery: "Pottery shed",
  wood: "Garage",
  lab: "Office",
};

export function signFont() {
  const family = getComputedStyle(document.documentElement).getPropertyValue(
    "--noodlin-font-heading",
  );
  return "600 54px " + (family.trim() || "sans-serif");
}

export function door(side: number, destination: Room) {
  const group = new T.Group();
  group.position.set(side * 6.18, 0, 0.6);
  group.rotation.y = (-side * Math.PI) / 2;
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) {
    const part = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color }),
    );
    part.position.set(x, y, z);
    part.receiveShadow = true;
    group.add(part);
    return part;
  }
  const hinge = new T.Group();
  hinge.position.set(-1.12, 0, 0);
  group.add(hinge);
  const finish = destination === "pottery" ? "#9a492d" : "#24635e";
  const leaf = panel(0, 0.963, 0, 2.23, 1.926, 0.12, finish);
  for (const x of [-1.0175, 1.0175])
    panel(x, 2.79, 0, 0.195, 1.73, 0.12, finish);
  panel(0, 3.775, 0, 2.23, 0.25, 0.12, finish);
  const inset = panel(0, 0.94, 0.075, 1.83, 1.45, 0.055, "#153d3a");
  panel(0, 0.94, 0.11, 1.67, 1.28, 0.04, finish);
  const glass = panel(0, 2.79, 0.073, 1.84, 1.73, 0.025, "#c0e2dd");
  glass.material.transparent = true;
  glass.material.depthWrite = false;
  glass.material.opacity = 0.14;
  glass.material.roughness = 0.17;
  panel(0, 2.79, 0.12, 0.085, 1.76, 0.065, finish);
  panel(0, 2.79, 0.12, 1.86, 0.085, 0.065, finish);
  panel(0.84, 1.75, 0.15, 0.21, 0.33, 0.1, "#6a401a");
  panel(0.72, 1.78, 0.24, 0.36, 0.083, 0.1, "#ffbf55");
  for (const part of group.children.slice(1)) {
    part.position.x += 1.12;
    hinge.add(part);
  }
  for (const x of [-1.21, 1.21]) panel(x, 2, 0, 0.18, 4, 0.2, "#794529");
  const slab = panel(0, 4, 0, 2.78, 0.68, 0.22, "#69344d");
  panel(0, 4.35, 0, 2.94, 0.1, 0.28, "#f4b191");
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 120;
  const ctx = canvas.getContext("2d")!;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const plaque = new T.Mesh(
    new T.PlaneGeometry(1.9, 0.445),
    new T.MeshBasicMaterial({ map }),
  );
  plaque.position.set(0, 4, 0.16);
  group.add(plaque);
  return {
    group,
    destination,
    open(amount: number) {
      hinge.rotation.y = -amount * 1.27;
    },
    dispose: () => map.dispose(),
    hover(on: boolean) {
      leaf.material.emissive.setHex(on ? 0x285345 : 0);
      inset.material.emissive.setHex(on ? 0x285345 : 0);
      slab.material.emissive.setHex(on ? 0x34554b : 0);
    },
    label(room: Room) {
      ctx.fillStyle = "#69344d";
      ctx.fillRect(0, 0, 512, 120);
      ctx.strokeStyle = "#f4b191";
      ctx.lineWidth = 4;
      ctx.strokeRect(7, 7, 498, 106);
      ctx.fillStyle = "#fcf3f0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = signFont();
      ctx.fillText(signs[room], 256, 60, 450);
      map.needsUpdate = true;
    },
  };
}
