import * as T from "three";
import type { Tools } from "./workshops";

export type ShirtColor = "cream" | "charcoal";

// Horizontal rings describe the drape from hem to shoulder.
function knit(rows: number[][], side = 1) {
  const positions: number[] = [],
    indices: number[] = [];
  const segments = 64;
  rows.forEach(([y, x, width, depth, dip = 0], row) => {
    for (let i = 0; i < segments; i++) {
      const angle = (i * 2 * Math.PI) / segments,
        c = Math.cos(angle),
        s = Math.sin(angle);
      const u = Math.sign(c) * Math.pow(Math.abs(c), 0.65);
      const folds = 0.012 * Math.sin(14 * u + y) * Math.max(0, 1 - y / 2);
      positions.push(
        side * x + width * u,
        y - dip * (1 - u * u),
        Math.sign(s) * Math.pow(Math.abs(s), 0.53) * (depth + folds),
      );
      if (row) {
        const a = (row - 1) * segments + i,
          b = (row - 1) * segments + ((i + 1) % segments);
        indices.push(a, a + segments, b, b, a + segments, b + segments);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function longSleeve(mesh: Tools["mesh"], refresh: () => void) {
  const loader = new T.TextureLoader();

  function piece(g: T.BufferGeometry, m: T.Material) {
    const part = mesh(g, m, -0.21, 1.42, -2.72);

    return part;
  }
  const fabric = new T.MeshStandardMaterial({
    roughness: 0.96,
    side: T.DoubleSide,
  });
  const rib = fabric.clone();
  piece(
    knit([
      [0.19, 0, 0.61, 0.123, 0.045],
      [0.29, 0, 0.606, 0.123, 0.044],
      [0.65, 0, 0.6, 0.119, 0.025],
      [1.46, 0, 0.59, 0.116],
      [1.85, 0, 0.62, 0.125],
      [2.22, 0, 0.765, 0.122],
      [2.31, 0, 0.73, 0.11],
      [2.51, 0, 0.265, 0.084, 0.104],
    ]),
    fabric,
  );
  piece(
    knit([
      [0.185, 0, 0.618, 0.13, 0.045],
      [0.245, 0, 0.618, 0.13, 0.045],
    ]),
    rib,
  );
  piece(
    knit([
      [2.48, 0, 0.315, 0.095, 0.125],
      [2.55, 0, 0.261, 0.086, 0.123],
    ]),
    rib,
  );
  for (const side of [-1, 1]) {
    piece(
      knit(
        [
          [0.18, 0.904, 0.12, 0.086],
          [0.25, 0.905, 0.14, 0.103],
          [0.51, 0.899, 0.148, 0.104],
          [1.13, 0.83, 0.152, 0.103],
          [1.68, 0.765, 0.169, 0.112],
          [2.09, 0.68, 0.183, 0.108],
          [2.27, 0.62, 0.153, 0.091],
          [2.344, 0.585, 0.052, 0.071],
        ],
        side,
      ),
      fabric,
    );
    piece(
      knit(
        [
          [0.01, 0.904, 0.112, 0.083],
          [0.2, 0.904, 0.12, 0.095],
        ],
        side,
      ),
      rib,
    );
  }
  const versions = (["cream", "charcoal"] as const).map((color) => {
    const dark = color === "charcoal";
    const texture = loader.load("/long-sleeve-" + color + ".jpg", refresh);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    const print = new T.PlaneGeometry(0.32, 0.082);
    const { uv } = print.attributes;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (365 + uv.getX(i) * 63) / 640,
        1 - (167 - uv.getY(i) * 16) / 640,
      );
    // Blend only the embroidery into the knit, leaving the fabric shading intact.
    const ink = new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    });
    ink.onBeforeCompile = (shader) => {
      shader.uniforms.darkFabric = { value: dark };
      shader.fragmentShader =
        "uniform bool darkFabric;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
        #include <map_fragment>
        float a = darkFabric ? smoothstep(.08,.32,diffuseColor.r) : 1.0-smoothstep(.26,.70,diffuseColor.g);
        diffuseColor = vec4(darkFabric ? vec3(.91,.53,.35) : vec3(.14,.026,.072),a);
      `,
        );
    };
    const patch = piece(print, ink);
    patch.castShadow = false;
    patch.position.add(new T.Vector3(0.31, 2.002, 0.13));
    return { color, texture, patch };
  });
  function change(color: ShirtColor) {
    fabric.color.set(color === "cream" ? "#efe5d9" : "#424348");
    rib.color.set(color === "cream" ? "#dcccb9" : "#333339");
    for (const v of versions) {
      v.patch.visible = v.color === color;
    }
  }
  change("cream");
  return {
    change,
    dispose: () => versions.forEach((v) => v.texture.dispose()),
  };
}
