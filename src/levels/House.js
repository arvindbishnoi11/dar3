import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
export const rooms =
  `Generator|Pump hall|Workshop|Cold store|Service stairs|Equipment|Flood tunnel|Underground passage|Coal cellar|Kitchen|Dining room|Storage|Living room|Main staircase|Hidden passage|Garage|Main entrance|Enclosed yard|Study|Hallway|Bathroom|Master bedroom|Upper stairs|Nursery|Guest bedroom|Gallery|Balcony|Secret storage|Attic|Signal chamber|Archives|Loft stairs|Aerial room|Linen store|Rafters|Observatory`.split(
    "|",
  );
export const pos = (i) => [
  ((i % 3) - 1) * 8,
  Math.floor(i / 9) * 3.4,
  ((Math.floor(i / 3) % 3) - 1) * 8,
];
export const room = (p) =>
  p.z > 12
    ? 17
    : Math.round(p.y / 3.4) * 9 +
      4 +
      Math.round(p.x / 8) +
      3 * Math.round(p.z / 8);
export const gates = {};
export const scene = new T.Scene(),
  blocks = [],
  doors = [],
  spots = [],
  V = T.Vector3;
const geo = new T.BoxGeometry(),
  mats = {},
  parts = {},
  batch = {};
export function box(x, y, z, w, h, d, c, parent = scene) {
  let m = new T.Mesh(
    geo,
    typeof c === "object"
      ? c
      : (mats[c] ??= new T.MeshLambertMaterial({ color: c })),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
function fixed(...args) {
  let m = box(...args);
  scene.remove(m);
  m.updateMatrix();
  (batch[m.material.uuid] ??= { m, list: [] }).list.push(m.matrix);
}
export function spot(type, name, x, y, z, obj, extra = {}) {
  let a = { type, name, p: new V(x, y, z), obj, ...extra };
  spots.push(a);
  return a;
}
export function block(x, y, z, w, h, d, door) {
  blocks.push({ x, y, z, w: w / 2, h: h / 2, d: d / 2, door });
}
export function part(n, x, y, z, w, h, d, r = 0) {
  let m = parts[n].clone();
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.rotation.y = r;
  scene.add(m);
  return m;
}
async function kit() {
  let { scene: archive } = await new GLTFLoader().loadAsync("/house.bin");
  for (let m of archive.children) {
    m.geometry.computeVertexNormals();
    m.material = new T.MeshLambertMaterial({
      map: m.material.map,
      side: T.DoubleSide,
    });
    parts[m.name] = m;
  }
}
function surface(color, planks) {
  let c = document.createElement("canvas");
  c.width = c.height = 512;
  let g = c.getContext("2d");
  g.fillStyle = color;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 50000; i++) {
    g.fillStyle = Math.random() < 0.5 ? "#140f0922" : "#fff2";
    g.fillRect(
      Math.random() * 512,
      Math.random() * 512,
      planks ? 15 : 2,
      Math.random() * 3,
    );
  }
  for (let i = 0; i < 512; i += 32) {
    g.fillStyle = "#100e0b66";
    g.fillRect(0, i, 512, planks ? 2 : 0);
    g.fillRect(
      planks ? Math.random() * 512 : i,
      planks ? i : 0,
      2,
      planks ? 32 : 512,
    );
  }
  let map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshLambertMaterial({ map });
}
export const lane = (f) => (f % 2 ? -2 : 2);
export async function build() {
  await kit();
  let wood = surface("#70513c", true),
    walls = ["#596062", "#857664", "#69776d", "#685953"].map((c) => surface(c)),
    trim = 0x382821;
  const portrait = new T.MeshBasicMaterial({ color: 0xb3a28e });
  if (typeof Image !== "undefined") {
    portrait.map = new T.TextureLoader().load("/devotion.jpg");
    portrait.map.colorSpace = T.SRGBColorSpace;
  }
  const plaque = new T.MeshBasicMaterial({ color: 0xd5bb94 });
  if (typeof Image !== "undefined") {
    plaque.map = new T.TextureLoader().load("/plaque.jpg");
    plaque.map.colorSpace = T.SRGBColorSpace;
  }
  // Each bedding layer is a solid, not an overlay sharing a depth plane.
  const linen = surface("#c9bca5", false),
    quilt = surface("#785246", false);
  function cushion(w, h, d, mat) {
    const geometry = new RoundedBoxGeometry(
      w,
      h,
      d,
      2,
      Math.min(0.06, h * 0.45),
    );
    return (x, y, z) => {
      const mesh = new T.Mesh(geometry, mat);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    };
  }
  const mattress = cushion(1.61, 0.23, 1.96, linen),
    pillow = cushion(1.16, 0.16, 0.43, linen),
    cover = cushion(1.65, 0.09, 1.32, quilt);
  rooms.forEach((name, i) => {
    let [x, y, z] = pos(i),
      f = Math.floor(i / 9),
      mid = i % 9 === 4,
      out = [17, 26].includes(i);
    function floor(a, b, w, d, Y = y) {
      fixed(a, Y - 0.07, b, w, 0.14, d, wood);
    }
    if (mid && f) {
      let a = lane(f - 1);
      floor(0, -3.25, 8, 1.5);
      floor(0, 3.25, 8, 1.5);
      floor((a - 5) / 2, 0, a + 3, 5);
      floor((a + 5) / 2, 0, 3 - a, 5);
    } else floor(x, z, 8, 8);
    if (f === 3) floor(x, z, 8, 8, y + 3.4);
    if (mid) {
      for (let j of [f - 1, f])
        if (j >= 0 && j < 3) {
          let a = lane(j);
          for (let s of [-1, 1]) {
            fixed(a + s, y + 0.52, 0, 0.09, 1.04, 5, trim);
            if (j === f)
              for (let k = 0; k < 10; k++)
                fixed(
                  a + s,
                  y + 1.4 + 0.17 * k,
                  2.25 - 0.5 * k,
                  0.08,
                  1.6 + 0.34 * k,
                  0.09,
                  trim,
                );
            block(a + s, y + 1.6, 0, 0.1, 3.2, 5);
          }
          if (j === f) {
            for (let k = 0; k < 20; k++)
              fixed(
                a,
                y + 0.17 * k + 0.08,
                2.375 - k * 0.25,
                2,
                0.17,
                0.26,
                wood,
              );
            block(a, y + 1, -2.5, 2, 2, 0.08);
            fixed(a, y + 1.6, -2.5, 2, 3.2, 0.08, trim);
          } else {
            block(a, y + 1, 2.5, 2, 2, 0.08);
            fixed(a, y + 0.52, 2.5, 2, 1, 0.1, trim);
          }
        }
    }
    function wall(dx, dz, neighbor) {
      let X = x + 4 * dx,
        Z = z + 4 * dz;
      function slab(t, w, h, b, c) {
        fixed(
          X + t * dz,
          y + b + h / 2,
          Z + t * dx,
          dx ? 0.16 : w,
          h,
          dx ? w : 0.16,
          c,
        );
      }
      const exit = dz === 1 && (i === 6 || i === 16);
      let gap =
        exit || (neighbor != null && !(dx && (mid || neighbor % 9 === 4)));
      for (let s of gap ? [-1, 1] : [0]) {
        let t = s * 2.45,
          w = gap ? 3.1 : 8;
        slab(t, w, 2.46, 0.94, walls[f]);
        slab(t, w, 0.94, 0, wood);
        fixed(
          X + t * dz,
          y + 0.96,
          Z + t * dx,
          dx ? 0.22 : w,
          0.08,
          dx ? w : 0.22,
          trim,
        );
        block(
          X + t * dz,
          y + 1.7,
          Z + t * dx,
          dx ? 0.16 : w,
          3.4,
          dx ? w : 0.16,
        );
      }
      if (!gap) return;
      slab(0, 1.8, 1, 2.4, trim);
      for (let side of [-1, 1])
        fixed(
          X + side * 0.94 * dz,
          y + 1.18,
          Z + side * 0.94 * dx,
          dx ? 0.24 : 0.11,
          2.36,
          dx ? 0.11 : 0.24,
          trim,
        );
      fixed(X, y + 2.42, Z, dx ? 0.25 : 2, 0.12, dx ? 2 : 0.25, trim);
      if (exit) {
        block(X, y + 1.2, Z, 1.8, 2.4, 0.16);
        return;
      }
      let key = [i, neighbor].includes(18)
        ? "Study key"
        : [i, neighbor].includes(5)
          ? "Basement key"
          : [i, neighbor].includes(15)
            ? "Garage key"
            : [i, neighbor].includes(29)
              ? "Screwdriver"
              : null;
      if (
        key ||
        (!mid && neighbor % 9 !== 4 && (i % 3 === 0 || neighbor === 14))
      ) {
        let obj = part(
            "Door01",
            X,
            y + 1.2,
            Z,
            1.8,
            2.4,
            0.14,
            dx ? Math.PI / 2 : 0,
          ),
          a = spot(
            "door",
            key || (neighbor === 14 ? "Loose panel" : "Door"),
            X,
            y + 1.2,
            Z,
            obj,
            { key, id: doors.length },
          );
        if (neighbor === 14) {
          scene.remove(obj);
          a.obj = box(
            X,
            y + 1.2,
            Z,
            dx ? 0.16 : 1.8,
            2.4,
            dx ? 1.8 : 0.16,
            wood,
          );
        }
        doors.push(a);
        block(X, y + 1.2, Z, dx ? 0.15 : 1.8, 2.4, dx ? 1.8 : 0.15, a);
      }
    }
    wall(1, 0, i % 3 < 2 ? i + 1 : null);
    wall(0, 1, i === 17 ? 36 : i % 9 < 6 ? i + 3 : null);
    if (i % 3 === 0) wall(-1, 0);
    if (i % 9 < 3) wall(0, -1);
    if ([21, 18, 16, 10].includes(i))
      fixed(x, y + 2.87, z - 3.855, 1.63, 0.25, 0.05, plaque);
    if (mid) return;
    if ([9, 12, 16, 18, 21, 23, 24, 25].includes(i)) {
      fixed(x - 2.1, y + 1.99, z - 3.83, 1.18, 1.57, 0.1, 0x704624);
      fixed(x - 2.1, y + 1.99, z - 3.765, 1.04, 1.43, 0.04, portrait);
    }
    fixed(x, y + 3.03, z, 0.04, 0.55, 0.04, trim);
    fixed(
      x,
      y + 2.78,
      z,
      0.44,
      0.14,
      0.44,
      new T.MeshBasicMaterial({ color: f === 0 ? 0x8ba6aa : 0xdfb284 }),
    );
    function prop(n, a, b, w, h, d) {
      block(x + a, y + h / 2, z + b, w, h, d);
      return part(n, x + a, y + h / 2, z + b, w, h, d);
    }
    if (i === 17) {
      floor(8, 15, 8, 6);
      for (let [a, b, w, d] of [
        [4, 15, 0.2, 6],
        [12, 15, 0.2, 6],
        [5, 18, 2, 0.2],
        [11, 18, 2, 0.2],
      ]) {
        fixed(a, y + 1.3, b, w, 2.6, d, w === 8 ? trim : walls[0]);
        block(a, y + 1.3, b, w, 2.6, d);
      }
      gates.Vehicle = new T.Group();
      scene.add(gates.Vehicle);
      gates.Vehicle.position.set(8, y + 1.5, 17.74);
      block(8, y + 1.5, 17.74, 4, 3, 0.15);
      for (let k = -5; k <= 5; k++)
        box(k * 0.39, 0, 0, 0.12, 3, 0.14, 0x171b1d, gates.Vehicle);
      for (let h of [-1, 1]) box(0, h, 0, 4, 0.13, 0.16, trim, gates.Vehicle);
      for (let a of [5, 11]) {
        fixed(a, y + 2, 16, 0.47, 4, 0.48, trim);
        block(a, y + 2, 16, 0.47, 4, 0.48);
        for (let j = 0; j < 3; j++)
          fixed(a, y + 4 + j, 16, 3 - j, 0.97, 3 - j, 0x162920);
      }
    }
    if (i === 26) {
      for (let k = 0; k < 9; k++)
        fixed(x - 3.6 + k * 0.9, y + 1.42, z + 3.66, 0.06, 2.84, 0.06, trim);
      fixed(
        x,
        y + 1.35,
        z + 3.77,
        7.95,
        2.7,
        0.08,
        new T.MeshBasicMaterial({ color: 0x274458 }),
      );
      for (let k = 0; k < 4; k++)
        prop("pot", 2.7, -2.7 + k * 0.72, 0.64, 0.8, 0.64);
    }
    if (i === 9) {
      prop("cupboard", 2.6, -2.4, 1.8, 1, 0.85);
      part("tap", x + 2.6, y + 1.25, z - 2.4, 0.3, 0.5, 0.28);
    }
    if (i === 10 || i === 12) {
      prop("desk", 2.25, -2, 1.9, 0.87, 1.3);
      spot(
        "break",
        "Shatter vase",
        x + 2.25,
        y + 1.19,
        z - 2,
        part("vase", x + 2.25, y + 1.19, z - 2, 0.34, 0.64, 0.34),
      );
      prop("chair", 2.25, -0.88, 0.6, 1.1, 0.6);
    }
    if (i === 20) {
      prop("cupboard", 2.6, -3.2, 1.7, 0.92, 1);
      part("mirror", x + 2.6, y + 1.77, z - 3.72, 1.36, 1.45, 0.1);
      part("tap", x + 2.6, y + 1.13, z - 3.2, 0.22, 0.42, 0.22);
    }
    if (i === 18 || i === 27 || i === 30 || i === 11)
      for (let a of [1.5, 2.85])
        prop(i === 18 ? "chest" : "crate", a, -2.8, 1.25, 1.8, 0.92);
    if (!out) {
      part("carpet0" + (1 + (i % 4)), x, y + 0.016, z, 3, 0.01, 4);
      let bed = /bedroom|Nursery/.test(name),
        a = x - 2.6,
        b = z + 2.6;
      block(a, y + 0.5, b, 1.65, 1, 2);
      if (bed) {
        for (const side of [-1, 1])
          for (const end of [-1, 1])
            fixed(
              a + side * 0.72,
              y + 0.22,
              b + end * 0.88,
              0.13,
              0.44,
              0.13,
              trim,
            );
        fixed(a, y + 0.48, b, 1.64, 0.08, 2, trim);
        mattress(a, y + 0.635, b);
        pillow(a, y + 0.83, b + 0.69);
        cover(a, y + 0.795, b - 0.34).name = "bedspread";
        fixed(a, y + 0.865, b + 0.22, 1.57, 0.05, 0.125, 0x976e58);
      } else {
        part("chest", a, y + 1.12, b, 1.65, 2.24, 2).userData.wardrobe = true;
        block(a, y + 1.6, b, 1.65, 1.2, 2);
      }
      spot("hide", bed ? "Under bed" : "Wardrobe", a, y + 0.85, b, null, {
        bed,
      });
      prop(
        i === 9 ? "cupboard" : f === 0 ? "drum" : i % 2 ? "chair" : "crate",
        2.7,
        2.6,
        1.25,
        1.3,
        1.2,
      );
    }
    if (i !== 15) {
      prop("desk", -2.35, -2.65, 2, 0.84, 1.25);
      fixed(x - 2.35, y + 0.87, z - 2.65, 2.04, 0.06, 1.27, trim);
      part("lamp", x - 3, y + 1.21, z - 2.65, 0.36, 0.62, 0.36);
    }
    if (f === 0) part("pipe", x + 3.65, y + 2.7, z, 0.25, 0.25, 7);
    else if (i % 9 < 3) {
      part("Window009", x, y + 1.85, z - 3.83, 2.4, 1.95, 0.18);
      fixed(
        x,
        y + 1.85,
        z - 3.9,
        2.2,
        1.8,
        0.02,
        new T.MeshBasicMaterial({ color: 0x537482 }),
      );
    }
  });
  for (let { m, list } of Object.values(batch)) {
    let inst = new T.InstancedMesh(geo, m.material, list.length);
    list.forEach((a, i) => inst.setMatrixAt(i, a));
    scene.add(inst);
  }
  block(-8, 4.1, 8, 2, 1.4, 4);
  box(-8, 4.03, 8, 2, 0.72, 4, 0x633529);
  box(-8, 4.65, 8, 1.85, 0.65, 2, 0x273339);
  for (let s of [-1, 1])
    for (let t of [-1, 1])
      part("tire", -8 + s, 3.82, 8 + t * 1.36, 0.32, 0.8, 0.8);
}
