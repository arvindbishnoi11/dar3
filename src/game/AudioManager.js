let ctx,
  gain,
  tracks = [],
  volume = 0.55;
export function setVolume(v) {
  volume = v;
  if (gain) gain.gain.value = v;
}
export function start() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  gain = ctx.createGain();
  gain.connect(ctx.destination);
  setVolume(volume);
  for (let n of ["Exploration", "Tense"]) {
    let a = new Audio("/" + n + ".ogg");
    a.loop = true;
    a.volume = 0;
    a.play().catch(console.warn);
    tracks.push(a);
  }
}
export function mix(active, chase) {
  tracks.forEach(
    (a, i) =>
      (a.volume +=
        ((active && +chase === i ? volume * 0.58 : 0) - a.volume) * 0.035),
  );
}
export function sound(f, d, at) {
  if (!ctx) return;
  let o = ctx.createOscillator(),
    g = ctx.createGain(),
    pan = ctx.createPanner();
  pan.panningModel = "equalpower";
  if (at) pan.setPosition(at.x, at.y + 1, at.z);
  o.type = "triangle";
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(f * 0.25, ctx.currentTime + d);
  g.gain.value = 0.45;
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d);
  o.connect(g);
  if (at) g.connect(pan).connect(gain);
  else g.connect(gain);
  o.start();
  o.stop(ctx.currentTime + d);
}
export function listen(p, yaw) {
  if (ctx) {
    ctx.listener.setPosition(p.x, p.y, p.z);
    ctx.listener.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0);
  }
}
// Filtered noise covers radio hiss, wind and short bursts of broken glass.
export function hiss(seconds, cutoff, strength) {
  if (!ctx) return;
  const source = ctx.createBufferSource(),
    buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * seconds),
      ctx.sampleRate,
    ),
    values = buffer.getChannelData(0),
    filter = ctx.createBiquadFilter(),
    level = ctx.createGain();
  for (let i = 0; i < values.length; i++) values[i] = 2 * Math.random() - 1;
  source.buffer = buffer;
  filter.frequency.value = cutoff;
  level.gain.value = 0;
  level.gain.linearRampToValueAtTime(strength, ctx.currentTime + seconds * 0.1);
  level.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  source.connect(filter).connect(level).connect(gain);
  source.start();
}
