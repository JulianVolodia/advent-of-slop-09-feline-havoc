// The rules of the game, without any drawing: movement on the chains, hiding, bauble popping, people and being spotted.
import { FLOOR, LEVELS, type Garland, type Level, type Present } from './levels.ts';

export const W = 960;
export const H = 540;

const GRAVITY = 1800;
const JUMP_SPEED = 640;
const WALK_SPEED = 210;
const CAT_HALF = 20;
const CAT_HEIGHT = 44;
const BAUBLE_RADIUS = 12;
const EPS = 0.5;
// A person spots the cat when the cat is this close to the person's middle, on the floor and not hidden.
export const SPOT_RANGE = 90;
// People come in from this far off screen.
const ENTRY_MARGIN = 150;
export const CAUGHT_TIME = 1.2;
export const DISCO_TIME = 5;

export const BAUBLE_COLORS = ['#e74c3c', '#f4d03f', '#3498db', '#ecf0f1', '#9b59b6'];
export const COATS = ['#8c2f39', '#2d5f4a', '#3b3f7a', '#6b4226'];

export type Input = { left: boolean; right: boolean; down: boolean };
export type Phase = 'title' | 'playing' | 'caught' | 'levelDone' | 'won';

export type Cat = {
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  hidden: boolean;
  facing: 1 | -1;
  moving: boolean;
  walk: number;
  // Sitting inside a present on a level that has boxes. It stays hidden there until it jumps out.
  inBox: boolean;
};
export type Person = { x: number; dir: 1 | -1; speed: number; coat: string; phase: number; grab: boolean };
export type Bauble = { x: number; y: number; popped: boolean; color: string };
export type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string };

export type Game = {
  levelIndex: number;
  level: Level;
  phase: Phase;
  cat: Cat;
  baubles: Bauble[];
  people: Person[];
  spawnIn: number;
  particles: Particle[];
  score: number;
  caughtT: number;
  grabber: Person | null;
  time: number;
  confetti: Confetti[];
  // Seconds played in this run, over all levels so far. Stops while the cat is caught or a card is shown.
  elapsed: number;
  // Seconds of disco left. While it runs people dance and cannot spot the cat.
  disco: number;
  discoDone: boolean;
};

// Pieces of paper that fall after the last level, until the player plays again.
export type Confetti = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  wobble: number;
  color: string;
  w: number;
  h: number;
};

const CONFETTI_COLORS = ['#e74c3c', '#f4d03f', '#3498db', '#2ecc71', '#ff7eb6', '#9b59b6', '#ffffff'];
const CONFETTI_RATE = 60;

function spawnConfetti(g: Game): void {
  g.confetti.push({
    x: Math.random() * W,
    y: -20 - Math.random() * 40,
    vx: (Math.random() - 0.5) * 60,
    vy: 110 + Math.random() * 110,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 8,
    wobble: Math.random() * Math.PI * 2,
    color: pick(CONFETTI_COLORS, Math.floor(Math.random() * CONFETTI_COLORS.length)),
    w: 8 + Math.random() * 6,
    h: 4 + Math.random() * 4,
  });
}

// A steady shower: about CONFETTI_RATE pieces a second, and pieces that fall off the bottom are removed.
function updateConfetti(g: Game, dt: number): void {
  const count = Math.floor(CONFETTI_RATE * dt + Math.random());
  for (let i = 0; i < count; i++) spawnConfetti(g);
  for (const c of g.confetti) {
    c.wobble += dt * 4;
    c.x += (c.vx + Math.sin(c.wobble) * 40) * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
  }
  g.confetti = g.confetti.filter((c) => c.y < H + 20);
}

