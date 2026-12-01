// VERDANT VALE — keyboard + mouse. One job: turn keys and clicks into the
// actions main.js reads each frame. WASD/arrows walk, 1–6 pick a seed,
// Space acts on the nearest bed, N sleeps, P pauses, M mutes, click acts.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SLEEP = 4;
export const ACTION_MUTE = 8;
export const ACTION_ACT = 16;
export const ACTION_BUY_PREFIX = 32;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;
  let hover = { x: -1, y: -1 };
  // Seed picks are events, not held keys: a quick tap of '6' must still
  // select the pumpkin even if no frame runs while the key is down.
  let seedPressed = -1;

  function key(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = key(e);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k >= '1' && k <= '6') seedPressed = Number(k) - 1;
    if (k === ' ' || k === 'Enter') actions |= ACTION_CONFIRM;
    if (k === 'p' || k === 'Escape') actions |= ACTION_PAUSE;
    if (k === 'n') actions |= ACTION_SLEEP;
    if (k === 'm') actions |= ACTION_MUTE;
    if (k === 'e' || k === 'f') actions |= ACTION_ACT;
  });
  window.addEventListener('keyup', (e) => keys.delete(key(e)));
  window.addEventListener('blur', () => keys.clear());

  function point(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', (e) => { hover = point(e); });
  // mousedown only — a click event after it would queue the same point a
  // second time and double-fire (e.g. buy two seeds for one click).
  canvas.addEventListener('mousedown', (e) => { click = point(e); });

  return {
    direction() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) x += 1;
      if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    // Which seed key (1-6) was tapped since the last read, if any.
    takeSeedKey() {
      const out = seedPressed;
      seedPressed = -1;
      return out;
    },
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    takeClick() {
      const out = click;
      click = null;
      return out;
    },
    hover() {
      return hover;
    },
  };
}
