"use strict";
const $ = (s) => document.getElementById(s),
  T = THREE,
  V = T.Vector3,
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(70, 1, 0.035, 40);
const renderer = (() => {
  try {
    return new T.WebGLRenderer({ antialias: !navigator.maxTouchPoints });
  } catch (e) {
    $("issue").hidden = false;
    throw e;
  }
})();
document.body.prepend(renderer.domElement);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25, 1280 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
onresize = resize;
resize();
scene.fog = new T.FogExp2(0x172022, 0.085);
scene.background = scene.fog.color;
scene.add(cam);
cam.rotation.order = "YXZ";
const mobile =
  matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0;
$("help").innerHTML = mobile
  ? "Drag to look · Stick to move · Use to interact"
  : "WASD Move &nbsp; Shift Run &nbsp; Mouse Look<br>E Interact &nbsp; F Light &nbsp; Esc Pause";
const tex = new T.TextureLoader(),
  walls = [],
  items = [],
  cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 20, 16);
function put(parent, m, x, y, z) {
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
function group(x, y, z, parent = scene) {
  return put(parent, new T.Group(), x, y, z);
}
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, ...o }),
  lit = (color) => new T.MeshBasicMaterial({ color });
function mesh(g, m, x, y, z, parent = scene) {
  return put(parent, new T.Mesh(g, m), x, y, z);
}
function box(x, y, z, w, h, d, m, parent = scene) {
  let b = mesh(cube, m, x, y, z, parent);
  b.scale.set(w, h, d);
  return b;
}
function oval(parent, x, y, z, w, h, d, m) {
  let b = mesh(ball, m, x, y, z, parent);
  b.scale.set(w, h, d);
  return b;
}
function block(x, z, w, d) {
  walls.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
}
function solid(x, y, z, w, h, d, m) {
  block(x, z, w, d);
  return box(x, y, z, w, h, d, m);
}
function line(parent, pts, r, m) {
  let g = new T.TubeGeometry(
    new T.CatmullRomCurve3(pts.map((p) => new V(...p))),
    12,
    r,
    5,
    false,
  );
  return mesh(g, m, 0, 0, 0, parent);
}
function canvas(w, h, draw) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  let map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
function grime(base) {
  return canvas(512, 512, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 18000; i++) {
      let s = Math.random() ** 8 * 42 + 1;
      c.fillStyle = "rgba(25,16,8," + (0.03 + Math.random() * 0.12) + ")";
      c.fillRect(
        Math.random() * w,
        Math.random() * h,
        s * 0.35,
        s * (i % 11 ? 1 : 4),
      );
    }
  });
}
const plaster = mat(0xffffff, { map: grime("#b1ac93") }),
  paint = mat(0xffffff, { map: grime("#517470") }),
  iron = mat(0x302f29),
  rust = mat(0x775343, { map: grime("#dfceb2") }),
  wood = mat(0x695342),
  tile = mat(0x928b78),
  cloth = mat(0xffffff, { map: grime("#aca58c") }),
  dark = mat(0x161719),
  gold = lit(0xffd389),
  ruby = lit(0xff3821);
const atlas =
  "assets/horror houce&modular kits/modular-kit-horror-housev2-update/textures/LATEST_UPDATEV2_Modular_Kit_BaseColor.png";
tex.load(atlas, (t) => {
  for (let [m, x, y, size] of [
    [tile, 84, 219, 64],
    [wood, 83, 152, 64],
    [rust, 153, 6, 60],
  ]) {
    m.map = canvas(256, 256, (c) =>
      c.drawImage(t.image, x * 4, y * 4, size * 4, size * 4, 0, 0, 256, 256),
    );
    m.needsUpdate = true;
  }
});
function sign(
  text,
  x,
  y,
  z,
  rot = 0,
  w = 1.5,
  h = 0.33,
  bg = "#172524",
  fg = "#f5e3bc",
) {
  let map = canvas(512, 112, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 112);
    c.strokeStyle = fg;
    c.lineWidth = 3;
    c.strokeRect(6, 6, 500, 100);
    c.fillStyle = fg;
    c.font = "bold 58px monospace";
    c.textAlign = "center";
    c.fillText(text, 256, 77, 468);
  });
  let b = mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map }),
    x,
    y,
    z,
  );
  b.rotation.y = rot;
  return b;
}
function wall(x, z, w, d) {
  block(x, z, w, d);
  for (let [y, h, m, a] of [
    [2.25, 2.1, plaster, 0],
    [0.6, 1.2, paint, 0.01],
    [1.21, 0.07, wood, 0.04],
    [0.09, 0.18, iron, 0.05],
    [3.12, 0.13, rust, 0.05],
  ])
    box(x, y, z, w + a, h, d + a, m);
}
const names = [
  "Laundry",
  "Isolation",
  "Records",
  "Surgery",
  "Great hall",
  "Pharmacy",
  "Chapel",
  "Reception",
  "Office",
];
const pi = Math.PI,
  lights = [];
