import * as T from "three";
import { scene, V, box, pos } from "../levels/House.js";
import { visible, path, step } from "./NavigationSystem.js";
export const body = new T.Group(),
  e = body.position;
scene.add(body);
const coat = new T.Mesh(
  new T.CylinderGeometry(0.21, 0.47, 1.55, 10),
  new T.MeshLambertMaterial({ color: 0x201b1a }),
);
coat.position.y = 1;
body.add(coat);
for (let s of [-1, 1]) {
  box(0.35 * s, 1.22, 0, 0.13, 1.23, 0.2, 0x372b27, body).rotation.z = s * 0.12;
  box(0.14 * s, 0.2, 0, 0.15, 0.4, 0.16, 0x151514, body);
  box(0.4 * s, 0.53, 0, 0.11, 0.33, 0.13, 0x938471, body);
  box(
    0.08 * s,
    2.04,
    0.195,
    0.05,
    0.025,
    0.03,
    new T.MeshBasicMaterial({ color: 0xff962f }),
    body,
  );
}
for (let i = 0; i < 10; i++)
  box(
    0,
    1.81 + i * 0.05,
    0,
    0.37,
    0.055,
    0.36,
    i === 5 ? 0x121212 : 0xb9ad91,
    body,
  ).rotation.z = Math.sin(i) * 0.08;
box(-0.17, 2.55, 0, 0.018, 0.8, 0.018, 0x232022, body);
let goal,
  route = [],
  timer,
  alert,
  wait,
  memory,
  seenHide,
  foot;
export let state = "Idle";
export function reset() {
  e.set(...pos(10));
  state = "Idle";
  goal = null;
  timer = alert = wait = memory = foot = 0;
  seenHide = null;
  route = [];
}
export function noise(p, r) {
  if (memory <= 0 && e.distanceTo(p) < r) {
    goal = p.clone();
    state = "Investigating";
    wait = timer = 0;
  }
}
export function hunt(dt, p, eye, hide, level, day, sound, open) {
  let dist = e.distanceTo(p),
    head = e.clone();
  head.y += 1.96;
  let front =
    (p.x - e.x) * Math.sin(body.rotation.y) +
    (p.z - e.z) * Math.cos(body.rotation.y);
  let sight =
    !hide &&
    dist < 11 + level &&
    (dist < 2 || front > dist * 0.38) &&
    visible(head, eye);
  memory -= dt;
  timer -= dt;
  wait -= dt;
  alert = sight ? alert + dt : Math.max(0, alert - dt * 2);
  if (sight && alert > 0.68 - level * 0.22 - day * 0.025) {
    memory = 2;
    goal = p.clone();
    state = "Chase";
    wait = 0;
    seenHide = null;
  }
  if (hide && memory > 1.45 && goal?.distanceTo(p) < 1.2) {
    seenHide = hide;
    state = "Checking wardrobe";
  }
  if (!hide) seenHide = null;
  if ((sight && dist < 1.12 && alert > 0.18) || (seenHide && dist < 1.3))
    return true;
  if (wait > 0) {
    body.rotation.y += dt * 1.5;
    return false;
  }
  if (!goal) {
    goal = new V(...pos(Math.floor(Math.random() * 36)));
    state = "Patrol";
    timer = 0;
  }
  let direct =
    sight && state === "Chase" && dist < 3 && Math.abs(e.y - p.y) < 0.4;
  if (timer <= 0 && !direct) {
    route = path(e, goal);
    timer = memory > 0 ? 0.4 : 3;
  }
  let dest = direct ? p : route[0];
  if (!dest) {
    state = memory > 0 ? "Searching" : "Inspecting";
    goal = null;
    wait = Math.max(0.25, 2 - day * 0.25);
    body.rotation.y += 1.7;
    return false;
  }
  let dx = dest.x - e.x,
    dz = dest.z - e.z,
    l = Math.hypot(dx, dz),
    speed = (memory > 0 ? 2.28 : 1.03) + level * 0.42 + day * 0.105,
    k = Math.min(1, (dt * speed) / (l || 1));
  body.rotation.y = Math.atan2(dx, dz);
  let ok = step(e, dx * k, dz * k);
  if (ok !== true) {
    if (ok && !ok.key) open(ok);
    else if (!direct) {
      goal = null;
      wait = 0.28;
    }
    timer = 0;
  } else if (k === 1 && !direct) route.shift();
  foot -= dt;
  if (foot < 0) {
    foot = 0.96 / speed;
    sound(84, 0.23, e);
  }
  coat.rotation.z = Math.sin(performance.now() * 0.01) * 0.05;
  return false;
}