export function pick<T>(list: readonly T[], i: number): T {
  return list[i % list.length] as T;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

// The highest surface the cat's feet can be on at this x: the floor or a garland whose top is at this height.
export function isSupported(level: Level, cx: number, y: number): boolean {
  if (Math.abs(y - FLOOR) < EPS) return true;
  if (boxAt(level, cx, y) !== null) return true;
  return level.garlands.some((g) => Math.abs(y - g.y) < EPS && cx >= g.x1 && cx <= g.x2);
}

// The top of a present: the cat can land on it only from above, and then it is inside the box.
export function boxTop(p: Present): number {
  return FLOOR - p.w * 0.8;
}

// The present the cat is sitting in at this height, on a level that has boxes.
export function boxAt(level: Level, cx: number, y: number): Present | null {
  if (!level.boxes) return null;
  return level.presents.find((p) => cx >= p.x && cx <= p.x + p.w && Math.abs(y - boxTop(p)) < EPS) ?? null;
}

// A falling cat lands on the first surface its feet pass through (prev to next, going down).
export function landingY(level: Level, cx: number, prev: number, next: number): number | null {
  let best: number | null = null;
  const consider = (s: number): void => {
    if (prev <= s + EPS && next >= s && (best === null || s < best)) best = s;
  };
  consider(FLOOR);
  for (const g of level.garlands) if (cx >= g.x1 && cx <= g.x2) consider(g.y);
  if (level.boxes) {
    for (const p of level.presents) if (cx >= p.x && cx <= p.x + p.w) consider(boxTop(p));
  }
  return best;
}

export function presentAt(level: Level, cx: number): Present | null {
  return level.presents.find((p) => cx >= p.x && cx <= p.x + p.w) ?? null;
}

export function baublesFor(garlands: readonly Garland[]): Bauble[] {
  const out: Bauble[] = [];
  for (const g of garlands) {
    const n = Math.max(1, Math.floor((g.x2 - g.x1) / 80));
    for (let i = 0; i < n; i++) {
      out.push({
        x: g.x1 + ((g.x2 - g.x1) * (i + 0.5)) / n,
        y: g.y - 16,
        popped: false,
        color: pick(BAUBLE_COLORS, out.length),
      });
    }
  }
  return out;
}

export function newGame(levelIndex: number, score = 0, phase: Phase = 'playing', elapsed = 0): Game {
  const level = LEVELS[levelIndex];
  if (!level) throw new Error(`No level ${levelIndex}`);
  return {
    levelIndex,
    level,
    phase,
    cat: { x: 100, y: FLOOR, vy: 0, grounded: true, hidden: false, facing: 1, moving: false, walk: 0, inBox: false },
    baubles: baublesFor(level.garlands),
    people: [],
    spawnIn: 3,
    particles: [],
    score,
    caughtT: 0,
    grabber: null,
    time: 0,
    confetti: [],
    elapsed,
    disco: 0,
    discoDone: false,
  };
}

export function baublesLeft(g: Game): number {
  return g.baubles.filter((b) => !b.popped).length;
}

function burst(g: Game, x: number, y: number, color: string): void {
  for (let i = 0; i < 14; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 140;
    g.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.5 + Math.random() * 0.4,
      color,
    });
  }
}