function light(x, y, z, color, power, range) {
  return put(scene, new T.PointLight(color, power, range, 1.65), x, y, z);
}
scene.add(new T.HemisphereLight(0xc1d8df, 0x938475, 0.62));
const torch = put(
  cam,
  new T.SpotLight(0xffedcd, 18, 14, 0.52, 0.7, 1.45),
  0.16,
  -0.13,
  0,
);
torch.target = group(0, 0, -5, cam);
const fill = put(cam, new T.PointLight(0xffedd9, 1.3, 4), 0, 0.1, 0);
for (let i = 0; i < 9; i++) {
  let x = ((i % 3) - 1) * 6,
    z = (Math.floor(i / 3) - 1) * 6;
  for (let a of [-2, 0, 2])
    for (let b of [-2, 0, 2]) box(x + a, -0.045, z + b, 2, 0.09, 2, tile);
  box(x, 3.34, z, 6, 0.08, 6, paint);
  if (x) wall(x + Math.sign(x) * 3, z, 0.18, 6);
  if (z) wall(x, z + Math.sign(z) * 3, 6, 0.18);
  if (x) {
    let s = Math.sign(x);
    for (let a of [-1, 1]) {
      wall(3 * s, z + a * 1.95, 0.18, 2.1);
      box(3 * s, 1.22, z + a * 0.91, 0.32, 2.44, 0.12, rust);
    }
    box(3 * s, 2.85, z, 0.23, 0.9, 1.85, paint);
    sign(names[i].toUpperCase(), 2.86 * s, 2.61, z, (-s * pi) / 2);
    if (z !== 6) {
      for (let a of [-1, 1]) wall(x + a * 1.95, z + 3, 2.1, 0.18);
      box(x, 2.85, z + 3, 1.84, 0.9, 0.22, wood);
    }
    // Barred windows
    box(8.88 * s, 1.94, z, 0.1, 1.72, 2.6, iron);
    box(8.81 * s, 1.94, z, 0.05, 1.56, 2.43, lit(0x52717c));
    for (let j = -4; j <= 4; j++)
      box(8.75 * s, 1.94, z + j * 0.29, 0.08, 1.65, 0.04, rust);
    box(8.73 * s, 1.94, z, 0.08, 0.06, 2.55, iron);
  } else {
    for (let s of [-1, 1]) {
      box(2.35 * s, 3, z, 0.11, 0.11, 6, rust);
      box(2.65 * s, 2.98, z, 0.19, 0.19, 6, iron);
      for (let a of [-2, 2]) box(2.49 * s, 3, z + a, 0.6, 0.08, 0.1, rust);
    }
  }
  let emergency = i === 4 || i === 1;
  box(x, 3.12, z, 1.75, 0.16, 0.45, iron);
  box(x, 3.02, z, 1.56, 0.06, 0.31, emergency ? ruby : lit(0xb1ccbf));
  if (!x)
    lights.push(
      light(x, 2.81, z, emergency ? 0xff3819 : 0xb8e6dc, emergency ? 11 : 6, 7),
    );
}
const exit = solid(0, 1.29, 8.81, 2.35, 2.58, 0.21, wood);
for (let s of [-1, 1]) {
  box(s * 0.54, 1.84, 8.69, 0.76, 0.74, 0.06, dark);
  box(s * 0.12, 1.1, 8.63, 0.07, 0.43, 0.09, rust);
}
sign("EXIT", 0, 2.84, 8.65, pi, 1.45, 0.42, "#64312a");
sign("ISOLATION", 0, 2.65, -8.87);
function item(type, x, y, z, obj, label) {
  let a = { type, x, y, z, obj, label };
  items.push(a);
  return a;
}
item("exit", 0, 1.5, 8.58, exit, "Open exit");
function table(x, z) {
  solid(x, 0.86, z, 1.85, 0.12, 0.83, wood);
  for (let a of [-0.8, 0.8])
    for (let b of [-0.32, 0.32])
      box(x + a, 0.42, z + b, 0.09, 0.84, 0.09, iron);
  for (let i = 0; i < 4; i++)
    box(
      x - 0.57,
      0.94 + i * 0.03,
      z,
      0.38,
      0.028,
      0.26,
      i % 2 ? cloth : rust,
    ).rotation.y = i * 0.22;
}
for (let [x, z] of [
  [-7, -7.8],
  [7, 1.8],
  [4.55, 7.8],
  [-7, 7.8],
  [1.7, -7.9],
  [-1.85, 4],
])
  table(x, z);
const cribs = [
  [-7.65, -1.6],
  [-7.65, 4.6],
  [7.5, -6.5],
  [-1.93, -4.9],
  [1.9, 1.4],
];
for (const [x, z] of cribs) block(x, z, 1.12, 2.17);
for (const [x, z] of [
  [-8, -4],
  [-5, 7.6],
  [5, -7.8],
  [7.6, 4.5],
  [-5, -1.8],
  [8, 1.55],
])
  block(x, z, 0.63, 0.62);
