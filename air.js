"use strict";
// Android owns persistence. The browser build uses local storage on the same origin.
function readSlot(name, fallback) {
  try {
    return (
      JSON.parse(
        window.DarStore
          ? DarStore.read(name)
          : localStorage.getItem("dar3-" + name),
      ) ?? fallback
    );
  } catch {
    return fallback;
  }
}
function writeSlot(name, value) {
  try {
    const json = JSON.stringify(value);
    if (window.DarStore) DarStore.write(name, json);
    else localStorage.setItem("dar3-" + name, json);
  } catch {
    $("record").textContent = "Storage unavailable";
  }
}
const best = readSlot("best", [null, null, null]),
  options = readSlot("options", { level: 1, sound: true });
let level = options.level,
  saved = readSlot("save", null),
  elapsed = 0,
  tuned = false,
  lureAt = 0,
  delay = 0,
  radioPoint = null,
  frequency = 0,
  stageTime = 0;
const radio = group(6, 1.28, -8.06),
  radioItem = item("radio", 6, 1.28, -8.06, radio, "Tune receiver");
const keyDisplay = group(7.95, 1.23, 8.19);
keyDisplay.visible = false;
const timeText = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
const modes = ["Story", "Survival", "Nightmare"];
function selectLevel(i) {
  level = i;
  options.level = i;
  writeSlot("options", options);
  document
    .querySelectorAll("[data-level]")
    .forEach((b, j) => b.classList.toggle("active", j === level));
  $("record").textContent = best[i]
    ? "BEST  " + timeText(best[i])
    : [
        "Slow pursuit · 3 nights",
        "Standard pursuit · 3 nights",
        "Fast pursuit · 1 night",
      ][i];
}
function checkpoint() {
  if (!["play", "pause", "journal", "circuit"].includes(mode)) return;
  saved = {
    runId,
    floor,
    bag: { ...bag },
    routeId,
    night,
    code,
    powered,
    key,
    tuned,
    level,
    elapsed,
    picked: pickups.map((a) => !a.obj.visible),
    notes: letters.map((a) => !a.obj.visible),
  };
  writeSlot("save", saved);
}
function startRun(data) {
  audio();
  elapsed = 0;
  tuned = false;
  delay = 0;
  lureAt = 0;
  clock = 0;
  stageTime = 0;
  newHouse(data);
  begin();
  if (data) {
    selectLevel(data.level);
    night = data.night;
    code = data.code;
    powered = data.powered;
    key = data.key;
    tuned = data.tuned;
    elapsed = data.elapsed;
    pickups.forEach((a, i) => (a.obj.visible = !data.picked[i]));
    letters.forEach((a, i) => (a.obj.visible = !data.notes[i]));
    fuses = data.picked.filter(Boolean).length;
    led.material = powered ? gold : ruby;
    spawn();
    if (data.floor === 0 || data.floor === 2) visit(data.floor);
    say("Checkpoint restored · " + floors[floor]);
  }
  state("play");
  goal();
  if (data && data.runId >= 0) startBreakout(data.runId);
  checkpoint();
  lock();
}
function phase(s) {
  $("levels").hidden = s === "pause";
  $("resume").hidden = true;
  $("wave").hidden = s !== "intro";
  if (s === "pause" || s === "journal" || s === "circuit") {
    checkpoint();
    $("record").textContent =
      "CHECKPOINT  /  " + modes[level] + "  /  " + timeText(elapsed);
  }
  if (s === "lost" || s === "won") {
    saved = null;
    writeSlot("save", null);
    if (s === "won" && (!best[level] || elapsed < best[level])) {
      best[level] = elapsed;
      writeSlot("best", best);
    }
    $("record").textContent =
      (s === "won" ? "ESCAPED" : "SIGNAL LOST") +
      "  /  " +
      timeText(elapsed) +
      "  /  " +
      modes[level];
  }
}
$("go").onclick = () => {
  if (mode === "pause") {
    audio();
    state("play");
    lock();
  } else startRun(null);
};
$("resume").onclick = () => startRun(saved);
document
  .querySelectorAll("[data-level]")
  .forEach((b, i) => (b.onclick = () => selectLevel(i)));
