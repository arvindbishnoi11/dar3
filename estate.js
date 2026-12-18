"use strict";
const levels = [
  [
    "Turbines",
    "Pump room",
    "Cistern",
    "Cold store",
    "Cellar hall",
    "Workshop",
    "Crypt",
    "Lower stairs",
    "Outflow",
  ],
  [
    "Laundry",
    "Isolation",
    "Records",
    "Surgery",
    "Great hall",
    "Pharmacy",
    "Chapel",
    "Reception",
    "Office",
  ],
  [
    "Master suite",
    "Library",
    "Children’s room",
    "Dining hall",
    "Gallery",
    "Kitchen",
    "Guest room",
    "Upper stairs",
    "Observatory",
  ],
];
const floors = ["B1 · Cellar", "G · Manor", "1F · Residence"];
const mapState = [];
let floor = 1,
  routeId = 0,
  bag = {},
  escapedBy = "",
  miraDelay = 0;
const houseMeshes = {},
  materials = {},
  hotspots = [];
function part(parent, name, x, y, z, w, h, d, rot = 0) {
  const ref = houseMeshes[name];
  const el = mesh(ref.g, ref.m, x, y, z, parent);
  el.scale.set(w, h, d);
  el.rotation.y = rot;
  return el;
}
async function readKit() {
  let chunks = await Promise.all(
    Array.from({ length: houseData.parts }, async (_, i) => {
      let r = await fetch("media/house" + i + ".bin");
      if (!r.ok) throw Error("Missing house pack");
      return r.arrayBuffer();
    }),
  );
  let data = await new Blob(chunks).arrayBuffer();
  const texture = async (url) => {
    const t = await tex.loadAsync(url);
    t.flipY = false;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 2;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return mat(0xece6da, { map: t, side: T.DoubleSide });
  };
  await Promise.all(
    Object.entries(houseData.maps).map(async ([name, [start, size]]) => {
      let url = URL.createObjectURL(
        new Blob([data.slice(start, start + size)], { type: "image/jpeg" }),
      );
      materials[name] = await texture(url);
      URL.revokeObjectURL(url);
    }),
  );
  materials.kit = await texture(atlas);
  const [normalMap, metalnessMap, roughnessMap, alphaMap, aoMap] =
    await Promise.all(
      ["Normal", "Metallic", "Roughness", "Opacity", "ground_ao_texture"].map(
        async (n) => {
          const t = await tex.loadAsync("media/" + n + ".jpg");
          t.flipY = false;
          return t;
        },
      ),
    );
  Object.assign(materials.kit, {
    normalMap,
    metalnessMap,
    roughnessMap,
    alphaMap,
    metalness: 0.55,
    alphaTest: 0.3,
  });
  materials.kit.normalScale.set(0.58, -0.58);
  aoMap.channel = 0;
  Object.assign(materials.surface1, { aoMap, aoMapIntensity: 0.38 });
  for (let [name, [offset, count, n, material]] of Object.entries(
    houseData.meshes,
  )) {
    let g = new T.BufferGeometry();
    let buf = new T.InterleavedBuffer(
      new Float32Array(data, offset, count * 5),
      5,
    );
    g.setAttribute("position", new T.InterleavedBufferAttribute(buf, 3, 0));
    g.setAttribute("uv", new T.InterleavedBufferAttribute(buf, 2, 3));
    g.setIndex(
      new T.BufferAttribute(new Uint16Array(data, offset + count * 20, n), 1),
    );
    g.computeVertexNormals();
    houseMeshes[name] = { g, m: materials[material] };
  }
}
function plaque(parent, text, x, y, z, rot = 0, w = 1.9) {
  let o = sign(text, x, y, z, rot, w, 0.33, "#211c19", "#f1d9ab");
  parent.add(o);
  return o;
}
function obstacle(f, x, z, w, d) {
  f.blocks.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
}
function spot(f, type, x, y, z, label, obj = null, prop = {}) {
  let a = { type, x, y, z, label, obj, ...prop };
  f.things.push(a);
  return a;
}
function portal(f, x, z, side) {
  const pivot = group(x, 0, z - 0.84, f.root);
  part(
    pivot,
    side > 0 ? "door03" : "Door01",
    0,
    1.2,
    0.84,
    1.68,
    2.4,
    0.1,
    pi / 2,
  );
  for (const a of [-1, 1])
    oval(pivot, a * 0.09, 1.12, 1.53, 0.065, 0.065, 0.065, gold);
  f.gates.push(
    spot(f, "door", x, 1.3, z, "Open door", pivot, { open: false, amount: 0 }),
  );
}
function cupboard(f, x, z) {
  const a = box(x, 1.15, z, 1.2, 2.3, 0.72, wood, f.root);
  for (let s of [-1, 1]) {
    part(f.root, "door02", x + s * 0.28, 1.14, z + 0.4, 0.54, 2.19, 0.09);
    oval(f.root, x + s * 0.08, 1.12, z + 0.5, 0.028, 0.065, 0.03, gold);
  }
  obstacle(f, x, z, 1.2, 0.92);
  spot(f, "hide", x, 1.3, z + 0.54, "Hide inside", a);
}
function staircase(f, x, z, to) {
  let high = to > f.id;
  for (let i = 0; i < 10; i++) {
    let y = 0.075 + i * 0.14;
    part(f.root, "step069", x, y, z - i * 0.19, 1.42, 0.16, 0.22);
    box(x, y / 2, z - i * 0.19, 1.4, y, 0.18, wood, f.root);
  }
  for (let s of [-1, 1])
    part(
      f.root,
      "railing01_1",
      x + s * 0.76,
      1.1,
      z - 0.85,
      0.095,
      1.96,
      1.85,
      0,
    );
  plaque(
    f.root,
    (high ? "UP  " : "DOWN  ") + floors[to].split(" · ")[1].toUpperCase(),
    x,
    2.48,
    z - 1.5,
    0,
    1.65,
  );
  obstacle(f, x, z - 0.85, 1.57, 1.9);
  spot(f, "stairs", x, 0.92, z + 0.09, "Stairs · " + floors[to], null, { to });
}
function arrange(f) {
  let id = f.id,
    g = f.root,
    upper = id === 2;
  const floorMat = upper ? materials.surface7 : materials.surface1;
  const paper = upper
    ? mat(0xb6a189, { map: grime("#f3dfb8") })
    : mat(0x777f79, { map: materials.surface1.map });
  const trim = upper ? wood : iron;
  const wallPart = (x, z, w, d) => {
    obstacle(f, x, z, w, d);
    for (let [y, h, m, t] of [
      [1.75, 3.5, paper, 0],
      [0.52, 1.04, trim, 0.035],
      [1.07, 0.07, rust, 0.06],
      [3.31, 0.16, trim, 0.04],
      [0.12, 0.2, trim, 0.08],
    ])
      box(x, y, z, w + t, h, d + t, m, g);
  };
  for (let row = -1; row <= 1; row++)
    for (let col = -1; col <= 1; col++) {
      let x = 6 * col,
        z = 6 * row,
        s = col,
        i = 3 * (row + 1) + col + 1;
      for (let a of [-1.5, 1.5])
        for (let b of [-1.5, 1.5])
          box(x + a, -0.05, z + b, 3, 0.1, 3, floorMat, g);
      box(x, 3.55, z, 6, 0.1, 6, upper ? plaster : iron, g);
      if (row) wallPart(x, 9 * row, 6, 0.16);
      if (col) {
        wallPart(9 * s, z, 0.18, 6);
        for (let a of [-1, 1]) {
          wallPart(3 * s, z + a * 1.95, 0.18, 2.1);
          part(g, "pillar02", 3 * s, 1.73, z + a * 0.98, 0.32, 3.46, 0.32);
        }
        box(3 * s, 2.95, z, 0.24, 1.1, 1.89, trim, g);
        plaque(
          g,
          levels[id][i].toUpperCase(),
          2.84 * s,
          2.65,
          z,
          (-s * pi) / 2,
        );
        if (row !== 1) {
          if ((upper && i === 0) || (!upper && i === 5))
            wallPart(x, z + 3, 6, 0.18);
          else {
            for (let a of [-1, 1]) wallPart(x + a * 1.95, z + 3, 2.1, 0.18);
            box(x, 2.98, z + 3, 1.86, 1.04, 0.21, trim, g);
          }
        }
        if (upper) {
          box(8.86 * s, 1.97, z, 0.05, 1.73, 2.38, lit(0x516a75), g);
          part(g, "Window009", 8.78 * s, 1.97, z, 2.65, 1.94, 0.19, pi / 2);
          for (let b of [-1, 1])
            box(
              8.63 * s,
              1.88,
              z + 1.32 * b,
              0.18,
              2.9,
              0.31,
              mat(0x61281e),
              g,
            );
        } else {
          for (let h of [2.72, 3.11])
            part(g, "pipe", 8.69 * s, h, z, 0.24, 0.24, 5.88);
          part(g, "wheel", 8.46 * s, 1.94, z, 0.58, 0.13, 0.58).rotation.x =
            pi / 2;
        }
        if (i % 2 === 0) portal(f, 3 * s, z, s);
      }
      if (upper || !s)
        part(
          g,
          "carpet0" + (1 + (i % 4)),
          x,
          0.016,
          z,
          s ? 3.8 : 3.5,
          1,
          s ? 3.6 : 5.97,
        );
      if (upper) {
        box(x, 3.22, z, 0.035, 0.55, 0.035, iron, g);
        oval(g, x, 2.91, z, 0.29, 0.14, 0.29, lit(0xf5c784));
        for (let a of [-1, 1])
          box(x + 2.3 * a, 3.39, z, 0.21, 0.24, 6, wood, g);
      } else {
        box(x, 3.28, z, 1.62, 0.11, 0.24, iron, g);
        box(x, 3.19, z, 1.49, 0.07, 0.19, lit(i % 2 ? 0x72a597 : 0xe38248), g);
      }
      if (!col)
        put(
          g,
          new T.PointLight(upper ? 0xffab55 : 0x70c9bd, upper ? 10 : 8, 8, 1.7),
          x,
          2.63,
          z,
        );
    }
  staircase(f, 0, 6.05, 1);
  cupboard(f, -4.1, -8.4);
  cupboard(f, 4.2, -2.48);
  cupboard(f, -4.24, 3.58);
  function prop(name, x, z, w, h, d, angle = 0) {
    const o = part(g, name, x, h / 2, z, w, h, d, angle);
    obstacle(f, x, z, angle ? d : w, angle ? w : d);
    return o;
  }
  if (upper) {
    for (const [x, z] of [
      [-6.9, -7.2],
      [-7, 7.1],
    ]) {
      prop("desk", x, z, 2.15, 0.52, 2.56);
      spot(f, "hide", x + 1.16, 0.55, z, "Hide behind bed");
      box(x, 0.58, z, 2.14, 0.28, 2.55, cloth, g);
      box(x, 0.77, z - 0.87, 1.46, 0.16, 0.51, plaster, g);
      box(x, 0.79, z + 0.44, 2.13, 0.15, 1.61, paint, g);
      box(x, 1, z - 1.21, 2.16, 1.5, 0.14, wood, g);
    }
    prop("chest", -8, -4.23, 1.4, 2.24, 0.75);
    part(g, "mirror", -8.62, 1.88, 6, 0.08, 1.7, 1.11);
    for (let x of [-1.69, 1.69]) {
      box(x, 1.49, -8.46, 2.02, 2.98, 0.68, wood, g);
      obstacle(f, x, -8.46, 2, 0.7);
      for (let k = 0; k < 6; k++) {
        box(x, 0.26 + k * 0.45, -8.07, 1.98, 0.045, 0.4, iron, g);
        for (let l = 0; l < 14; l++)
          box(
            x - 0.9 + l * 0.134,
            0.46 + k * 0.45,
            -8.08,
            0.12,
            0.27 + ((k * l) % 5) * 0.032,
            0.23,
            [rust, paint, iron, wood][(k + l) % 4],
            g,
          );
      }
    }
    prop("desk", -6, 0, 1.88, 0.89, 2.21);
    for (let s of [-1, 1]) {
      prop("chair", -6 + 1.46 * s, 0, 0.6, 1.21, 0.63, (s * pi) / 2);
      part(g, "spoon", -6 + 0.53 * s, 0.92, 0, 0.09, 0.026, 0.38);
    }
    part(g, "pot", -6, 1.18, 0.34, 0.47, 0.58, 0.47);
    for (let z of [-1.8, -0.8, 0.2, 1.2])
      prop("cupboard", 8.12, z, 0.93, 1, 0.98, pi / 2);
    part(g, "tap", 8, 1.27, -1.67, 0.14, 0.55, 0.43);
    prop("ladder", 7.98, 7.52, 0.87, 2.91, 0.3);
    prop("plinth", 5.2, 7.72, 0.98, 1.05, 0.89);
    prop("chair", 4.03, -7.32, 0.7, 1.12, 0.7);
    place("crib", null, g, 7.51, 0.89, -7, 1.93);
    obstacle(f, 7.51, -7, 1.55, 1.98);
    for (let s of [-1, 1])
      part(g, "vase", s * 2.8, 2, -2.04, 0.98, 1.6, 0.07, pi / 2);
  } else {
    for (let x of [-7.9, -4.2, 4.4, 7.9])
      for (let z of [-4.22, 4.25]) prop("column", x, z, 0.61, 3.43, 0.61);
    for (let [x, z] of [
      [-7, -7.47],
      [-7.92, -6.81],
      [7.6, -7.37],
      [-7.5, 1.66],
      [7.6, 1.69],
    ])
      prop("drum", x, z, 0.89, 1.27, 0.89);
    for (let [x, z] of [
      [-7, 7.56],
      [-8, 7.32],
      [5.4, -7.68],
      [7.7, 4.27],
      [-7.68, -1.13],
    ])
      prop("crate", x, z, 1.03, 1.02, 1);
    prop("tire", 7.59, -0.08, 0.84, 0.32, 0.84);
    for (let s of [-1, 1]) {
      box(s * 1.46, 1.42, -8.36, 1.45, 2.84, 0.85, iron, g);
      obstacle(f, s * 1.46, -8.36, 1.45, 0.85);
      part(g, "wheel", s * 1.46, 1.54, -7.82, 0.95, 0.24, 0.95).rotation.x =
        pi / 2;
    }
    part(g, "placard", -7.5, 2.14, -8.83, 1.92, 0.8, 0.06);
  }
}
// Merge stationary boxes by finish. Moving doors, lights and puzzle objects remain separate.
function batchRoom(g) {
  let groups = new Map();
  for (let m of [...g.children]) {
    if (
      m.geometry !== cube ||
      m.children.length ||
      m === led ||
      letters.some((a) => a.obj === m)
    )
      continue;
    const a = groups.get(m.material) || [];
    groups.set(m.material, a);
    m.updateMatrix();
    a.push(m.matrix.clone());
    g.remove(m);
  }
  for (let [material, matrices] of groups) {
    const inst = new T.InstancedMesh(cube, material, matrices.length);
    matrices.forEach((m, i) => inst.setMatrixAt(i, m));
    g.add(inst);
  }
}
function loot(f, id, label, x, z, node) {
  let g = f.root,
    base = group(x, 1.27, z, g);
  box(x, 0.87, z, 1.44, 0.13, 0.75, wood, g);
  for (let s of [-1, 1]) box(x + 0.57 * s, 0.43, z, 0.12, 0.86, 0.68, iron, g);
  obstacle(f, x, z, 1.44, 0.75);
  box(x, 0.952, z, 0.64, 0.03, 0.5, gold, g);
  if (id === "medicine")
    part(base, "firstAid", 0, 0, 0, 0.38, 0.33, 0.48, pi / 2);
  else place("puzzle", node, base, 0, 0, 0, 0.55);
  let a = spot(f, "loot", x, 1.27, z, "Take " + label, base, {
    id,
    labelText: label,
  });
  hotspots.push(a);
}
function station(f, id, x, z, label, rot = 0) {
  let g = f.root;
  box(x, 1.34, z, 1.27, 1.46, 0.46, iron, g);
  obstacle(f, x, z, 1.27, 0.46);
  part(
    g,
    "wheel",
    x,
    1.26,
    z + 0.33 * Math.cos(rot),
    0.71,
    0.19,
    0.71,
  ).rotation.x = pi / 2;
  plaque(g, label.toUpperCase(), x, 2.34, z + 0.28 * Math.cos(rot), rot, 1.74);
  if (id === "clock") {
    const face = canvas(256, 256, (c) => {
      c.fillStyle = "#e1cc9d";
      c.beginPath();
      c.arc(128, 128, 125, 0, 2 * pi);
      c.fill();
      c.textAlign = "center";
      c.fillStyle = "#231917";
      c.font = "bold 24px Georgia";
      for (let k = 1; k <= 12; k++)
        c.fillText(
          k,
          128 + Math.sin((k * pi) / 6) * 97,
          136 - Math.cos((k * pi) / 6) * 97,
        );
      c.strokeStyle = "#271a10";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(128, 50);
      c.lineTo(128, 128);
      c.lineTo(178, 128);
      c.stroke();
    });
    mesh(
      new T.CircleGeometry(0.44, 36),
      mat(0xffffff, { map: face }),
      x,
      1.31,
      z + 0.47,
      g,
    );
  }
  spot(f, "station", x, 1.36, z + 0.54 * Math.cos(rot), label, null, { id });
}
async function assemble() {
  await readKit();
  const base = group(0, 0, 0);
  for (let obj of [...scene.children])
    if (
      ![base, cam, motes, ghost, under].includes(obj) &&
      !obj.isHemisphereLight
    )
      base.add(obj);
  for (let id = 0; id < 3; id++) {
    const f = (mapState[id] = {
      id,
      root: id === 1 ? base : group(0, 0, 0),
      blocks: [],
      things: [],
      gates: [],
    });
    if (id === 1) {
      f.blocks = walls.slice();
      f.things = items.slice();
      f.gates = doors.slice();
      staircase(f, -1.67, -0.7, 2);
      staircase(f, 1.67, -0.7, 0);
      for (let s of [-1, 1]) {
        for (let z of [-6, 0, 6]) {
          part(base, "window02", s * 8.68, 1.93, z, 2.66, 1.93, 0.17, pi / 2);
          for (let edge of [-1, 1])
            part(
              base,
              "pillar02",
              s * 2.91,
              1.63,
              z + edge * 1.05,
              0.29,
              3.26,
              0.26,
            );
        }
        part(base, "door03", s * 0.56, 1.31, 8.61, 1.11, 2.55, 0.08);
      }
      part(base, "lockandchain", 0, 1.28, 8.48, 0.53, 0.66, 0.1);
      part(base, "small_carpet01", 0, 0.012, 5, 3.1, 1, 2.18);
      for (let [i, x, z] of [
        [0, -6, 0],
        [2, 6, -6],
        [3, 6, 6],
      ]) {
        let picture = box(
          x,
          1.85,
          z > 0 ? 8.84 : z < 0 ? -8.84 : 2.84,
          1.67,
          1.1,
          0.06,
          materials["surface" + i],
          base,
        );
        if (z === 0) picture.position.x = -7.65;
      }
      plaque(base, "MAIN HALL", 0, 2.98, -0.86, 0, 2);
    } else arrange(f);
  }
  const low = mapState[0],
    top = mapState[2];
  loot(top, "gear", "brass gear", 0, -7.31, "GearLow_0");
  loot(top, "tool", "crank", 7.3, -4.17, "CrankLow_4");
  loot(top, "gem", "red lens", -6, -4.02, "GemLow_6");
  loot(low, "card", "service card", -6, -7.8, "CardLow_3");
  loot(low, "valve", "valve handle", 6, 1.99, "ValveLow_10");
  loot(low, "cell", "spare cell", -6, 1.9, "BatteryAALow_1");
  loot(top, "medicine", "medicine", -5.36, 8.13);
  station(low, "pump", 0, -8.54, "Pump control");
  station(low, "drain", 6, 8.49, "Tunnel gate", pi);
  station(top, "beacon", 6, 8.49, "Roof beacon", pi);
  station(top, "clock", -6, 1.99, "Clockwork");
  for (let f of mapState) {
    if (f.id !== 1) batchRoom(f.root);
    f.root.visible = f.id === 1;
  }
  visit(1, false);
}
function visit(id, arrive = true) {
  floor = id;
  for (let f of mapState) f.root.visible = f.id === id;
  const f = mapState[id];
  for (const [live, src] of [
    [walls, f.blocks],
    [doors, f.gates],
    [items, f.things],
    [names, levels[id]],
  ])
    live.splice(0, live.length, ...src);
  nav.clear();
  for (let x = -17; x <= 17; x++)
    for (let z = -17; z <= 17; z++)
      if (clear(x / 2, z / 2, 0.27))
        nav.set(x * 100 + z, new V(x / 2, 0, z / 2));
  // Isolated gaps behind furniture must never become AI destinations.
  const reachable = new Set([nearest(new V(0, 0, 0))]);
  for (let k of reachable)
    for (let n of [k - 1, k + 1, k - 100, k + 100])
      if (nav.has(n)) reachable.add(n);
  for (let k of nav.keys()) if (!reachable.has(k)) nav.delete(k);
  if (!arrive) return;
  p.set(0, 1.59, id === 1 ? 1.65 : 7.36);
  yaw = id === 1 ? 0 : pi / 5;
  pitch = 0;
  cam.rotation.set(0, yaw, 0);
  keys = {};
  joy = [0, 0];
  hidden = false;
  $("bars").hidden = true;
  alert = 0;
  delay = 0;
  repath = 0;
  patrol = 7;
  e.set(-6, 0, -6);
  miraDelay = 3.8;
  grace = 5;
  ghost.visible = under.visible = false;
  say(floors[id] + " · The stairs creak behind you.", 2.4);
  goal();
  checkpoint();
  tone(180, 37, 0.65);
}
function newHouse(data) {
  clearRun();
  $("dot").hidden = false;
  bag = { ...data?.bag };
  routeId = data?.routeId || 0;
  escapedBy = "";
  miraDelay = 0;
  for (let f of mapState)
    for (let d of f.gates) {
      d.open = false;
      d.amount = 0;
      d.obj.rotation.y = 0;
    }
  for (let a of hotspots) a.obj.visible = !bag[a.id];
  ghost.visible = under.visible = true;
  visit(1, false);
}
function houseGoal() {
  const route = plans()[routeId];
  $("goal").textContent = route.find((row) => !row[0])?.[1] || "Escaped";
  $("nights").textContent =
    "Night " +
    night +
    " / " +
    (level === 2 ? 1 : 3) +
    "   ·   Letters " +
    letters.filter((a) => !a.obj.visible).length +
    "/3";
}
const planNames = ["Front door", "Flood tunnel", "Roof rescue"];
function plans() {
  return [
    [
      [
        fuses === 2,
        "G · Fuses " +
          fuses +
          "/2 · " +
          pickups
            .filter((a) => a.obj.visible)
            .map((a) => (a.x < 0 ? "Laundry" : "Pharmacy"))
            .join(" + "),
      ],
      [powered, "G · Power up Isolation"],
      [tuned, "G · Tune the radio in Records"],
      [key, "G · Office safe" + (tuned ? " · " + code : "")],
      [bag.tool, "1F · Crank in Children’s room"],
      [false, "G · Unchain the door in Reception"],
    ],
    [
      [bag.gear, "1F · Gear in Library"],
      [bag.valve, "B1 · Valve in Workshop"],
      [bag.card, "B1 · Card in Turbines"],
      [bag.pump, "B1 · Start the pump in Pump room"],
      [false, "B1 · Escape at Outflow"],
    ],
    [
      [bag.gem, "1F · Red lens in Master suite"],
      [bag.cell, "B1 · Spare cell in Cold store"],
      [bag.tool, "1F · Crank in Children’s room"],
      [bag.clock, "1F · Wind the Dining hall clock"],
      [false, "1F · Signal from Observatory"],
    ],
  ];
}
function finishRoute(id) {
  escapedBy = planNames[id];
  state("won");
  $("title").innerHTML = [
    "FIRST <i>LIGHT</i>",
    "LOW <i>TIDE</i>",
    "LAST <i>CALL</i>",
  ][id];
  $("story").textContent =
    [
      "The chain falls away. A dawn bus stops at the gate. Someone has already paid for two.",
      "The floodwater drains. You crawl under the estate and surface at the river.",
      "The beacon answers in red. A searchlight sweeps the roof and the rescue crew pulls you aboard.",
    ][id] +
    (letters.every((a) => !a.obj.visible)
      ? " Mira is beside you."
      : " Behind you, Mira is still calling.");
  tone(170, 520, 2);
}
function useEstate(a) {
  if (a.type === "stairs") {
    visit(a.to);
    return;
  }
  if (a.type === "loot") {
    bag[a.id] = true;
    a.obj.visible = false;
    say(
      a.id === "medicine"
        ? "Medicine · one automatic rescue"
        : a.labelText + " collected",
    );
    tone(420, 830, 0.27);
  } else {
    switch (a.id) {
      case "pump":
        if (!bag.gear || !bag.valve)
          return say("Needs a brass gear and valve handle.");
        if (bag.pump) return say("The tunnel is drained.");
        return openCircuit("pump");
      case "drain":
        if (!bag.card || !bag.pump)
          return say("Drain the water and bring a service card.");
        return startBreakout(1);
      case "clock":
        if (!bag.tool) return say("Find a crank in the Children’s room.");
        if (bag.clock) return say("The clock is running.");
        return openCircuit("clock");
      case "beacon":
        if (!bag.gem || !bag.cell || !bag.clock)
          return say("Needs a lens, cell and working clock.");
        return startBreakout(2);
    }
  }
  goal();
  checkpoint();
}
let circuit = "",
  tumblers = [];
