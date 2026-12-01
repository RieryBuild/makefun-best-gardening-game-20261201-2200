// VERDANT VALE — boot and the one loop. Input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. Screens: title, play, paused, year over.
//
// ?seed=N fixes the garden's randomness. ?shot=title|play|water|harvest
// (with &seed=N) stages that scene instead of running the loop — see
// shots.js runShotMode. Event sounds are mapped by audio.js playEvent.
import { BEST_KEY, STEP, VIEW_WIDTH, SIDE_PANEL_X, CROPS, seasonOfDay } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_YEAR_OVER, EVENT_GOAL } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SLEEP, ACTION_MUTE, ACTION_ACT, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio, playEvent } from './audio.js';
import { runShotMode } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, createRandom(seed + 7));
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ready. N sleeps.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    const s = world.state;
    s.gradeText = world.grade();
    if (s.coinsEarned > best) {
      best = s.coinsEarned;
      saveBest(best);
    }
    announce(`The year is done. ${s.gradeText}. ${s.coinsEarned} coins earned.`);
  }

  function sleep() {
    const events = world.endDay();
    audio.sleep();
    if (events & EVENT_YEAR_OVER) endYear();
    else announce(`Day ${world.state.day} — ${seasonOfDay(world.state.day).season.name}.`);
  }

  // Clicking the shop rows buys seeds; clicking a bed does the obvious thing.
  function shopHit(px, py) {
    if (px < SIDE_PANEL_X || px > VIEW_WIDTH - 16) return false;
    const y0 = 64 + 16 + 132 + 110 + 34;
    if (py < y0 - 12) return false;
    const index = Math.floor((py - (y0 - 12)) / 29);
    if (index < 0 || index >= CROPS.length) return false;
    const events = world.buySeed(CROPS[index].id);
    playEvent(audio, events);
    return true;
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) { startGame(); return; }
    if (screen !== SCREEN_PLAY) return;
    if (shopHit(click.x, click.y)) return;
    const bed = world.bedAt(click.x, click.y);
    if (bed) {
      const events = world.interact(bed);
      playEvent(audio, events);
      if (events & EVENT_GOAL) announce(world.state.message);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    // Apply a tapped seed key BEFORE any click is handled, so tap-6-then-
    // click plants the pumpkin — not whatever was selected a frame ago.
    const seedIndex = input.takeSeedKey();
    if (seedIndex >= 0 && seedIndex < CROPS.length) {
      world.state.selectedSeed = CROPS[seedIndex].id;
    }
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_SLEEP) sleep();
      if (actions & (ACTION_ACT | ACTION_CONFIRM)) {
        const bed = world.nearestBed();
        if (bed) playEvent(audio, world.interact(bed));
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, 0, 0);
      return;
    }
    const dir = input.direction();
    world.step(STEP, dir.x, dir.y);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const hover = input.hover();
    const hoverBed = screen === SCREEN_PLAY ? world.bedAt(hover.x, hover.y) : null;
    renderer.draw(world.state, screen, best, hoverBed);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Verdant Vale. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShotMode(shot, world, renderer);
else runGame();

// Read-only handle for local play-tests (screenshots + input checks): the
// state the game is in right now. Not used by the game itself.
window.__vale = {
  state: () => world.state,
  screen: () => (shot ? `shot:${shot}` : 'live'),
};
