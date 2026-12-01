// VERDANT VALE — small visible effects on the world state. One job: the
// leaf bursts, floating coin texts and message toasts that actions produce.
// Pure state writes; the renderer reads them back each frame.
export function burst(state, x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    const a = state.random() * Math.PI * 2;
    state.particles.push({ x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 30, t: 0.6, kind: 'leaf', color });
  }
}

export function float(state, x, y, text, color) {
  state.floats.push({ x, y, text, color, t: 1.4 });
}

export function say(state, message) {
  state.message = message;
  state.messageT = 4;
}