selectLevel(level);
sound = options.sound;
$("mute").textContent = sound ? "Sound on" : "Sound off";
$("mute").addEventListener("click", () => {
  options.sound = sound;
  writeSlot("options", options);
});
for (let i = 0; i < 59; i++) {
  let bar = document.createElement("b");
  bar.style.height =
    3 + Math.sin(i * 0.71) ** 2 * (6 + Math.sin(i * 0.155) ** 8 * 34) + "px";
  bar.style.animationDelay = -i * 0.23 + "s";
  $("soundwave").append(bar);
}
const music = {};
async function track(name) {
  const response = await fetch("media/" + name + ".ogg");
  const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  gain.gain.value = 0;
  source.connect(gain);
  gain.connect(mix);
  source.start();
  music[name] = gain;
}
function soundtrack() {
  for (const name of [
    "Exploration",
    "Dark",
    "Tense",
    "Unsettling",
    "cellar",
    "attic",
    "chase",
  ])
    track(name).catch((err) => console.warn(name, err.message));
}
function ambience() {
  if (!ctx) return;
  const active =
    mode === "play"
      ? alert > 0
        ? floor === 1
          ? "Tense"
          : "chase"
        : floor === 0
          ? "cellar"
          : floor === 2
            ? "attic"
            : powered
              ? "Dark"
              : "Exploration"
      : mode === "won"
        ? "Unsettling"
        : "";
  for (const name in music)
    music[name].gain.setTargetAtTime(
      name === active ? 0.32 : 0,
      ctx.currentTime,
      0.34,
    );
}
function call() {
  if (runId >= 0 || mode !== "play" || hidden || clock < lureAt) return;
  radioPoint = p.clone();
  delay = 2.2;
  lureAt = clock + 17;
  say("Signal opens here in 2 seconds. Move!", 2);
  tone(800, 900, 0.12);
}
$("lure").onclick = call;
function tickSignal(dt) {
  elapsed += dt;
  stageTime += dt;
  if (stageTime > 12) {
    stageTime = 0;
    checkpoint();
  }
  const wait = Math.max(0, Math.ceil(lureAt - clock));
  $("lure").textContent = wait ? wait + "s" : "Call";
  $("counter").textContent =
    timeText(elapsed) + (mobile ? "" : wait ? " · " + wait + "s" : " · Q Call");
  if (delay > 0 && (delay -= dt) <= 0) {
    lastKnown = radioPoint;
    alert = 6;
    repath = 0;
    tone(730, 440, 0.54, 0.12, "triangle");
  }
}
function tune() {
  if (!powered) return say("Restore power in Isolation first.");
  if (tuned) return say("Key safe · " + code);
  state("dial");
  frequency = 910 + (Number(code) % 143);
  $("slider").value = 880;
  signal();
  $("dial").showModal();
}
function signal() {
  let channel = Number($("slider").value),
    d = Math.abs(channel - frequency);
  $("freq").textContent = (channel / 10).toFixed(1) + " MHz";
  $("signal").firstElementChild.style.width = Math.max(3, 100 - d * 1.3) + "%";
  $("clue").textContent =
    d <= 2
      ? "Signal locked · decode now"
      : channel < frequency
        ? "Tune higher →"
        : "← Tune lower";
  $("decode").disabled = d > 2;
  tone(260 + channel * 0.2, 200, 0.053, 0.035);
}
function closeDial() {
  $("dial").close();
  state("play");
  lock();
}
$("slider").oninput = signal;
$("cancel").onclick = closeDial;
$("dial").oncancel = (ev) => {
  ev.preventDefault();
  closeDial();
};
$("decode").onclick = () => {
  if (Math.abs(Number($("slider").value) - frequency) > 2) return;
  tuned = true;
  closeDial();
  goal();
  checkpoint();
  say("“The safe, in my old office… " + code + ".”", 5);
  tone(340, 790, 0.66);
};
window.darPause = () => {
  for (let d of [$("puzzle"), $("journal")]) if (d.open) d.close();
  if (mode === "safe") $("safe").close();
  if (mode === "dial") $("dial").close();
  if (["play", "safe", "dial", "journal", "circuit"].includes(mode))
    state("pause");
  if (ctx) ctx.suspend();
};
window.darBack = () => {
  if (mode === "journal" || mode === "circuit") {
    closePanel();
    return true;
  }
  if (mode === "safe") {
    digit("×");
    return true;
  }
  if (mode === "dial") {
    closeDial();
    return true;
  }
  if (mode === "play") {
    state("pause");
    return true;
  }
  if (mode === "pause") return false;
  return mode === "caught";
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) darPause();
  else if (ctx) ctx.resume();
});
// Reuse the original GLB nodes, preserving the source transforms and material maps.
const models = {},
  loader = new GLTFLoader();
