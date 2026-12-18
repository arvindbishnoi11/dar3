import { mobile, controls, stick } from "../ui/Touch.js";
import { renderHud, renderMenu } from "../ui/HUD.js";
import * as T from "three";
import {
  rooms,
  pos,
  room,
  scene,
  build,
  spots,
  V,
  doors,
} from "../levels/House.js";
import { index, visible, step } from "./NavigationSystem.js";
import * as ai from "./EnemyAI";
import {
  setup,
  restore,
  items,
  texts,
  exits,
  needs,
  tasks,
} from "./PuzzleManager";
import { hiss, sound, start, mix, listen, setVolume } from "./AudioManager";
const main = document.querySelector("main"),
  hud = document.querySelector("#hud"),
  renderer = new T.WebGLRenderer({ antialias: !mobile }),
  camera = new T.PerspectiveCamera(74, 1, 0.08, 38),
  p = new V(),
  dir = new V(),
  velocity = new V(),
  torch = new T.SpotLight(0xffebca, 32, 17, 0.54, 0.55, 1.45),
  bulb = new T.PointLight(0xffc788, 6, 9),
  levels = ["Easy", "Normal", "Hard"],
  slot = "frequency-v1";
let lookX = 0,
  lookY = 0,
  height = 1.64,
  stride = 0,
  bob = 0;
let s,
  mode = "home",
  difficulty = 1,
  quality = mobile ? 0 : 1,
  sensitivity = 1,
  volume = 0.55,
  light = true,
  yaw = 0,
  pitch = 0,
  hide,
  target,
  keys = {},
  energy = 1,
  foot = 0,
  msg = "",
  until = 0,
  selected = "",
  elapsed = 0,
  saveTime = 0,
  ready = false,
  wind = 0,
  exhausted = false;
