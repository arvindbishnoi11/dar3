export const mobile =
  matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0;
export const stick = { x: 0, z: 0 };
export function controls(look, action) {
  if (!mobile) return () => {};
  document.body.classList.add("mobile");
  const pad = document.createElement("div");
  pad.id = "pad";
  document.body.append(pad);
  pad.innerHTML =
    `<div id="drag"></div><div id="stick"><span></span></div>` +
    Object.entries({
      Escape: "Ⅱ",
      Tab: "Bag",
      KeyF: "Light",
      KeyG: "Drop",
      KeyE: "Use",
      ShiftLeft: "Run",
      KeyC: "Low",
    })
      .map(([code, label]) => `<button data-code="${code}">${label}</button>`)
      .join("");
  const joy = pad.querySelector("#stick"),
    knob = joy.firstElementChild;
  let moveId, lookId, x, z;
  function move(e) {
    const r = joy.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dz = e.clientY - r.top - r.height / 2,
      scale = Math.max(r.width * 0.34, Math.hypot(dx, dz));
    stick.x = dx / scale;
    stick.z = dz / scale;
    knob.style.transform = `translate(${stick.x * r.width * 0.33}px,${stick.z * r.height * 0.33}px)`;
  }
  function reset() {
    moveId = lookId = null;
    stick.x = stick.z = 0;
    knob.style.transform = "";
  }
  pad.onpointerdown = (e) => {
    e.preventDefault();
    let el = e.target;
    el.setPointerCapture(e.pointerId);
    if (el === joy) {
      moveId = e.pointerId;
      move(e);
    } else if (el.id === "drag") {
      lookId = e.pointerId;
      x = e.clientX;
      z = e.clientY;
    } else if (el.dataset.code) action(el.dataset.code, true);
  };
  pad.onpointermove = (e) => {
    if (e.pointerId === moveId) move(e);
    if (e.pointerId === lookId) {
      look(e.clientX - x, e.clientY - z);
      x = e.clientX;
      z = e.clientY;
    }
  };
  pad.onlostpointercapture = (e) => {
    if (e.pointerId === moveId) {
      moveId = null;
      stick.x = stick.z = 0;
      knob.style.transform = "";
    }
    if (e.pointerId === lookId) lookId = null;
    if (e.target.dataset.code) action(e.target.dataset.code, false);
  };
  return (active) => {
    reset();
    pad.hidden = !active;
  };
}
