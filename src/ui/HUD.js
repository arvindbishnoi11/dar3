import { rooms } from "../levels/House.js";
export function renderMenu(main, html, buttons = {}, cls = "pause") {
  document.exitPointerLock?.();
  main.hidden = false;
  main.style.display = "flex";
  main.className = cls;
  main.innerHTML = html;
  for (let [name, fn] of Object.entries(buttons)) {
    let b = document.createElement("button");
    b.textContent = name;
    b.disabled = !fn;
    b.onclick = fn;
    main.append(b);
  }
}

export function renderHud(
  hud,
  { s, r, hide, target, energy, selected, light, until, elapsed, msg, state },
) {
  let hint = hide
    ? "E · Leave hiding"
    : target
      ? "E · " +
        (target.type === "hide"
          ? "Hide · "
          : target.type === "door"
            ? "Open · "
            : "") +
        target.name
      : "";
  const html = `DAY ${s.day} / 5　·　${rooms[r]}<br><b>${state === "Chase" ? "RUN" : hide ? "Concealed" : "Find an exit"}</b><em>${light ? "◉ ON" : "○ OFF"}　${"▮".repeat(Math.ceil(energy * 10))}</em><article><i></i>${hint}<br><strong>${until > elapsed ? msg : ""}</strong></article><aside>${navigator.maxTouchPoints ? "Bag" : "Tab　Inventory"}　/　${selected || "Empty hands"}</aside>`;
  const output = navigator.maxTouchPoints ? html.replace("E ·", "Use ·") : html;
  if (hud.innerHTML !== output) hud.innerHTML = output;
  hud.style.boxShadow = hide ? "inset 0 0 12vw 14vw #000" : "";
}