function asset(name, file) {
  return loader
    .loadAsync("assets/horror items/" + file + ".glb")
    .then((result) => {
      models[name] = result.scene;
      result.scene.updateMatrixWorld(true);
    });
}
function place(name, node, parent, x, y, z, span, rotation = 0) {
  const src = node ? models[name].getObjectByName(node) : models[name];
  if (!src) throw Error("Missing model " + node);
  const local = src.clone();
  local.applyMatrix4(src.parent ? src.parent.matrixWorld : new T.Matrix4());
  const bounds = new T.Box3().setFromObject(local),
    size = bounds.getSize(new V());
  let center = bounds.getCenter(new V());
  local.position.sub(center);
  const root = group(x, y, z, parent);
  root.add(local);
  root.scale.setScalar(span / Math.max(size.x, size.y, size.z));
  root.rotation.y = rotation;
  return root;
}
async function loadWard() {
  await Promise.all([
    asset("radio", "psx-style_horror_walkie-talkie"),
    asset("crib", "ps1_horror_hospital_crib"),
    asset("key", "psx_tower_key__rusty_radio_tower_key"),
    asset("puzzle", "retro_horror_-_puzzle_item_pack"),
    asset("kitchen", "ps1ps2_kitchen_props_assets_free"),
  ]);
  place("radio", null, radio, 0, 0, 0, 0.73);
  place("key", null, keyDisplay, 0, 0, 0, 0.44);
  for (const a of pickups) {
    a.obj.clear();
    place("puzzle", "BatteryCLow_2", a.obj, 0, 0, 0, 0.4);
    box(0, -0.24, 0, 0.32, 0.014, 0.32, gold, a.obj);
  }
  for (const [x, z] of cribs) {
    const bed = place("crib", null, scene, x, 0, z, 2.03);
    let dim = new T.Box3().setFromObject(bed).getSize(new V());
    if (dim.x > dim.z) bed.rotation.y = pi / 2;
    bed.position.y = dim.y * 0.5;
  }
  for (const [node, x, z, size, rot] of [
    ["Fridge", -8, -4, 1.88, pi / 2],
    ["Chair", -5, 7.6, 1, 0.3],
    ["Chair", 5, -7.8, 1, -0.7],
    ["Chair", 7.6, 4.5, 1, 2],
    ["Chair", -5, -1.8, 1, 1],
    ["Oven", 8, 1.55, 1.05, -pi / 2],
    ["Microwave", 4.4, 7.8, 0.62, pi],
    ["Can", -7.48, 7.8, 0.2, 0],
    ["Glass", -1.95, 4, 0.22, 0],
  ]) {
    let model = place("kitchen", node, scene, x, 0, z, size, rot);
    model.position.y =
      new T.Box3().setFromObject(model).getSize(new V()).y * 0.5 +
      (size < 0.8 ? 0.93 : 0);
  }
  await assemble();
  $("go").disabled = false;
  $("go").textContent = saved ? "New run" : "Enter house";
  $("resume").hidden = !saved;
}
window.addEventListener("load", () => {
  loadWard().catch((err) => {
    console.error(err);
    $("issue").hidden = false;
    $("issue").textContent = "Could not load house assets. " + err.message;
    $("go").textContent = "Retry";
    $("go").disabled = false;
    $("go").onclick = () => location.reload();
  });
  requestAnimationFrame(loop);
});
// Crossing a door costs time. Mira can force a door when her path reaches it.
const doors = [];
for (const [x, z] of [
  [-3, -6],
  [3, 0],
  [3, 6],
]) {
  const root = group(x, 0, z - 0.84),
    panel = box(0, 1.15, 0.84, 0.105, 2.3, 1.68, wood, root);
  for (const side of [-1, 1]) {
    box(side * 0.06, 1.66, 0.84, 0.04, 0.57, 0.91, iron, root);
    box(side * 0.087, 1.66, 0.84, 0.02, 0.48, 0.8, paint, root);
    for (let i = -2; i <= 2; i++)
      box(side * 0.104, 1.66, 0.84 + i * 0.14, 0.02, 0.5, 0.025, rust, root);
    oval(root, side * 0.1, 1.07, 1.48, 0.08, 0.062, 0.062, gold);
  }
  let door = item("door", x, 1.32, z, root, "Open door");
  door.open = false;
  door.amount = 0;
  doors.push(door);
}
function swing(door) {
  if (door.open) return;
  door.open = true;
  tone(195, 61, 0.82, 0.08, "triangle");
  if (dist(e, door) < 7 && grace <= 0 && alert < 0) {
    lastKnown = new V(door.x, 0, door.z);
    alert = 3;
    repath = 0;
  }
}
function doorway(a, b) {
  return doors.some(
    (d) =>
      !d.open && (a.x - d.x) * (b.x - d.x) < 0 && Math.abs(a.z - d.z) < 1.1,
  );
}
function moveDoors(dt) {
  for (let door of doors) {
    if (!door.open && dist(door, e) < 1.04) swing(door);
    if (door.open && door.amount < 1) {
      door.amount = Math.min(1, door.amount + dt * 1.65);
      door.obj.rotation.y =
        Math.sign(door.x) *
        Math.PI *
        0.5 *
        Math.sin(door.amount * Math.PI * 0.5);
    }
  }
}
