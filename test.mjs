import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";
import {
  scene,
  build,
  doors,
  rooms,
  spots,
  V,
  pos,
} from "./src/levels/House.js";
import { setup, restore, needs, items } from "./src/game/PuzzleManager.js";
import { index, path, visible, step } from "./src/game/NavigationSystem.js";
import * as ai from "./src/game/EnemyAI.js";
// Substitute only the browser image and canvas layer. Parse the real mesh buffers.
const raw = fs.readFileSync("public/house.bin"),
  len = raw.readUInt32LE(12),
  json = JSON.parse(raw.subarray(20, 20 + len));
for (let m of json.materials) delete m.pbrMetallicRoughness.baseColorTexture;
delete json.images;
delete json.textures;
json.buffers[0].uri =
  "data:application/octet-stream;base64," +
  raw.subarray(28 + len).toString("base64");
globalThis.ProgressEvent = class {};
globalThis.self = globalThis;
globalThis.document = {
  createElement: () => ({ getContext: () => ({ fillRect() {} }) }),
};
GLTFLoader.prototype.loadAsync = function () {
  return this.parseAsync(JSON.stringify(json), "");
};
await build();
setup();
index();
const start = new V(...pos(21)),
  s = { open: [], bag: [], drops: {}, done: [] };
test("locks and sight", () => {
  let a = doors.find((d) => d.key === "Study key");
  let v = a.p.clone();
  v.x += 0.5;
  let w = a.p.clone();
  w.x -= 0.5;
  assert.equal(visible(v, w), false);
  v.y -= 1.2;
  assert.ok(step(v, -0.5, 0) === a);
});
test("sequential key reachability and continuous navigation", () => {
  for (let n of ["Study key", "Screwdriver", "Garage key", "Basement key"]) {
    let goal = new V(...pos(items[n]));
    assert.ok(path(start, goal).at(-1).distanceTo(goal) < 0.6, n);
    doors.filter((a) => a.key === n).forEach((a) => (a.open = true));
  }
  for (let i = 0; i < 36; i++) {
    if (i === 21) continue;
    let goal = new V(...pos(i)),
      route = path(start, goal);
    assert.ok(route.at(-1).distanceTo(goal) < (i === 15 ? 2 : 0.6), rooms[i]);
    let v = start.clone();
    for (let to of route) {
      for (let k = 5; k > 0; k--)
        assert.ok(
          step(v, (to.x - v.x) / k, (to.z - v.z) / k, true) === true,
          rooms[i],
        );
    }
  }
});
test("routes enforce prerequisites", () => {
  for (let chain of [
    ["Generator", "Transmitter", "Deadbolt", "Barricade", "Entrance"],
    ["Ignition", "Vehicle"],
    ["Generator", "Pump", "Tunnel"],
  ]) {
    s.done = [];
    s.bag = [];
    assert.ok(needs(s, chain.at(-1)).length);
    s.bag = Object.keys(items);
    for (let n of chain) {
      assert.deepEqual(needs(s, n), []);
      s.done.push(n);
    }
  }
  restore(s);
});
test("hearing, patrol, chase and capture", () => {
  ai.reset();
  const p = new V(...pos(10));
  p.z += 2;
  const eye = p.clone();
  eye.y += 1.6;
  ai.noise(p, 5);
  assert.equal(ai.state, "Investigating");
  let caught = false,
    chase = false;
  for (let k = 0; k < 80; k++) {
    caught = ai.hunt(
      0.025,
      p,
      eye,
      null,
      1,
      1,
      () => {},
      () => {},
    );
    chase ||= ai.state === "Chase";
    if (caught) break;
  }
  assert.ok(chase && caught);
});
test("every item and puzzle has a reachable interaction point", () => {
  for (const a of doors) a.open = true;
  for (const a of spots.filter((a) => ["panel", "item"].includes(a.type))) {
    const approach = a.p.clone();
    approach.y = Math.round(approach.y / 3.4) * 3.4;
    if (a.name === "Ignition") approach.x -= 1.3;
    else
      approach.z += [
        "Vehicle",
        "Tunnel",
        "Entrance",
        "Barricade",
        "Deadbolt",
      ].includes(a.name)
        ? -1.4
        : 1.4;
    let v = path(start, approach).at(-1) ?? start;
    assert.ok(v.distanceTo(approach) < 0.65, a.name);
    let eye = v.clone();
    eye.y += 1.64;
    assert.ok(visible(eye, a.p), a.name);
  }
});
test("all beds have a solid unobstructed cover from both sides", () => {
  const covers = scene.children.filter((o) => o.name === "bedspread");
  assert.equal(covers.length, 3);
  scene.updateMatrixWorld(true);
  for (const c of covers)
    for (const side of [-1, 1]) {
      const origin = c.position.clone().add(new V(side * 1.2, 0.85, 0));
      const ray = new T.Raycaster(
        origin,
        c.position.clone().sub(origin).normalize(),
      );
      assert.ok(ray.intersectObjects(scene.children)[0]?.object === c);
    }
});
