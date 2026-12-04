// The room's light drives the site theme. Closing the curtains raises --d
// (0 = daylight, 1 = dark room); text colours flip once the room is dark enough.

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function darkness(closed: number, block: number) {
  const s = clamp01((closed - 0.15) / 0.8);
  return block * s * s * (3 - 2 * s);
}

let lastNight = -1;

export function applyLight(closed: number, block: number) {
  const d = darkness(closed, block);
  const root = document.documentElement;
  root.style.setProperty("--d", d.toFixed(3));
  root.style.setProperty("--open", (1 - closed).toFixed(3));
  const night = d > 0.5 ? 1 : 0;
  if (night !== lastNight) {
    lastNight = night;
    root.style.setProperty("--t", String(night));
    root.classList.toggle("night", night === 1);
  }
  return d;
}
