import './style.css';
import { draw } from './draw.ts';
import { H, W, type Game, type Input, baublesLeft, newGame, step } from './game.ts';
import { FLOOR } from './levels.ts';

const BEST_KEY = 'feline-havoc-best';
const BEST_TIME_KEY = 'feline-havoc-best-time';
const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const DOWN = ['ArrowDown', 'KeyS'];
const JUMP = ['ArrowUp', 'KeyW', 'Space'];
const KEYS_WE_USE = [...LEFT, ...RIGHT, ...DOWN, ...JUMP];

function need<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
}

const canvas = need<HTMLCanvasElement>('#stage');
const context = canvas.getContext('2d');
if (!context) throw new Error('No 2D canvas');
const ctx: CanvasRenderingContext2D = context;
const dpr = Math.min(2, window.devicePixelRatio || 1);
canvas.width = W * dpr;
canvas.height = H * dpr;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

const overlay = need<HTMLElement>('#overlay');
const hudLevel = need<HTMLElement>('#hud-level');
const hudLeft = need<HTMLElement>('#hud-left');
const hudScore = need<HTMLElement>('#hud-score');
const caughtScore = need<HTMLElement>('#caught-score');
const caughtBest = need<HTMLElement>('#caught-best');
const wonScore = need<HTMLElement>('#won-score');
const wonBest = need<HTMLElement>('#won-best');
const hudTime = need<HTMLElement>('#hud-time');
const levelTime = need<HTMLElement>('#level-time');
const wonTime = need<HTMLElement>('#won-time');
const wonBestTime = need<HTMLElement>('#won-best-time');

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score: number): number {
  const best = Math.max(readBest(), score);
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Private mode or no storage: the best score just lasts this visit.
  }
  return best;
}

// The best time is the shortest time to clear all levels. 0 means no run has been finished yet.
function readBestTime(): number {
  try {
    return Number(localStorage.getItem(BEST_TIME_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBestTime(seconds: number): number {
  const prev = readBestTime();
  const best = prev === 0 ? seconds : Math.min(prev, seconds);
  try {
    localStorage.setItem(BEST_TIME_KEY, String(best));
  } catch {
    // No storage: the best time lasts this visit.
  }
  return best;
}

// Minutes, seconds and tenths: 1:05.3.
function fmtTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = (seconds % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

let game: Game = newGame(0, 0, 'title');
const input: Input = { left: false, right: false, down: false };
let jumpPressed = false;
let shownOverlay: string | null = null;
let bestThisRun = readBest();

// Enter and Space move on from the title, the level-done card, or the end cards once the caught animation has played.
function canAdvance(g: Game): boolean {
  if (g.phase === 'title' || g.phase === 'levelDone' || g.phase === 'won') return true;
  return g.phase === 'caught' && g.caughtT > 1.8;
}

function advance(): void {
  if (game.phase === 'title') {
    game.phase = 'playing';
    return;
  }
  if (game.phase === 'levelDone') {
    game = newGame(game.levelIndex + 1, game.score, 'playing', game.elapsed);
    return;
  }
  // Starting again from the first level: the stamp may show again the first time the cat hides above the floor.
  stampShown = false;
  game = newGame(0, 0);
}

function setInput(code: string, down: boolean): void {
  if (LEFT.includes(code)) input.left = down;
  if (RIGHT.includes(code)) input.right = down;
  if (DOWN.includes(code)) input.down = down;
}

window.addEventListener('keydown', (e) => {
  if (!KEYS_WE_USE.includes(e.code) && e.code !== 'Enter') return;
  e.preventDefault();
  if ((e.code === 'Enter' || e.code === 'Space') && canAdvance(game)) {
    if (!e.repeat) advance();
    return;
  }
  if (e.repeat) return;
  setInput(e.code, true);
  if (JUMP.includes(e.code)) jumpPressed = true;
});

window.addEventListener('keyup', (e) => setInput(e.code, false));
window.addEventListener('blur', () => {
  input.left = false;
  input.right = false;
  input.down = false;
});

overlay.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  if (target.closest('[data-action="advance"]')) advance();
});
canvas.addEventListener('click', () => {
  if (canAdvance(game)) advance();
});

// A short fanfare, played once when the last level is done. Browsers only let audio start after a key press, and
// reaching this screen takes one.
let audio: AudioContext | null = null;
function playFanfare(): void {
  try {
    audio ??= new AudioContext();
  } catch {
    return;
  }
  const ctx = audio;
  const notes: Array<[number, number]> = [
    [523.25, 0.2],
    [523.25, 0.2],
    [523.25, 0.2],
    [659.25, 0.5],
    [587.33, 0.2],
    [659.25, 0.9],
  ];
  let t = ctx.currentTime + 0.05;
  for (const [freq, len] of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + len + 0.05);
    t += len;
  }
}

function overlayKey(g: Game): string | null {
  if (g.phase === 'title') return 'title';
  if (g.phase === 'levelDone') return 'levelDone';
  if (g.phase === 'won') return 'won';
  if (g.phase === 'caught' && g.caughtT > 1.8) return 'caught';
  return null;
}

function syncOverlay(g: Game): void {
  const key = overlayKey(g);
  if (key === shownOverlay) return;
  shownOverlay = key;
  overlay.hidden = key === null;
  for (const section of overlay.querySelectorAll<HTMLElement>('[data-key]')) {
    section.hidden = section.dataset.key !== key;
  }
  if (key === 'levelDone') {
    need<HTMLElement>('#level-score').textContent = String(g.score);
    levelTime.textContent = fmtTime(g.elapsed);
  }
  if (key === 'won') {
    playFanfare();
    wonTime.textContent = fmtTime(g.elapsed);
    wonBestTime.textContent = fmtTime(saveBestTime(g.elapsed));
  }
  if (key === 'caught' || key === 'won') {
    bestThisRun = saveBest(g.score);
    const scoreEl = key === 'caught' ? caughtScore : wonScore;
    const bestEl = key === 'caught' ? caughtBest : wonBest;
    scoreEl.textContent = String(g.score);
    bestEl.textContent = String(bestThisRun);
  }
}

function syncHud(g: Game): void {
  hudTime.textContent = `Time / Czas: ${fmtTime(g.elapsed)}`;
  hudLevel.textContent = `Level ${g.levelIndex + 1} · ${g.level.name}`;
  hudLeft.textContent = `Left / Pozostało: ${baublesLeft(g)}`;
  hudScore.textContent = `Score / Wynik: ${g.score} · Best / Najlepszy: ${Math.max(bestThisRun, g.score)}`;
}

// The first time the cat hides above the floor, on a chain, a red stamp appears. It is shown once per visit to the page.
const stamp = need<HTMLElement>('#stamp');
let stampShown = false;
function checkStamp(g: Game): void {
  if (stampShown || g.phase !== 'playing') return;
  // Only when the cat really vanishes above the floor: not when it sits in a box, and not on the floor.
  if (!g.cat.hidden || g.cat.inBox || Math.abs(g.cat.y - FLOOR) < 0.5) return;
  stampShown = true;
  stamp.hidden = false;
  window.setTimeout(() => {
    stamp.hidden = true;
  }, 2600);
}

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(game, input, jumpPressed, dt);
  jumpPressed = false;
  draw(ctx, game);
  checkStamp(game);
  syncOverlay(game);
  syncHud(game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