function updateParticles(g: Game, dt: number): void {
  for (const p of g.particles) {
    p.vy += 400 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
}

function spawnPerson(g: Game): void {
  const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
  g.people.push({
    x: dir === 1 ? -ENTRY_MARGIN : W + ENTRY_MARGIN,
    dir,
    speed: g.level.personSpeed * (0.9 + Math.random() * 0.2),
    coat: pick(COATS, Math.floor(Math.random() * COATS.length)),
    phase: 0,
    grab: false,
  });
}

// The edge a person is about to walk in from, while they are still off screen: the warning is shown there.
export function incomingEdge(g: Game): 'left' | 'right' | null {
  for (const p of g.people) {
    if (p.x < 0 && p.dir === 1) return 'left';
    if (p.x > W && p.dir === -1) return 'right';
  }
  return null;
}

function updateCaught(g: Game, dt: number): void {
  g.caughtT += dt;
  const cat = g.cat;
  if (g.grabber) {
    const k = Math.min(1, dt * 5);
    cat.x += (g.grabber.x - cat.x) * k;
    cat.y += (320 - cat.y) * k;
  }
}

export function step(g: Game, input: Input, jumpPressed: boolean, dt: number): void {
  g.time += dt;
  updateParticles(g, dt);
  if (g.phase === 'won') updateConfetti(g, dt);
  if (g.phase === 'playing') g.elapsed += dt;
  if (g.phase === 'playing' && g.disco > 0) g.disco = Math.max(0, g.disco - dt);
  if (g.phase === 'caught') {
    updateCaught(g, dt);
    return;
  }
  if (g.phase !== 'playing') return;

  const { cat, level } = g;

  // A cat in a box jumps out of it; otherwise it stays hidden there.
  if (cat.inBox && jumpPressed) {
    cat.inBox = false;
    cat.grounded = false;
    cat.vy = -JUMP_SPEED;
  }
  // Hiding: hold Down and the cat fades out. On a level with boxes that works only on the floor; chains there
  // hide the cat only inside a box. In a box it stays hidden.
  const onFloorNow = cat.grounded && Math.abs(cat.y - FLOOR) < EPS;
  cat.hidden = cat.inBox || (input.down && cat.grounded && (!level.boxes || onFloorNow));

  // Walking.
  const dir = cat.hidden ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) cat.facing = dir > 0 ? 1 : -1;
  cat.moving = dir !== 0 && cat.grounded;
  cat.x = clamp(cat.x + dir * WALK_SPEED * dt, CAT_HALF, W - CAT_HALF);
  if (cat.moving) cat.walk += dt * 12;

  // Jumping.
  if (jumpPressed && cat.grounded && !cat.hidden) {
    cat.vy = -JUMP_SPEED;
    cat.grounded = false;
  }

  // Walking off the end of a chain, the cat falls.
  if (cat.grounded && !isSupported(level, cat.x, cat.y)) cat.grounded = false;

  if (!cat.grounded) {
    const prev = cat.y;
    cat.vy += GRAVITY * dt;
    cat.y += cat.vy * dt;
    if (cat.vy >= 0) {
      const s = landingY(level, cat.x, prev, cat.y);
      if (s !== null) {
        cat.y = s;
        cat.vy = 0;
        cat.grounded = true;
        cat.inBox = boxAt(level, cat.x, s) !== null;
      }
    }
  }

  // Popping baubles by touching them.
  if (!cat.hidden) {
    for (const b of g.baubles) {
      if (b.popped) continue;
      const touching =
        Math.abs(b.x - cat.x) < CAT_HALF + BAUBLE_RADIUS &&
        b.y >= cat.y - CAT_HEIGHT - BAUBLE_RADIUS &&
        b.y <= cat.y + BAUBLE_RADIUS;
      if (touching) {
        b.popped = true;
        g.score += 10;
        burst(g, b.x, b.y, b.color);
      }
    }
  }

  // People walking past.
  g.spawnIn -= dt;
  if (g.spawnIn <= 0) {
    spawnPerson(g);
    const [lo, hi] = level.peopleDelay;
    g.spawnIn = lo + Math.random() * (hi - lo);
  }
  for (const p of g.people) {
    p.x += p.dir * p.speed * dt;
    p.phase += dt * p.speed * 0.05;
  }
  g.people = g.people.filter((p) => p.x > -ENTRY_MARGIN - 50 && p.x < W + ENTRY_MARGIN + 50);

  // The X on the floor: standing on it wakes the disco ball, once per run.
  const secret = level.secret;
  if (secret && !g.discoDone && cat.grounded && Math.abs(cat.y - FLOOR) < EPS && Math.abs(cat.x - secret.x) < 20) {
    g.discoDone = true;
    g.disco = DISCO_TIME;
  }

  // Spotted: anywhere, not hidden, and a person passes right by. Nobody spots the cat during the disco.
  if (!cat.hidden && g.disco === 0) {
    const spotter = g.people.find((p) => !p.grab && Math.abs(p.x - cat.x) < SPOT_RANGE);
    if (spotter) {
      spotter.grab = true;
      g.grabber = spotter;
      g.phase = 'caught';
      g.caughtT = 0;
      cat.moving = false;
      return;
    }
  }

  if (g.baubles.every((b) => b.popped)) g.phase = g.levelIndex + 1 < LEVELS.length ? 'levelDone' : 'won';
}
