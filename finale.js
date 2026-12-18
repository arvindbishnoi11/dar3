"use strict";
// Final runs use the normal movement and look controls. The saved state is the start of the run.
let runId = -1,
  runTime = 0,
  escapeSet = null,
  stopper = [],
  rescueBeam;
const finalNames = ["Rear garden", "Spillway", "West roof"];
const finalTasks = [
  "Reach the open gate",
  "Run to the river light",
  "Reach the rescue light",
];
const safeSky = new T.Color(0x172022);
function clearRun() {
  if (escapeSet) escapeSet.visible = false;
  runId = -1;
  scene.background = safeSky;
  scene.fog.color.copy(safeSky);
  scene.fog.density = 0.085;
  $("touch").classList.remove("running");
}
const finishSets = [];
function buildRun(id) {
  let g = group(0, 0, 0);
  g.visible = false;
  const fence = id === 0,
    river = id === 1,
    roof = id === 2;
  const walls = [],
    blue = lit(0x81fff5),
    orange = lit(0xffb968),
    steel = mat(0x404850);
  const lampColor = [0xff8731, 0x40e3d7, 0xaccfff][id];
  box(0, -0.17, -5, 8, 0.3, 48, river ? materials.surface1 : rust, g);
  for (let i = 0; i < 12; i++) {
    let z = 14 - i * 3.6;
    box(0, -0.02, z, 4.8, 0.035, 3.59, river ? steel : materials.surface1, g);
    for (let s of [-1, 1]) {
      let x = 3.32 * s;
      if (river) {
        part(g, "pipe", s * 3, 1.07, z, 0.62, 0.61, 3.63);
        part(g, "column", x, 2, z, 0.6, 4, 0.6);
        box(3.77 * s, 2, z, 0.4, 4, 3.62, materials.surface1, g);
      } else if (fence) {
        part(g, "pillar02", x, 1.68, z, 0.57, 3.36, 0.57);
        for (let a = 0; a < 10; a++)
          box(x, 1.15, z + a * 0.36, 0.06, 2.3, 0.07, iron, g);
        for (let y of [0.3, 2]) box(x, y, z, 0.1, 0.1, 3.62, iron, g);
        let tree = mesh(
          new T.ConeGeometry(1.83, 5 + (i % 4), 9),
          dark,
          5.6 * s,
          2.8,
          z,
          g,
        );
        tree.rotation.y = i;
      } else {
        part(g, "railing01_1", x, 0.58, z, 0.2, 1.16, 3.6);
        box(9 * s, -1, z, 5, 5 + (i % 4), 3, iron, g);
        for (let k = 0; k < 3; k++)
          box(
            6.45 * s,
            0.75,
            z + 1 - k,
            0.08,
            0.61,
            0.42,
            (k + i) % 3 ? dark : orange,
            g,
          );
      }
      if (i % 2 === 0) {
        box(s * 2.79, 0.45, z, 0.12, 0.9, 0.13, iron, g);
        box(s * 2.79, 0.93, z, 0.19, 0.13, 0.19, river ? blue : orange, g);
      }
    }
    if (river) box(0, 4, z, 8, 0.22, 3.6, iron, g);
    if (i % 3 === 1) put(g, new T.PointLight(lampColor, 12, 8, 1.5), 0, 2.9, z);
  }
  if (!river) {
    const moon = oval(
      g,
      2,
      7,
      -21,
      1.57,
      1.57,
      1.57,
      new T.MeshBasicMaterial({ color: 0xffe3b3, fog: false }),
    );
    for (let i = -4; i < 5; i++)
      box(i * 4, -1, -23, 3.9, 6 + Math.sin(i * 3.73) * 4, 3, dark, g);
  }
  for (let i = 0; i < 4; i++) {
    let x = (i % 2 === 0 ? 1 : -1) * (id === 1 ? -1 : 1);
    let z = 3 - 5.6 * i;
    walls.push([x, z]);
    if (river) part(g, "pipe", x, 1.17, z, 4.33, 2.34, 1);
    else {
      for (let n = -1; n <= 1; n++)
        part(
          g,
          roof ? "drum" : "crate",
          x + n * 1.38,
          0.74,
          z,
          1.36,
          1.48,
          1.14,
        );
    }
    box(x, 1.52, z + 0.01, 4.12, 0.055, 1.16, orange, g);
    plaque(g, x > 0 ? "<< LEFT" : "RIGHT >>", x, 1.02, z + 0.65, 0, 1.63);
    box(-x * 2.01, 0.03, z, 0.87, 0.04, 0.16, blue, g);
  }
  for (let s of [-1, 1]) {
    part(g, "column", s * 1.98, 2, -19, 0.64, 4, 0.64);
    if (fence) part(g, "door03", s * 2.9, 1.74, -19, 1.91, 3.47, 0.17);
  }
  plaque(g, roof ? "RESCUE" : river ? "OUTLET" : "GATE", 0, 3.72, -19);
  put(g, new T.PointLight(0xffcf8d, 48, 9, 1.5), 0, 2, -18);
  let beam = mesh(
    new T.ConeGeometry(1.94, 9, 24, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffe1b0,
      transparent: true,
      opacity: 0.24,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    0,
    4.5,
    -18,
    g,
  );
  oval(g, 0, 0.035, -18, 1.86, 0.034, 1.86, orange);
  batchRoom(g);
  return { g, walls, beam };
}
function startBreakout(id) {
  if (!finishSets[id]) finishSets[id] = buildRun(id);
  clearRun();
  for (let f of mapState) f.root.visible = false;
  runId = id;
  runTime = 0;
  escapeSet = finishSets[id].g;
  escapeSet.visible = true;
  stopper = finishSets[id].walls;
  rescueBeam = finishSets[id].beam;
  scene.background = new T.Color([0x362d33, 0x12262b, 0x293656][id]);
  scene.fog.color.copy(scene.background);
  scene.fog.density = 0.048;
  $("map").hidden = true;
  $("touch").classList.add("running");
  $("area").textContent = "Final chase · " + finalNames[id];
  $("goal").textContent = finalTasks[id];
  $("action").textContent = "";
  $("dot").hidden = true;
  p.set(0, 1.59, 9);
  e.set(0, 0, 14);
  yaw = pitch = 0;
  cam.rotation.set(0, 0, 0);
  ghost.visible = under.visible = true;
  ghost.rotation.y = pi;
  torch.visible = true;
  alert = 10;
  grace = 0;
  keys = {};
  joy = [0, 0];
  $("knob").style.transform = "";
  say("Follow the lights. Keep moving!", 2.2);
  tone(53, 281, 0.61, 0.13, "triangle");
  checkpoint();
}
function finalUpdate(dt) {
  clock += dt;
  elapsed += dt;
  runTime += dt;
  let x = joy[0] + Number(!!keys.KeyD) - Number(!!keys.KeyA),
    z = joy[1] + Number(!!keys.KeyW) - Number(!!keys.KeyS);
  let speed =
    (dt * (keys.ShiftLeft || keys.ShiftRight ? 5.8 : 4.25)) /
    Math.max(1, Math.hypot(x, z));
  const open = (a, b) =>
    Math.abs(a) < 2.74 &&
    b < 11 &&
    !stopper.some(([u, v]) => Math.abs(u - a) < 2.29 && Math.abs(v - b) < 0.83);
  let nx = p.x + (x * Math.cos(yaw) - z * Math.sin(yaw)) * speed,
    nz = p.z - (z * Math.cos(yaw) + x * Math.sin(yaw)) * speed;
  if (open(nx, p.z)) p.x = nx;
  if (open(p.x, nz)) p.z = nz;
  p.y = 1.59 + 0.026 * Math.sin(runTime * 14) * Math.min(1, Math.hypot(x, z));
  cam.rotation.set(pitch, yaw, 0);
  rescueBeam.rotation.z = Math.sin(runTime * 1.9) * 0.12;
  e.z -= dt * [1.15, 1.82, 2.28][level];
  e.x += dt * (p.x - e.x) * 1.1;
  ghost.rotation.y = Math.atan2(p.x - e.x, p.z - e.z);
  let gap = e.z - p.z;
  $("counter").textContent = Math.max(0, Math.ceil(p.z + 18)) + " m";
  $("energy").style.transform =
    "scaleX(" + Math.min(1, Math.max(0, gap / 7)) + ")";
  $("red").style.opacity = Math.max(0, 0.52 - gap * 0.084);
  if (clock > notice) $("msg").textContent = "";
  if (Math.floor(runTime * 2) !== Math.floor((runTime - dt) * 2))
    tone(83, 31, 0.23, 0.25);
  if (p.z <= -17.7) {
    ghost.visible = under.visible = false;
    alert = 0;
    finishRoute(runId);
  } else if (gap < 0.68) {
    state("caught");
    catchTime = 0;
    tone(450, 50, 0.88, 0.17, "sawtooth");
  }
}