table(6, -8.06);
sign("RADIO", 6, 2.05, -8.86);
sign("OFFICE", 7.95, 2.38, 8.87, pi);
for (let [x, z] of [
  [-4.1, -8.35],
  [4.1, -8.35],
  [-4.2, 2.4],
  [4.2, 2.4],
  [1.96, 8.37],
]) {
  let face = z < 0 ? 1 : -1;
  let b = solid(x, 1.11, z, 1.1, 2.22, 0.74, paint);
  for (let a of [-0.25, 0.25]) {
    box(x + a, 1.1, z + face * 0.38, 0.48, 2.12, 0.06, iron);
    for (let j = 0; j < 6; j++)
      box(x + a, 1.86 - j * 0.055, z + face * 0.42, 0.33, 0.025, 0.02, dark);
    box(x + a, 1.04, z + face * 0.44, 0.045, 0.22, 0.05, rust);
  }
  item("hide", x, 1.35, z + face * 0.48, b, "Hide in locker");
}
const letters = [];
for (let [x, z, note] of [
  [-7, 7.8, "“Mira hid my name in the chapel.”"],
  [1.7, -7.9, "“They called us patients. We were sisters.”"],
  [-1.85, 4, "“Take all three letters. I can follow you out.”"],
]) {
  let paper = box(x + 0.33, 0.95, z, 0.38, 0.04, 0.31, lit(0xe9d6aa));
  box(0.05, 0.028, 0, 0.22, 0.12, 0.32, ruby, paper);
  let letter = item("note", x + 0.33, 0.96, z, paper, "Read letter");
  letter.note = note;
  letters.push(letter);
}
const pickups = [];
for (let [x, z] of [
  [-7, -7.8],
  [7, 1.8],
]) {
  let g = group(x, 1.18, z);
  box(0, 0, 0, 0.16, 0.36, 0.16, gold, g);
  for (let a of [-1, 1]) box(0, a * 0.19, 0, 0.19, 0.09, 0.19, iron, g);
  pickups.push(item("fuse", x, 1.18, z, g, "Take fuse"));
}
let panel = solid(0, 1.53, -8.68, 1.13, 1.32, 0.4, iron);
for (let a of [-1, 1]) box(a * 0.22, 1.53, -8.45, 0.18, 0.45, 0.08, rust);
let led = box(0, 2.02, -8.45, 0.32, 0.07, 0.05, ruby);
item("power", 0, 1.53, -8.39, panel, "Restore power");
let keypad = solid(7.95, 1.31, 8.65, 1.22, 1.33, 0.46, iron);
box(7.95, 1.35, 8.39, 0.82, 0.85, 0.09, paint);
sign("KEY SAFE", 7.95, 1.63, 8.33, pi, 0.7, 0.17);
for (let i = 0; i < 9; i++)
  box(
    7.95 + ((i % 3) - 1) * 0.12,
    1.38 - Math.floor(i / 3) * 0.12,
    8.32,
    0.075,
    0.075,
    0.03,
    cloth,
  );
item("code", 7.95, 1.3, 8.28, keypad, "Use key safe");
sign("← CHAPEL     OFFICE →", 0, 2.67, 3.04, 0, 3.1, 0.35);
box(0, 2.98, 3, 0.04, 0.64, 0.04, iron);
sign("← SURGERY   PHARMACY →", 0, 2.67, -2.95, 0, 3.1, 0.35);
box(0, 2.98, -3, 0.04, 0.64, 0.04, iron);
sign("← LAUNDRY    RECORDS →", 0, 2.32, -8.87, 0, 3.1, 0.3);
// Batch static architecture by material for integrated GPUs.
const batches = new Map();
for (let b of [...scene.children]) {
  if (b.geometry !== cube || b === led) continue;
  b.updateMatrix();
  let a = batches.get(b.material) || { position: [], normal: [], uv: [] };
  let g = cube.toNonIndexed().applyMatrix4(b.matrix);
  for (let k in a) a[k].push(...g.attributes[k].array);
  batches.set(b.material, a);
  scene.remove(b);
  g.dispose();
}
for (let [m, a] of batches) {
  let g = new T.BufferGeometry();
  for (let k in a)
    g.setAttribute(k, new T.Float32BufferAttribute(a[k], k === "uv" ? 2 : 3));
  mesh(g, m, 0, 0, 0);
}
let dust = new T.BufferGeometry();
dust.setAttribute(
  "position",
  new T.Float32BufferAttribute(
    Array.from(
      { length: 4200 },
      (_, i) => (Math.random() - 0.5) * (i % 3 === 1 ? 5 : 18),
    ),
    3,
  ),
);
const motes = put(
  scene,
  new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xded0ab,
      size: 0.014,
      transparent: true,
      opacity: 0.49,
    }),
  ),
  0,
  1.5,
  0,
);
// Mira
const ghost = group(0.63, 0, 0),
  head = group(0, 1.72, 0.085, ghost),
  arms = [];
const skin = mat(0x948e80),
  hair = mat(0x100e0d),
  dress = mat(0xd6d2c5, { map: grime("#b7aa97"), side: T.DoubleSide });
