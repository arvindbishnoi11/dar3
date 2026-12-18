import * as T from "three";
import {
  gates,
  scene,
  block,
  box,
  pos,
  spot,
  part,
  V,
  doors,
} from "../levels/House.js";
export const items = {
  "Study key": 23,
  "Garage key": 18,
  "Basement key": 11,
  "Front key": 29,
  Hammer: 12,
  Pliers: 9,
  Screwdriver: 20,
  Cutters: 2,
  Battery: 27,
  Fuse: 10,
  Coil: 5,
  Starter: 14,
  "Pump belt": 32,
  "Radio recorder": 24,
  Photograph: 25,
  "Service note": 21,
};
export const texts = {
  "Service note":
    "The Caretaker follows sound. I left my study key in the nursery. The kitchen pliers and dining fuse will restart the basement generator. — E.",
  Photograph:
    "A child beside a car. On the back: Garage key in study. Starter behind the storage room. Battery in attic storage.",
  "Radio recorder":
    "Tape 07 • We wired his voice to the emergency channel. Now even the dead hear him. Tune to 7 1 4. The equipment coil fits the attic transmitter.",
};
export const tasks = {
  Generator: [0, "Fuse", "Pliers"],
  Transmitter: [29, "Coil", "Screwdriver"],
  Deadbolt: [16, "Front key"],
  Barricade: [16, "Hammer"],
  Ignition: [15, "Battery", "Starter", "Pliers"],
  Pump: [1, "Pump belt", "Generator"],
  Entrance: [16, "Deadbolt", "Barricade", "Generator", "Transmitter"],
  Vehicle: [17, "Ignition", "Garage key"],
  Tunnel: [6, "Pump", "Cutters", "Basement key"],
};
export const loot = [],
  panels = [],
  exits = {};
const glow = new T.MeshBasicMaterial({ color: 0xffcc83 }),
  iron = 0x878888;
function model(n) {
  let g = new T.Group();
  scene.add(g);
  function piece(x, y, w, h, d, c = iron) {
    return box(x, y, 0, w, h, d, c, g);
  }
  if (n.includes("key")) {
    piece(0, 0, 0.33, 0.045, 0.05, 0xd9a74a);
    piece(-0.15, 0, 0.12, 0.14, 0.05, 0xdfbc73);
    piece(0.12, -0.04, 0.05, 0.08, 0.05);
  } else if (texts[n] && n !== "Radio recorder") {
    piece(0, 0, 0.34, 0.26, 0.014, 0xf5edd3);
    for (let i = 0; i < 4; i++)
      piece(0, i * 0.04 - 0.07, 0.23, 0.008, 0.02, iron);
  } else if (["Hammer", "Screwdriver", "Pliers", "Cutters"].includes(n)) {
    piece(0, 0, 0.055, 0.49, 0.06);
    piece(0, -0.15, 0.074, 0.23, 0.08, 0xa64227);
    if (n === "Hammer") piece(0, 0.22, 0.28, 0.1, 0.1);
    if (["Pliers", "Cutters"].includes(n))
      piece(0.05, 0, 0.05, 0.47, 0.055).rotation.z = 0.42;
    g.rotation.z = 1.15;
  } else {
    piece(0, 0, 0.32, 0.23, 0.19, 0x343333);
    piece(0, 0, 0.24, 0.09, 0.2, 0xd29954);
    for (let s of [-1, 1]) piece(0.1 * s, 0.13, 0.05, 0.06, 0.06);
  }
  g.children[0].material = g.children[0].material.clone();
  g.children[0].material.emissive.setHex(0x533215);
  return g;
}
export function setup() {
  for (let [n, i] of Object.entries(items)) {
    let [x, y, z] = pos(i),
      g = model(n);
    const lift = 0.012 - new T.Box3().setFromObject(g).min.y;
    g.position.set(x - 2.15, y + 0.9 + lift, z - 2.45);
    loot.push(
      spot("item", n, ...g.position.toArray(), g, {
        lift,
        origin: g.position.clone(),
      }),
    );
  }
  exits.Entrance = part("Door01", 0, 4.62, 11.83, 2, 2.45, 0.18);
  gates.chain = part("lockandchain", 0, 4.65, 11.65, 1.9, 0.5, 0.14);
  exits.Tunnel = part("door03", -8, 1.2, 11.8, 2, 2.4, 0.2);
  gates.chain.userData.pickup = true;
  exits.Vehicle = gates.Vehicle;
  for (let door of Object.values(exits))
    door.userData.originY = door.position.y;
  for (let [name, [i]] of Object.entries(tasks)) {
    let [x, y, z] = pos(i);
    if (i === 16) {
      x += name === "Deadbolt" ? -1.3 : name === "Barricade" ? 1.3 : 0;
      z += 3.55;
    } else if (i === 15) {
      x -= 1.16;
      z += 0.65;
    } else if (i === 17) z += 9.45;
    else if (i === 6) z += 3.55;
    else {
      x += 2;
      z -= 3.56;
      block(x, y + 1, z, 1.6, 2, 0.6);
      box(x, y + 1, z, 1.6, 2, 0.6, 0x363d39);
    }
    if ([0, 1, 29].includes(i)) z += 0.38;
    if (i === 16 && name !== "Entrance") z += 0.21;
    let m = box(x, y + 1.28, z, 0.43, 0.55, 0.24, 0x342d28);
    let led = box(x, y + 1.38, z, 0.46, 0.07, 0.27, glow);
    led.userData.pickup = true;
    panels.push(spot("panel", name, ...m.position.toArray(), m, { led }));
  }
}
export function restore(s) {
  for (let a of loot) {
    a.obj.visible = !s.bag.includes(a.name);
    a.p.copy(a.origin);
    if (s.drops[a.name]) a.p.fromArray(s.drops[a.name]);
    a.obj.position.copy(a.p);
  }
  for (let a of doors) {
    a.open = s.open.includes(a.id);
    a.obj.visible = !a.open;
  }
  gates.chain.visible = !s.done.includes("Barricade");
  for (let a of panels) {
    a.obj.visible = a.led.visible = !s.done.includes(a.name);
  }
}
export function needs(s, name) {
  return tasks[name]
    .slice(1)
    .filter((n) => !s.done.includes(n) && !s.bag.includes(n));
}