scene.background = new T.Color(0x091116);
scene.fog = new T.FogExp2(0x10171a, 0.083);
scene.add(camera, bulb, new T.HemisphereLight(0xc6ddff, 0x958579, 1.05));
camera.add(torch, torch.target, new T.PointLight(0xffdbc1, 2.7, 5));
torch.target.position.z = -1;
document.body.append(renderer.domElement);
function resize() {
  renderer.shadowMap.enabled = quality === 2;
  torch.castShadow = quality === 2;
  torch.shadow.normalBias = 0.022;
  torch.shadow.bias = -0.0002;
  torch.shadow.mapSize.set(512, 512);
  renderer.setPixelRatio([0.7, 1, Math.min(1.4, devicePixelRatio)][quality]);
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
const prefs = JSON.parse(localStorage.getItem("receiver-settings") || "null");
if (prefs) {
  ({ volume, sensitivity, quality, difficulty } = prefs);
  setVolume(volume);
}
function preferences() {
  localStorage.setItem(
    "receiver-settings",
    JSON.stringify({ volume, sensitivity, quality, difficulty }),
  );
}
onresize = resize;
resize();
const touch = controls(
  (dx, dy) => {
    lookX += dx * 0.005 * sensitivity;
    lookY += dy * 0.005 * sensitivity;
  },
  (code, down) =>
    window.dispatchEvent(
      new KeyboardEvent(down ? "keydown" : "keyup", { code }),
    ),
);
let settingsBack;
function screen(id, ...args) {
  touch(false);
  mode = id;
  keys = {};
  renderMenu(main, ...args);
  if (id !== "home")
    main.insertAdjacentHTML(
      "beforeend",
      '<div class="credit">By Arvind Bishnoi</div>',
    );
}
function home() {
  screen(
    "home",
    `<b>◉ &nbsp; WLF &nbsp; / &nbsp; 71.4 MHz</b><h1>THE LAST<br>FREQUENCY</h1><footer>By Arvind Bishnoi · Headphones recommended</footer>`,
    {
      [ready ? "New Game" : "Tuning…"]: ready ? () => begin() : null,
      Continue:
        ready && localStorage.getItem(slot)
          ? () => begin(JSON.parse(localStorage.getItem(slot)))
          : null,
      ["Difficulty　 ‹ " + levels[difficulty] + " ›"]: () => {
        difficulty = (difficulty + 1) % 3;
        preferences();
        home();
      },
      Settings: () => settings(home),
      Credits: credits,
    },
    "",
  );
}
function credits() {
  screen(
    "credits",
    "<small>END OF TRANSMISSION</small><h1>Credits</h1><p>The Last Frequency<br>Music — Clement Panchout<br>House kit & props — DAR3 repository collection<br>Engine — Three.js</p>",
    { "Main Menu": home },
  );
}
function settings(back) {
  settingsBack = back;
  screen(
    "settings",
    `<b>Receiver controls</b><h1>Settings</h1><label>Volume　<input type=range value=${volume * 100}></label><label>Look sensitivity　<input type=range min=1 max=30 value=${sensitivity * 10}></label><label>Graphics　<select>${["Low", "Medium", "High"].map((n, i) => `<option ${i === quality ? "selected" : ""}>${n}</option>`).join("")}</select></label><p>${mobile ? "Left stick: move • Swipe: look • Hold Run or Low<br>Use: interact / leave hiding • Bag: inventory • Ⅱ: pause" : "WASD move • Mouse look • E use / leave hiding • F light<br>Shift run • Ctrl crouch • Tab inventory • G drop • Esc pause"}</p>`,
    {
      Back: () => {
        preferences();
        back();
      },
    },
  );
  let [v, m] = main.querySelectorAll("input");
  v.oninput = () => setVolume((volume = v.value / 100));
  m.oninput = () => (sensitivity = m.value / 10);
  main.querySelector("select").onchange = (e) => {
    quality = e.target.selectedIndex;
    resize();
  };
}
function save() {
  s.position = p.toArray();
  s.yaw = yaw;
  s.enemy = ai.e.toArray();
  localStorage.setItem(slot, JSON.stringify(s));
}
function begin(data) {
  hud.className = "";
  hud.style.boxShadow = "";
  for (let o of Object.values(exits)) o.position.y = o.userData.originY;
  for (let a of spots) if (a.type === "break") a.obj.visible = true;
  s = data || {
    day: 1,
    level: difficulty,
    bag: [],
    done: [],
    drops: {},
    open: [],
  };

  s.seconds ??= 0;
  restore(s);
  ai.reset();
  p.set(...pos(21));
  yaw = 0.51;
  pitch = -0.15;
  light = true;
  hide = null;
  selected = s.bag.at(-1);
  exhausted = false;
  energy = 1;
  velocity.setScalar(0);
  if (data) {
    p.fromArray(s.position);
    yaw = s.yaw;
    ai.e.fromArray(s.enemy);
  }
  bulb.position.set(...pos(room(p)));
  bulb.position.y += 2.88;
  save();
  play();
  say(
    `Day ${s.day} · ${s.day === 5 ? "Final transmission" : "The Caretaker is listening. Break sight before hiding."}`,
    4,
  );
}
function play() {
  lookX = lookY = 0;
  target = null;
  start();
  mode = "play";
  main.style.display = "none";
  keys = {};
  touch(true);
  if (mobile) return;
  renderer.domElement
    .requestPointerLock?.()
    ?.catch(() => say("Click to capture mouse"));
}
function pause() {
  save();
  screen("pause", "<b>Signal interrupted</b><h1>Paused</h1>", {
    Resume: play,
    Settings: () => settings(pause),
    Restart: () => begin(),
    "Main Menu": home,
  });
}
function say(text, d = 2.6) {
  msg = text;
  until = elapsed + d;
}
function captured() {
  touch(false);
  mode = "caught";
  document.exitPointerLock?.();
  sound(390, 1.8);
  hud.innerHTML = "";
  hud.className = "caught";
  setTimeout(() => {
    hud.className = "";
    if (s.day === 5) {
      localStorage.removeItem(slot);
      screen(
        "over",
        "<small>The Caretaker has your voice.</small><h1>GAME OVER</h1>",
        { Restart: () => begin(), "Main Menu": home },
        "center",
      );
    } else {
      s.day++;
      if (s.level === 2 && selected && !texts[selected]) {
        s.drops[selected] = p
          .clone()
          .add(new V(0, spots.find((a) => a.name === selected).lift, 0))
          .toArray();
        s.bag = s.bag.filter((n) => n !== selected);
      }
      s.position = pos(21);
      s.yaw = 0;
      s.enemy = pos(10);
      localStorage.setItem(slot, JSON.stringify(s));
      screen(
        "day",
        `<small>Transmission lost</small><h1>DAY ${s.day}</h1>`,
        { "Wake up": () => begin(s) },
        "center",
      );
    }
  }, 1550);
}
function inventory() {
  screen(
    "bag",
    `<small>Day ${s.day}　/　${rooms[room(p)]}</small><h2>Escape plans</h2><p>Entrance — hammer, front key, generator & attic transmitter<br>Garage — battery, starter, pliers & garage key → yard gate<br>Flood tunnel — generator, pump belt, cutters & basement key<br>Generator — fuse + pliers　·　Transmitter — coil + screwdriver</p><b>Restored: ${s.done.join(", ") || "none"}</b><p>${texts[selected] || "Select an item to hold. G drops it."}</p><section></section>`,
    {
      Resume: play,
    },
  );
  for (let n of s.bag) {
    let b = document.createElement("button");
    b.textContent = (selected === n ? "● " : "") + n;
    b.onclick = () => {
      selected = n;
      inventory();
    };
    main.querySelector("section").append(b);
  }
}
function open(a, enemy = false) {
  a.open = true;
  a.obj.visible = false;
  if (!s.open.includes(a.id)) s.open.push(a.id);
  sound(185, 0.72, a.p);
  if (!enemy) ai.noise(a.p, 7);
}
function use() {
  let a = target;
  if (hide) {
    hide = null;
    return;
  }
  if (!a) return;
  target = null;
  let n = a.name;
  if (a.type === "break") {
    a.obj.visible = false;
    hiss(0.47, 8900, 0.55);
    ai.noise(p, 22);
    say("Glass breaks");
    return;
  }
  if (a.type === "hide") {
    hide = a;
    light = false;
    yaw = Math.atan2(a.p.x - p.x, a.p.z - p.z);
    pitch = 0;
    return;
  }
  if (a.type === "door") {
    if (a.key && !s.bag.includes(n)) return say("Locked · Need " + n);
    open(a);
  } else if (a.type === "item") {
    s.bag.push(n);
    selected = n;
    delete s.drops[n];
    a.obj.visible = false;
    sound(820, 0.24);
    if (n === "Radio recorder") hiss(4, 4800, 0.14);
    say(texts[n] || "Collected · " + n, texts[n] ? 7 : 2);
  } else {
    let missing = needs(s, n);
    if (missing.length)
      return say(
        "Need " +
          missing
            .map(
              (k) =>
                k +
                (s.level === 0 && k in items
                  ? " (" + rooms[items[k]] + ")"
                  : ""),
            )
            .join(" + "),
        4,
      );
    if (n === "Transmitter") {
      let code = "";
      function dial() {
        screen(
          "dial",
          `<b>Emergency frequency · listen to the recorder</b><h1>${code.padEnd(3, "–")}</h1><section></section>`,
          { Cancel: play },
        );
        for (let i = 0; i <= 9; i++) {
          let b = document.createElement("button");
          b.textContent = i;
          b.onclick = () => {
            sound(200 + i * 50, 0.15);
            code += i;
            if (code.length < 3) return dial();
            play();
            if (code === "714") complete(n);
            else {
              say("No signal");
              ai.noise(p, 15);
            }
          };
          main.querySelector("section").append(b);
        }
      }
      dial();
    } else complete(n);
  }
  if (mode === "play") save();
}
function complete(n) {
  sound(300, 1);
  ai.noise(p, 12);
  s.done.push(n);
  restore(s);
  say(n + " restored");
  if (["Vehicle", "Tunnel", "Entrance"].includes(n)) {
    const record = "frequency-best-" + s.level + "-" + n;
    const seconds = Math.ceil(s.seconds),
      best = Math.min(
        seconds,
        Number(localStorage.getItem(record)) || Infinity,
      );
    localStorage.setItem(record, String(best));
    localStorage.removeItem(slot);
    touch(false);
    mode = "escaping";
    document.exitPointerLock?.();
    let startTime = performance.now();
    const door = exits[n],
      from = camera.position.clone(),
      end = new V(door.position.x, from.y, door.position.z + 2);
    hud.innerHTML = "";
    function escape(t) {
      let k = Math.min(1, (t - startTime) / 1200);
      door.position.y = door.userData.originY + Math.min(1, k * 2) * 3;
      camera.position.lerpVectors(from, end, k * k);
      camera.lookAt(end.x, end.y, end.z + 2);
      renderer.render(scene, camera);
      hud.style.background = `rgba(245,221,182,${k * k})`;
      if (k < 1) return requestAnimationFrame(escape);
      hud.style.background = "";
      screen(
        "won",
        `<small>${n}　/　Day ${s.day}</small><h1>YOU ESCAPED</h1><b>${levels[s.level]} · ${seconds}s / Best ${best}s</b><p>The house goes quiet. Then your voice comes over the radio.</p>`,
        { Credits: credits, "Main Menu": home },
        "center",
      );
    }
    requestAnimationFrame(escape);
  } else save();
}
function drop() {
  if (!selected || hide) return;
  let v = p.clone();
  step(v, -Math.sin(yaw) * 0.38, -Math.cos(yaw) * 0.38);
  v.y += spots.find((a) => a.name === selected).lift;
  s.drops[selected] = v.toArray();
  s.bag.splice(s.bag.indexOf(selected), 1);
  selected = s.bag.at(-1);
  restore(s);
  sound(465, 0.5);
  ai.noise(p, 17);
  save();
}
addEventListener("keydown", (ev) => {
  let k = ev.code;
  if (mode === "play" || (mode === "bag" && k === "Tab")) ev.preventDefault();
  if (ev.repeat) return;
  if (k === "Escape") return window.darBack();
  if (mode === "bag" && ["Tab", "Escape"].includes(k)) return play();
  if (mode !== "play") return;
  keys[k] = 1;

  if (k === "Tab") inventory();
  if (k === "KeyF" && !hide) light = !light;
  if (k === "KeyE") use();
  if (k === "KeyG") drop();
});
onkeyup = (e) => delete keys[e.code];
window.darBack = () => {
  if (mode === "home") return false;
  if (mode === "play") pause();
  else if (["pause", "bag", "dial"].includes(mode)) play();
  else if (mode === "settings") {
    preferences();
    settingsBack();
  } else if (["credits", "won", "over"].includes(mode)) home();
  return true;
};
window.darPause = () => {
  if (mode === "play") pause();
  else if (["bag", "dial"].includes(mode)) save();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) window.darPause();
});
onblur = () => {
  if (mode === "play") pause();
};
document.onpointerlockchange = () => {
  if (!mobile && !document.pointerLockElement && mode === "play") pause();
};
renderer.domElement.onclick = () => {
  if (mode === "play" && !document.pointerLockElement) play();
};
onmousemove = (e) => {
  if (
    !mobile &&
    mode === "play" &&
    (document.pointerLockElement || e.buttons === 1)
  ) {
    // Ignore cursor warp events on pointer-lock transitions.
    if (Math.abs(e.movementX) > 450 || Math.abs(e.movementY) > 450) return;
    lookX += e.movementX * 0.002 * sensitivity;
    lookY += e.movementY * 0.002 * sensitivity;
  }
};
function update(dt) {
  const blend = 1 - Math.exp(-65 * dt);
  yaw -= lookX * blend;
  pitch = T.MathUtils.clamp(pitch - lookY * blend, -1.45, 1.45);
  lookX *= 1 - blend;
  lookY *= 1 - blend;
  elapsed += dt;
  s.seconds += dt;
  wind -= dt;
  if (wind < 0) {
    wind = 6 + Math.random() * 9;
    hiss(5, 360, 0.26);
    sound(143, 0.85, new V(...pos(Math.floor(Math.random() * 36))));
  }
  if (energy < 0.03) exhausted = true;
  if (energy > 0.3) exhausted = false;
  let crouch = keys.ControlLeft || keys.KeyC,
    run = keys.ShiftLeft && !crouch && !exhausted,
    move = new V(
      stick.x + (keys.KeyD || 0) - (keys.KeyA || 0),
      0,
      stick.z + (keys.KeyS || 0) - (keys.KeyW || 0),
    )
      .clampLength(0, 1)
      .applyAxisAngle(new V(0, 1, 0), yaw);
  velocity.lerp(
    move.multiplyScalar(hide ? 0 : crouch ? 1.24 : run ? 5 : 2.72),
    1 - Math.exp(-16 * dt),
  );
  if (!hide) {
    step(p, velocity.x * dt, 0);
    step(p, 0, velocity.z * dt);
  }
  let walking = !hide && velocity.length() > 0.35;
  energy = T.MathUtils.clamp(
    energy + dt * (walking && run ? -0.19 : 0.105),
    0,
    1,
  );
  foot -= dt;
  if (walking && foot < 0) {
    foot = run ? 0.29 : 0.49;
    if (!crouch) sound(115, 0.14);
    if (run) ai.noise(p, 10);
  }
  camera.position.copy(p);
  if (hide) {
    let offset = hide.p.clone().sub(p);
    offset.y = 0;
    camera.position.addScaledVector(offset, hide.bed ? 0.75 : 0.87);
  }
  height = T.MathUtils.damp(height, crouch ? 0.94 : 1.64, 14, dt);
  stride += velocity.length() * dt * 4.6;
  bob = T.MathUtils.damp(bob, walking ? 0.021 : 0, 14, dt);
  camera.position.y += hide
    ? hide.bed
      ? 0.34
      : 1.19
    : height + bob * Math.sin(stride);
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  camera.getWorldDirection(dir);
  torch.visible = light;
  let r = room(p),
    [x, y, z] = pos(r);

  bulb.position.lerp(new V(x, y + 2.88, z), 1 - Math.exp(-6 * dt));
  bulb.intensity =
    8 + Math.sin(elapsed * 5) * 0.17 + (s.done.includes("Generator") ? 8 : 0);
  listen(p, yaw);
  for (let o of scene.children)
    if (
      o.isMesh &&
      !o.isInstancedMesh &&
      !o.userData.pickup &&
      !o.userData.door
    )
      o.visible =
        !(
          hide &&
          o.userData.wardrobe &&
          Math.abs(o.position.x - hide.p.x) < 0.1 &&
          Math.abs(o.position.z - hide.p.z) < 0.1 &&
          Math.abs(o.position.y - hide.p.y) < 1
        ) &&
        // Only cull after the fog has hidden the entire prop. Centre-based
        // floor cutoffs made tall furniture vanish while climbing stairs.
        o.position.distanceToSquared(p) < 900;
  target = null;
  let best = 0.73;
  for (let a of spots) {
    if (a.open || (a.obj && !a.obj.visible) || s.done.includes(a.name))
      continue;
    let v = a.p.clone().sub(camera.position),
      d = v.length(),
      score = v.normalize().dot(dir) - d * 0.04;
    if (d > 2.85 || score < best) continue;
    let end = a.p
      .clone()
      .addScaledVector(
        v,
        a.type === "hide" ? -1.22 : a.type === "door" ? -0.35 : -0.08,
      );
    if (!visible(camera.position, end)) continue;
    target = a;
    best = score;
  }
  if (
    ai.hunt(dt, p, camera.position, hide, s.level, s.day, sound, (a) =>
      open(a, true),
    )
  )
    return captured();
  if (elapsed > saveTime) {
    save();
    saveTime = elapsed + 4;
  }
  renderHud(hud, {
    s,
    r,
    hide,
    target,
    energy,
    selected,
    light,
    until,
    elapsed,
    msg,
    state: ai.state,
  });
}
let last = 0;
function loop(t) {
  let dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  mix(mode === "play", ai.state === "Chase");
  if (mode === "play") update(dt);
  else if (mode === "caught") {
    camera.lookAt(ai.e.x, ai.e.y + 2, ai.e.z);
    camera.rotateZ(0.15);
  }
  if (["play", "caught"].includes(mode)) renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
home();
build()
  .then(() => {
    setup();
    scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    for (let a of spots) if (a.obj) a.obj.userData.pickup = true;
    index();
    ready = true;
    if (mode === "home") home();
    requestAnimationFrame(loop);
  })
  .catch((e) => {
    console.error(e);
    main.textContent = "House pack failed to load: " + e.message;
  });