function openCircuit(id) {
  circuit = id;
  tumblers = [1, 2, 0, 1].map((x) => (x + Math.floor(Math.random() * 3)) % 4);
  if (tumblers.every((x) => !x)) tumblers[1] = 2;
  state("circuit");
  $("puzzleName").textContent =
    id === "pump" ? "Restore water flow" : "Align the clock";
  drawCircuit();
  $("puzzle").showModal();
}
function drawCircuit() {
  $("cogs").replaceChildren();
  tumblers.forEach((v, i) => {
    const b = document.createElement("button");
    b.textContent = ["↑", "→", "↓", "←"][v];
    b.className = v ? "" : "lit";
    b.onclick = () => {
      tumblers[i] = (v + 1) % 4;
      if (i < 3) tumblers[i + 1] = (tumblers[i + 1] + 1) % 4;
      tone(320 + 90 * i, 95, 0.15);
      if (tumblers.every((x) => x === 0)) {
        bag[circuit] = true;
        closePanel();
        say(
          circuit === "pump"
            ? "Water receding · Outflow unlocked"
            : "The clock strikes three.",
        );
        goal();
        checkpoint();
      } else drawCircuit();
    };
    $("cogs").append(b);
  });
}
function closePanel() {
  for (const d of [$("puzzle"), $("journal")]) if (d.open) d.close();
  state("play");
  checkpoint();
  lock();
}
function showMap() {
  if (mode !== "play") return;
  state("journal");
  drawMap(floor);
  $("journal").showModal();
}
function drawMap(id) {
  const buttons = (parent, list, selected, fn) => {
    $(parent).replaceChildren();
    list.forEach((name, i) => {
      let b = document.createElement("button");
      b.textContent = name;
      b.classList.toggle("lit", i === selected);
      b.onclick = () => fn(i);
      $(parent).append(b);
    });
  };
  buttons("tabs", floors, id, drawMap);
  buttons("routes", planNames, routeId, (i) => {
    routeId = i;
    goal();
    drawMap(id);
  });
  $("rooms").replaceChildren();
  let here = Math.round(p.x / 6) + 1 + 3 * (Math.round(p.z / 6) + 1);
  levels[id].forEach((name, i) => {
    let c = document.createElement("div");
    c.textContent = name;
    if (i === (id === 1 ? 4 : 7)) c.textContent += " ↕";
    if (id === floor && i === here) {
      c.className = "here";
      c.textContent =
        ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
          ((Math.round(-yaw / (pi / 4)) % 8) + 8) % 8
        ] +
        " " +
        c.textContent;
    }
    $("rooms").append(c);
  });
  $("steps").replaceChildren();
  plans()[routeId].forEach(([done, text]) => {
    let row = document.createElement("div");
    row.textContent = (done ? "✓ " : "○ ") + text;
    row.className = done ? "done" : "";
    $("steps").append(row);
  });
  $("inventory").textContent =
    "Bag · " +
    (hotspots
      .filter((a) => bag[a.id] && !(a.id === "medicine" && bag.used))
      .map((a) => a.labelText)
      .concat(key ? ["Key"] : [])
      .join(" / ") || "Empty");
}
$("map").onclick = showMap;
for (let name of ["journal", "puzzle"]) {
  $(name).oncancel = (ev) => {
    ev.preventDefault();
    closePanel();
  };
  $(name).querySelector(".dismiss").onclick = closePanel;
}
