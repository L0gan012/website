import * as T from "three";
import { layout, depthOf } from "./doors";

export const upperFloor = 6.5;
const centerX = 2.8,
  centerZ = 17;
export const landing = {
  x: centerX - layout.bedroom,
  z: centerZ - depthOf.bedroom,
  half: 1.4,
};

export function staircase() {
  const group = new T.Group();
  group.position.set(centerX, 0, centerZ);
  // Keep the space between treads clickable.
  const hitArea = new T.Mesh(
    new T.CylinderGeometry(1.29, 1.29, upperFloor + 1, 32),
    new T.MeshBasicMaterial({ visible: false }),
  );
  hitArea.position.y = (upperFloor + 1) / 2;
  group.add(hitArea);
  const wood = new T.MeshStandardMaterial({ color: "#ae6037" });
  const iron = new T.MeshStandardMaterial({ color: "#283333" });
  const brass = new T.MeshStandardMaterial({ color: "#e3a952" });
  function part(g: T.BufferGeometry, m: T.MeshStandardMaterial) {
    const obj = new T.Mesh(g, m);
    obj.castShadow = obj.receiveShadow = true;
    group.add(obj);
    return obj;
  }
  const post = (
    x: number,
    z: number,
    y: number,
    height: number,
    r: number,
    m = iron,
  ) => {
    const bar = part(new T.CylinderGeometry(r, r, height, 16), m);
    bar.position.set(x, y + height / 2, z);
  };
  post(0, 0, 0, upperFloor + 1, 0.105);
  post(0, 0, upperFloor + 1, 0.09, 0.136, brass);
  // Start and finish on the open side of the stairwell.
  const steps = 18,
    turn = (Math.PI * 2) / steps,
    rise = upperFloor / steps;
  const at = (i: number, r: number, y: number) => {
    const angle = Math.PI + i * turn;
    return new T.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
  };
  const line: T.Vector3[] = [];
  for (let j = 0; j < steps; j++) {
    const y = (j + 1) * rise;
    const tread = new T.Shape();
    tread.moveTo(0.09, 0);
    tread.lineTo(1.29, 0);
    tread.absarc(0, 0, 1.29, 0, turn + 0.018, false);
    tread.lineTo(0.09 * Math.cos(turn), 0.09 * Math.sin(turn));
    tread.closePath();
    const g = new T.ExtrudeGeometry(tread, {
      depth: 0.105,
      bevelSize: 0.014,
      bevelThickness: 0.012,
      bevelSegments: 2,
    });
    g.rotateX(-Math.PI / 2);
    const obj = part(g, wood);
    obj.rotation.y = -(Math.PI + (j + 1) * turn);
    obj.position.y = y - 0.117;
    const p = at(j + 0.5, 1.23, y);
    post(p.x, p.z, y, 1.02, 0.031);
    const rail = at(j + 0.5, 1.23, y + 1);
    line.push(rail);
  }
  part(
    new T.TubeGeometry(new T.CatmullRomCurve3(line), 96, 0.061, 10, false),
    brass,
  );
  // Guard the three closed sides of the upstairs opening.
  for (const side of [-1, 0, 1]) {
    const rail = part(new T.BoxGeometry(2.8, 0.09, 0.09), brass);
    rail.position.set(side ? 0 : 1.4, upperFloor + 1, side * 1.4);
    if (!side) rail.rotation.y = Math.PI / 2;
    for (let i = 0; i <= 6; i++) {
      const p = (i / 6 - 0.5) * 2.8;
      post(side ? p : 1.4, side * 1.4 || p, upperFloor, 1, 0.032);
    }
  }
  return {
    group,
    hover(on: boolean) {
      wood.emissive.setHex(on ? 0x653014 : 0);
      brass.emissive.setHex(on ? 0x946541 : 0);
    },
  };
}