let shroud = new T.CylinderGeometry(1, 1, 1.59, 72, 32, true),
  pos = shroud.attributes.position;
for (let i = 0; i < pos.count; i++) {
  let y = pos.getY(i) + 0.795,
    a = Math.atan2(pos.getZ(i), pos.getX(i));
  let r =
    0.15 +
    0.2 * (1 - y / 1.59) ** 3 +
    0.049 * Math.sin(17 * a + y * 1.3) * (1.7 - y) +
    0.09 * Math.exp(-((y - 1.45) ** 2) / 0.009);
  pos.setXYZ(
    i,
    r * Math.cos(a),
    y + 0.04 + (y < 0.08 ? 0.06 * Math.sin(29 * a) : 0),
    r * 0.75 * Math.sin(a),
  );
}
shroud.computeVertexNormals();
mesh(shroud, dress, 0, 0, 0, ghost);
oval(ghost, 0, 1.49, 0, 0.264, 0.112, 0.16, dress);
oval(ghost, 0, 1.62, 0.04, 0.088, 0.16, 0.09, skin);
const fallback = oval(head, 0, 0, 0, 0.136, 0.215, 0.16, skin);
let scan = tex.load("scan.jpg");
scan.flipY = false;
scan.colorSpace = T.SRGBColorSpace;
fetch("mira.bin")
  .then((r) => r.arrayBuffer())
  .then((b) => {
    const g = new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(new Uint16Array(b, 0, 53052), 1));
    g.setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(b, 106104, 27837), 3),
    );
    g.setAttribute(
      "uv",
      new T.BufferAttribute(new Float32Array(b, 217452, 18558), 2),
    );
    let shade = Array.from(new Float32Array(b, 291684, 9279)).flatMap(
      (v, i) => {
        let attr = g.attributes.position,
          x = attr.getX(i),
          y = attr.getY(i);
        if (attr.getZ(i) > 1) {
          let socket =
            ((Math.abs(x) - 0.63) / 0.57) ** 2 + ((y - 1.61) / 0.43) ** 2;
          let mouth = (x / 0.49) ** 2 + ((y - 0.09) / 0.65) ** 2;
          v *= T.MathUtils.smoothstep(Math.min(socket, mouth), 0.45, 1.65);
        }
        return [v * 0.58, v * 0.9, v];
      },
    );
    g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
    g.computeVertexNormals();
    mesh(
      g,
      mat(0xeaffff, { map: scan, vertexColors: true }),
      0,
      -0.106,
      0,
      head,
    ).scale.set(0.093, 0.082, 0.084);
    fallback.visible = false;
  })
  .catch(() => {});
for (let s of [-1, 1]) {
  oval(head, s * 0.057, 0.027, 0.151, 0.0035, 0.004, 0.004, lit(0xffe4aa));
  let arm = group(s * 0.213, 1.485, 0, ghost);
  arms.push(arm);
  line(
    arm,
    [
      [0, 0, 0],
      [s * 0.07, -0.28, -0.02],
      [s * 0.076, -0.47, 0.06],
    ],
    0.071,
    dress,
  );
  line(
    arm,
    [
      [s * 0.076, -0.43, 0.04],
      [s * 0.084, -0.59, 0.1],
      [s * 0.1, -0.68, 0.125],
    ],
    0.039,
    skin,
  );
  oval(arm, s * 0.1, -0.71, 0.13, 0.044, 0.067, 0.023, skin);
  for (let i = 0; i < 5; i++)
    line(
      arm,
      [
        [s * (0.07 + i * 0.016), -0.74, 0.13],
        [s * (0.054 + i * 0.024), -0.81, 0.145],
        [s * (0.05 + i * 0.025), -0.86 + 0.012 * Math.abs(i - 2), 0.18],
      ],
      0.007,
      skin,
    );
  for (let i = 0; i < 32; i++) {
    let a = (i / 31) * 2.73 - 1.55,
      j = Math.random() * 0.038,
      u = s * (0.158 + j) * Math.cos(a),
      v = 0.18 * Math.sin(a);
    line(
      head,
      [
        [s * 0.015, 0.207, -0.015],
        [u * 0.76, 0.171, v * 0.85],
        [u, 0.01, v],
        [u * 1.12, -0.2, v + 0.03],
        [u * 1.3 + 0.02, -0.3 - Math.random() * 0.36, v + 0.1],
      ],
      0.006 + Math.random() * 0.011,
      hair,
    );
  }
}
oval(head, 0, 0.058, -0.046, 0.172, 0.184, 0.181, hair);

