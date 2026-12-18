import { blocks, lane, V } from "../levels/House.js";
const cells = new Map(),
  hash = (x, z) => Math.floor(x) * 100 + Math.floor(z);
export function index() {
  for (let b of blocks)
    for (let x = Math.floor(b.x - b.w - 0.4); x <= b.x + b.w + 0.4; x++)
      for (let z = Math.floor(b.z - b.d - 0.4); z <= b.z + b.d + 0.4; z++) {
        let k = hash(x, z);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(b);
      }
}
function hit(x, y, z, r, nav = false) {
  return cells
    .get(hash(x, z))
    ?.find(
      (b) =>
        Math.abs(x - b.x) < b.w + r &&
        Math.abs(z - b.z) < b.d + r &&
        Math.abs(y - b.y) < b.h &&
        (!b.door || (!b.door.open && (!nav || b.door.key))),
    );
}
export function visible(a, b) {
  let n = Math.ceil(a.distanceTo(b) * 14),
    p = new V();
  for (let i = 1; i < n; i++) {
    p.lerpVectors(a, b, i / n);
    if (
      hit(p.x, p.y, p.z, 0.015) ||
      (p.y % 3.4 > 3.27 &&
        !(
          Math.abs(p.x - lane(Math.floor(p.y / 3.4))) < 1 && Math.abs(p.z) < 2.5
        ))
    )
      return false;
  }
  return true;
}
export function step(p, dx, dz, nav = false) {
  let x = p.x + dx,
    z = p.z + dz,
    y = Math.round(p.y / 3.4) * 3.4;
  for (let f = 0; f < 3; f++)
    if (
      Math.abs(x - lane(f)) < 1 &&
      Math.abs(z) < 2.5 &&
      Math.abs(p.y - (f * 3.4 + (2.5 - z) * 0.68)) < 0.55
    )
      y = f * 3.4 + (2.5 - z) * 0.68;
  if (Math.abs(y - p.y) > 0.42) return false;
  let b = hit(x, y + 0.38, z, 0.24, nav) || hit(x, y + 1.3, z, 0.24, nav);
  if (b) return b.door || false;
  p.set(x, y, z);
  return true;
}
const key = (p) =>
  Math.round(p.x * 2) * 1000 + Math.round(p.z * 2) * 10 + Math.round(p.y / 3.4);
export function path(from, to) {
  let start = from.clone();
  step(
    start,
    Math.round(start.x * 2) / 2 - start.x,
    Math.round(start.z * 2) / 2 - start.z,
    true,
  );
  let q = [start],
    seen = new Set([key(start)]),
    best = start;
  for (let p of q) {
    if (q.length > 12000) break;
    if (p.distanceToSquared(to) < best.distanceToSquared(to)) best = p;
    if (best.distanceToSquared(to) < 0.26) break;
    for (let [dx, dz] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ]) {
      let v = p.clone();
      if (step(v, dx, dz, true) !== true || seen.has(key(v))) continue;
      seen.add(key(v));
      v.prev = p;
      q.push(v);
    }
  }
  let list = [];
  while (best.prev) {
    list.push(best);
    best = best.prev;
  }
  return list.reverse();
}