const shadowMap = canvas(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#000e");
  g.addColorStop(1, "#0000");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
let shadeMat = new T.MeshBasicMaterial({
  map: shadowMap,
  transparent: true,
  depthWrite: false,
});
function shadow(x, z, w, h) {
  let a = mesh(new T.PlaneGeometry(w, h), shadeMat, x, 0.009, z);
  a.rotation.x = -pi / 2;
  return a;
}
for (let [x, z, r, t] of walls)
  if (r - x < 3 && t - z < 3)
    shadow((x + r) / 2, (z + t) / 2, r - x + 1.2, t - z + 1.2);
let under = shadow(0, 0, 1.5, 1.25);
let codeLabel,
  code,
  fuses,
  powered,
  key,
  night,
  mode = "intro",
  hidden = false,
  target,
  yaw = 0,
  pitch = 0,
  stamina = 1,
  time = 0,
  notice = 0,
  alert = 0,
  grace = 0,
  patrol = 0,
  catchTime = 0,
  clock = 0;
let keys = {},
  joy = [0, 0],
  lastKnown,
  waypoint,
  repath = 0,
  entry = "",
  sound = true,
  ctx,
  mix,
  drone,
  step = 0;
const p = cam.position,
  e = ghost.position,
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function audio() {
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  soundtrack();
  mix = ctx.createGain();
  mix.connect(ctx.destination);
  mix.gain.value = sound ? 0.65 : 0;
  drone = ctx.createGain();
  drone.gain.value = 0.06;
  drone.connect(mix);
  for (let f of [46, 46.5, 69, 92.3]) {
    let o = ctx.createOscillator();
    o.frequency.value = f;
    o.connect(drone);
    o.start();
  }
}
function tone(f, end, d, v = 0.16, type = "sine") {
  if (!ctx) return;
  let o = ctx.createOscillator(),
    g = ctx.createGain(),
    n = ctx.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f, n);
  o.frequency.exponentialRampToValueAtTime(end, n + d);
  g.gain.setValueAtTime(0.001, n);
  g.gain.linearRampToValueAtTime(v, n + 0.018);
  g.gain.exponentialRampToValueAtTime(0.001, n + d);
  o.connect(g);
  g.connect(mix);
  o.start();
  o.stop(n + d);
}
$("mute").onclick = () => {
  sound = !sound;
  $("mute").textContent = sound ? "Sound on" : "Sound off";
  if (mix) mix.gain.value = sound ? 0.65 : 0;
};
function say(s, d = 3) {
  $("msg").textContent = s;
  notice = clock + d;
}
function clear(x, z, r = 0.24) {
  return !walls.some(
    ([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r,
  );
}
function visible(a, b, r = 0.035) {
  let count = Math.ceil(dist(a, b) / 0.09);
  for (let i = 1; i < count; i++)
    if (
      !clear(
        a.x + ((b.x - a.x) * i) / count,
        a.z + ((b.z - a.z) * i) / count,
        r,
      )
    )
      return false;
  return true;
}
function move(a, x, z) {
  if (
    (a !== p ||
      !doors.some(
        (d) =>
          d.amount < 0.72 &&
          Math.abs(a.x + x - d.x) < 0.28 &&
          Math.abs(a.z - d.z) < 1.07,
      )) &&
    clear(a.x + x, a.z)
  )
    a.x += x;
  if (clear(a.x, a.z + z)) a.z += z;
}
// Breadth-first route around furniture and through open doorways.
const nav = new Map();
for (let x = -17; x <= 17; x++)
  for (let z = -17; z <= 17; z++) {
    if (clear(x / 2, z / 2, 0.27)) nav.set(x * 100 + z, new V(x / 2, 0, z / 2));
  }
function nearest(a) {
  let best = Infinity,
    id;
  for (let [k, v] of nav) {
    let d = dist(a, v);
    if (d < best) {
      id = k;
      best = d;
    }
  }
  return id;
}
function route(a, b) {
  if (visible(a, b, 0.25)) return b;
  let start = nearest(a),
    end = nearest(b),
    q = [start],
    seen = new Map([[start, null]]);
  for (let k of q) {
    if (k === end) break;
    for (let n of [k + 1, k - 1, k + 100, k - 100])
      if (nav.has(n) && !seen.has(n)) {
        seen.set(n, k);
        q.push(n);
      }
  }
  if (!seen.has(end)) return nav.get(start);
  while (end !== start && !visible(a, nav.get(end), 0.25)) end = seen.get(end);
  return nav.get(end);
}
const path = [
  [0, 0],
  [6, 0],
  [6, 6],
  [0, 6],
  [-6, 6],
  [-6, 0],
  [-6, -6],
  [0, -6],
  [6, -6],
  [6, 0],
  [0, 0],
  [0, -6],
].map(([x, z]) => new V(x, 0, z));
function goal() {
  keyDisplay.visible = key;
  houseGoal();
}
function spawn() {
  ghost.visible = under.visible = true;
  miraDelay = 0;
  delay = 0;
  lureAt = 0;
  p.set(0, 1.6, 6.95);
  yaw = pitch = 0;
  stamina = 1;
  hidden = false;
  $("bars").hidden = true;
  e.set(-6, 0, -6);
  patrol = 7;
  alert = 0;
  grace = 5;
  repath = 0;
  torch.visible = true;
  say(
    night === 1
      ? "Map · Choose an escape plan. Run and she’ll hear you."
      : "She remembers your footsteps.",
    4,
  );
  goal();
}
function begin() {
  for (let d of doors) {
    d.open = false;
    d.amount = 0;
    d.obj.rotation.y = 0;
  }
  night = 1;
  fuses = 0;
  key = powered = false;
  led.material = ruby;
  if (codeLabel) {
    scene.remove(codeLabel);
    codeLabel.material.map.dispose();
    codeLabel.material.dispose();
    codeLabel.geometry.dispose();
  }
  code = String(100 + Math.floor(Math.random() * 900));
  codeLabel = sign("SAFE   " + code, 0, 0.64, -8.87, 0, 1.28, 0.34);
  codeLabel.visible = false;
  [...letters, ...pickups].forEach((a) => (a.obj.visible = true));
  spawn();
}
function state(s) {
  mode = s;
  phase(s);
  $("map").hidden = s !== "play" || runId >= 0;
  keys = {};
  joy = [0, 0];
  $("knob").style.transform = "";
  let menu = ["intro", "pause", "won", "lost"].includes(s);
  $("menu").hidden = !menu;
  $("hud").hidden = s !== "play";
  $("pause").hidden = s !== "play";
  $("touch").hidden = !mobile || s !== "play";
  if (s !== "play" && s !== "caught" && document.pointerLockElement)
    document.exitPointerLock();
  if (menu && s !== "intro") {
    let win = s === "won",
      pause = s === "pause";
    $("title").innerHTML = pause
      ? "PAUSED"
      : win
        ? "Day<br><i>Break</i>"
        : "STILL <i>HERE</i>";
    $("story").textContent = pause
      ? "Your progress is saved. Open the map to switch escape plans."
      : win
        ? "The lock gives way. Outside, a phone rings. “Why did you leave me in there?”"
        : "At sunrise, the staff find a new name on the admissions board. Yours.";
    $("go").textContent = pause ? "Resume" : "Play again";
    $("red").style.opacity = 0;
  }
  if (s === "won" && letters.every((a) => !a.obj.visible))
    $("story").textContent =
      "Three letters in your pocket. Two shadows on the road. For the first time in forty years, Mira walks beside you.";
  if (drone) drone.gain.value = menu ? 0.015 : 0.06;
}
function lock() {
  if (!mobile && document.body.requestPointerLock)
    document.body.requestPointerLock()?.catch(() => {});
}
$("pause").onclick = () => state("pause");
document.onpointerlockchange = () => {
  if (!document.pointerLockElement && mode === "play" && !mobile)
    state("pause");
};
onblur = () => {
  if (mode === "play") state("pause");
};
function choose() {
  let dir = cam.getWorldDirection(new V()),
    best = 0.63,
    found;
  for (let a of items) {
    if (a.type === "door" && a.open) continue;
    if (a.type === "loot" && bag[a.id]) continue;
    if (a.type !== "door" && doorway(p, a)) continue;
    if (["fuse", "note"].includes(a.type) && !a.obj.visible) continue;
    let ray = new V(a.x, a.y, a.z).sub(p),
      d = ray.length(),
      score = ray.normalize().dot(dir) - d * 0.045;
    if (
      d < 2.35 &&
      score > best &&
      (["fuse", "note", "radio", "stairs", "loot", "station"].includes(
        a.type,
      ) ||
        visible(p, a, 0))
    ) {
      best = score;
      found = a;
    }
  }
  return found;
}
function interact() {
  if (runId >= 0) return;
  if (mode !== "play") return;
  if (hidden) {
    hidden = false;
    $("bars").hidden = true;
    return;
  }
  let a = choose();
  if (!a) return;
  switch (a.type) {
    case "loot":
    case "station":
    case "stairs":
      return useEstate(a);
    case "door":
      swing(a);
      return;
    case "radio":
      return tune();
    case "note":
      a.obj.visible = false;
      say(a.note, 5);
      break;
    case "hide":
      if (alert > 2 && visible(e, p) && dist(e, p) < 5)
        return say("She can see you. Break sight first!");
      hidden = true;
      $("bars").hidden = false;
      torch.visible = false;
      say("Stay quiet.");
      break;
    case "fuse":
      a.obj.visible = false;
      fuses++;
      say("Fuse recovered");
      break;
    case "power":
      if (fuses < 2) return say("Two fuses required");
      powered = true;
      codeLabel.visible = false;
      led.material = gold;
      say(tuned ? "Power restored." : "A voice crackles in Records.", 4);
      break;
    case "code":
      if (key) return say("You have the exit key");
      if (!powered) return say("No power. Check Isolation.");
      if (!tuned) return say("Tune the radio in Records.");
      state("safe");
      entry = "";
      $("digits").textContent = "---";
      $("safe").showModal();
      break;
    case "exit":
      if (!key) return say("The exit key is in the Office safe.");
      if (!bag.tool) return say("The chain needs a crank from upstairs.");
      return startBreakout(0);
  }
  tone(680, 230, 0.32);
  goal();
  checkpoint();
}
function digit(k) {
  if (mode !== "safe") return;
  tone(550, 530, 0.09);
  if (k === "×" || k === "Escape") {
    $("safe").close();
    state("play");
    lock();
    return;
  }
  if (k === "⌫" || k === "Backspace") entry = entry.slice(0, -1);
  else if (/^\d$/.test(k)) entry += k;
  $("digits").textContent = entry.padEnd(3, "-");
  if (entry.length === 3) {
    key = entry === code;
    digit("×");
    goal();
    checkpoint();
    say(key ? "Exit key recovered" : "Wrong code. She heard that.");
    if (!key) {
      alert = 5;
      lastKnown = p.clone();
      repath = 0;
      tone(160, 50, 0.7);
    }
  }
}
for (let k of "123456789×0⌫") {
  let b = document.createElement("button");
  b.textContent = k;
  b.onclick = () => digit(k);
  $("pad").append(b);
}
$("safe").oncancel = (ev) => {
  ev.preventDefault();
  digit("×");
};
function flash() {
  if (!hidden) {
    torch.visible = !torch.visible;
    tone(220, 90, 0.08);
  }
}
onkeydown = (ev) => {
  if (ev.repeat) return;
  if (mode === "safe") return digit(ev.key);
  if (mode !== "play") return;
  keys[ev.code] = true;
  if (ev.code === "KeyE") interact();
  if (ev.code === "KeyQ") call();
  if (ev.code === "KeyM" && runId < 0) showMap();
  if (ev.code === "KeyF") flash();
  if (ev.code === "Escape" || ev.code === "KeyP") state("pause");
};
onkeyup = (ev) => (keys[ev.code] = false);
function look(x, y) {
  yaw -= x;
  pitch = T.MathUtils.clamp(pitch - y, -1.35, 1.35);
}
onmousemove = (ev) => {
  if (mode === "play" && document.pointerLockElement)
    look(ev.movementX * 0.0023, ev.movementY * 0.0023);
};
let surface = renderer.domElement;
surface.onpointerdown = (ev) => {
  if (mode !== "play") return;
  if (!mobile && document.pointerLockElement) return;
  if (!mobile) lock();
  surface.setPointerCapture(ev.pointerId);
  let x = ev.clientX,
    y = ev.clientY;
  surface.onpointermove = (m) => {
    if (surface.hasPointerCapture(m.pointerId) && mode === "play") {
      look((m.clientX - x) * 0.005, (m.clientY - y) * 0.005);
      x = m.clientX;
      y = m.clientY;
    }
  };
};
$("stick").onpointerdown = (ev) => {
  let b = $("stick"),
    r = b.getBoundingClientRect();
  b.setPointerCapture(ev.pointerId);
  b.onpointermove = (m) => {
    let x = m.clientX - r.left - 52,
      y = m.clientY - r.top - 52,
      k = Math.max(36, Math.hypot(x, y));
    joy = [x / k, -y / k];
    $("knob").style.transform =
      "translate(" + (36 * x) / k + "px," + (36 * y) / k + "px)";
  };
  b.onpointermove(ev);
  b.onlostpointercapture = () => {
    b.onpointermove = null;
    joy = [0, 0];
    $("knob").style.transform = "";
  };
};
$("run").onpointerdown = (m) => {
  $("run").setPointerCapture(m.pointerId);
  keys.ShiftLeft = true;
};
$("run").onlostpointercapture = () => (keys.ShiftLeft = false);
$("use").onclick = interact;
$("lamp").onclick = flash;
function update(dt) {
  if (runId >= 0) return finalUpdate(dt);
  clock += dt;
  tickSignal(dt);
  moveDoors(dt);
  grace -= dt;
  let x = joy[0] + (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0),
    z = joy[1] + (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  let mag = Math.hypot(x, z),
    walking = mag > 0.08 && !hidden,
    running = walking && (keys.ShiftLeft || keys.ShiftRight) && stamina > 0.03;
  stamina = T.MathUtils.clamp(stamina + dt * (running ? -0.21 : 0.115), 0, 1);
  $("energy").style.transformOrigin = "left";
  $("energy").style.transform = "scaleX(" + stamina + ")";
  if (walking) {
    let sp = (dt * (running ? 4.5 : 2.35)) / Math.max(1, mag);
    move(
      p,
      (x * Math.cos(yaw) - z * Math.sin(yaw)) * sp,
      (-z * Math.cos(yaw) - x * Math.sin(yaw)) * sp,
    );
    step += dt * (running ? 12 : 8);
    if (step > pi) {
      step -= pi;
      tone(100, 34, 0.18, running ? 0.24 : 0.11);
    }
  }
  p.y =
    1.59 + (walking ? Math.sin(step * 2) * 0.027 : Math.sin(time * 2) * 0.005);
  cam.rotation.set(pitch, yaw, 0);
  target = choose();
  $("action").textContent = hidden
    ? mobile
      ? "USE · Leave hiding spot"
      : "[E] Leave hiding spot"
    : target
      ? (mobile ? "USE · " : "[E] ") + target.label
      : "";
  $("area").textContent =
    floors[floor].split(" · ")[0] +
    " · " +
    names[Math.round(p.x / 6) + 1 + 3 * (Math.round(p.z / 6) + 1)];
  if (clock > notice) $("msg").textContent = "";
  if (miraDelay > 0) {
    miraDelay -= dt;
    $("red").style.opacity = 0;
    if (miraDelay <= 0) {
      ghost.visible = under.visible = true;
      tone(92, 39, 0.8);
    }
    return;
  }
  let d = dist(p, e),
    seen =
      !hidden &&
      d < (torch.visible ? 9 : 4.6) &&
      !doorway(e, p) &&
      visible(e, p);
  alert -= dt;
  if (grace <= 0 && (seen || (running && d < 10))) {
    lastKnown = p.clone();
    if (alert <= 0) {
      tone(90, 400, 0.65, 0.095, "triangle");
      repath = 0;
    }
    alert = seen ? 3.8 : 2.9;
  }
  let chasing = alert > 0,
    dest = chasing ? lastKnown : path[patrol];
  if (dist(e, dest) < 0.32) {
    if (!chasing) patrol = (patrol + 1) % path.length;
    else if (!seen) alert = 0;
    repath = 0;
  }
  repath -= dt;
  if (repath <= 0) {
    waypoint = route(e, dest);
    repath = 0.22;
  }
  let len = dist(e, waypoint),
    speed = Math.min(
      len,
      dt *
        (chasing
          ? [1.72, 2.52, 3.22][level] + night * 0.12
          : [0.92, 1.26, 1.55][level]),
    );
  if (len > 0.01) {
    let dx = (waypoint.x - e.x) / len,
      dz = (waypoint.z - e.z) / len;
    move(e, dx * speed, dz * speed);
    ghost.rotation.y = Math.atan2(dx, dz);
  }
  $("red").style.opacity = chasing ? 0.27 + 0.13 * Math.sin(time * 9) : 0;
  drone.gain.value = 0.046 + Math.max(0, 1 - d / 9) * 0.085;
  if (chasing && Math.floor(clock * 2) !== Math.floor((clock - dt) * 2))
    tone(86, 38, 0.24, 0.24);
  if (!hidden && grace <= 0 && d < 0.85 && !doorway(e, p) && visible(e, p)) {
    if (bag.medicine && !bag.used) {
      bag.used = true;
      visit(floor);
      say("Medicine used · You escaped her grip.");
      checkpoint();
      return;
    }
    state("caught");
    catchTime = 0;
    tone(490, 36, 1, 0.18, "sawtooth");
    tone(1100, 60, 1.2, 0.1);
    torch.visible = true;
  }
}
let prev = performance.now();
function loop(now) {
  let dt = Math.min(0.06, (now - prev) / 1000);
  prev = now;
  time += dt;
  if (mode === "intro") {
    p.set(-1.52, 1.43, 6.85);
    cam.rotation.set(-0.055, 0.064 + Math.sin(time * 0.22) * 0.04, 0);
    e.set(-0.08, 0.01, 3.48);
    ghost.rotation.y = -0.39;
  } else if (mode === "play") update(dt);
  else if (mode === "caught") {
    catchTime += dt;
    ghost.rotation.y = Math.atan2(p.x - e.x, p.z - e.z);
    p.set(
      e.x + Math.sin(ghost.rotation.y) * 0.58,
      1.74,
      e.z + Math.cos(ghost.rotation.y) * 0.58,
    );
    cam.lookAt(e.x, 1.74, e.z);
    cam.rotation.z = 0.043 * Math.sin(time * 48);
    if (catchTime > 1.25) {
      if (night >= (level === 2 ? 1 : 3)) state("lost");
      else {
        night++;
        if (runId >= 0) {
          startBreakout(runId);
        } else {
          visit(1, false);
          spawn();
        }
        state("play");
        checkpoint();
        if (!mobile && !document.pointerLockElement) state("pause");
      }
    }
  }
  fill.intensity = mode === "caught" ? 0.14 : 1.3;
  torch.intensity = mode === "caught" ? 0.32 : mode === "intro" ? 10 : 19;
  for (let a of hotspots) if (a.obj.visible) a.obj.rotation.y = time;
  lights[1].intensity =
    8 + Math.sin(time * 4) * 2 + (Math.sin(time * 17) > 0.93 ? 6 : 0);
  head.rotation.z = Math.sin(time * 1.6) * 0.12 - 0.17;
  head.rotation.x = 0.12 * Math.sin(time);
  ghost.position.y = 0.015 + 0.027 * Math.sin(time * 3);
  arms.forEach(
    (a, i) =>
      (a.rotation.x =
        (alert > 0 || mode === "caught" ? -1.31 : -0.17) +
        Math.sin(time * 3 + i * pi) * 0.16),
  );
  under.position.set(e.x, 0.01, e.z);
  motes.rotation.y = time * 0.011;
  pickups.forEach((a) => (a.obj.rotation.y = time));
  ambience();
  radio.rotation.y = Math.sin(time * 0.8) * 0.24;
  keyDisplay.rotation.y = time;
  renderer.render(scene, cam);
  requestAnimationFrame(loop);
}
