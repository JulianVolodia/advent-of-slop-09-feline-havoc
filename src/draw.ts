// Everything on the canvas. The rules live in game.ts; this only shows them.
import { FLOOR, type Garland, type Level } from './levels.ts';
import { H, W, type Bauble, type Cat, type Game, type Particle, type Person, incomingEdge, pick, presentAt } from './game.ts';

const ORANGE = '#e9913f';
const ORANGE_DARK = '#b5612a';
const CREAM = '#fbe7c6';
const INK = '#2b1d12';
const SKIN = '#f1c27d';
const LINK_COLORS = ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#ff7eb6'];
const PRESENT_COLORS = ['#c0392b', '#2e86c1', '#27ae60', '#d4ac0d'];
const PEOPLE_TOP = H - 300;

export function draw(ctx: CanvasRenderingContext2D, g: Game): void {
  ctx.clearRect(0, 0, W, H);
  drawWall(ctx, g.time);
  drawFloor(ctx);
  drawPresents(ctx, g.level, g.cat);
  for (const garland of g.level.garlands) drawGarland(ctx, garland);
  for (const b of g.baubles) if (!b.popped) drawBauble(ctx, b, g.time);
  for (const p of g.particles) drawParticle(ctx, p);
  // While someone is grabbing the cat it is drawn over them; otherwise the people walk in front of it.
  if (g.phase !== 'caught') drawCat(ctx, g.cat, g.time, catAlpha(g));
  for (const p of g.people) drawPerson(ctx, p, g.cat, g.phase === 'caught');
  if (g.phase === 'caught') drawCat(ctx, g.cat, g.time, 1);
  const edge = incomingEdge(g);
  if (edge !== null && g.phase === 'playing') drawWarning(ctx, edge, g.time);
}

function drawWall(ctx: CanvasRenderingContext2D, t: number): void {
  const grd = ctx.createLinearGradient(0, 0, 0, FLOOR);
  grd.addColorStop(0, '#1c2a4d');
  grd.addColorStop(1, '#3a2a55');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, W, FLOOR);

  // Wallpaper dots.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  for (let y = 24; y < FLOOR; y += 48) {
    for (let x = 24 + ((y / 48) % 2) * 24; x < W; x += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // A window with the night outside.
  ctx.fillStyle = '#0a1230';
  ctx.fillRect(400, 36, 180, 150);
  ctx.strokeStyle = '#5b4a7a';
  ctx.lineWidth = 8;
  ctx.strokeRect(400, 36, 180, 150);
  ctx.beginPath();
  ctx.moveTo(490, 36);
  ctx.lineTo(490, 186);
  ctx.moveTo(400, 111);
  ctx.lineTo(580, 111);
  ctx.stroke();

  drawSnow(ctx, t);
}

function drawSnow(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 90; i++) {
    const x = (((i * 137.5 + t * (12 + (i % 5) * 6)) % W) + W) % W;
    const y = (((i * 71.3 + t * (20 + (i % 7) * 5)) % H) + H) % H;
    ctx.beginPath();
    ctx.arc(x, y, 1 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloor(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#8a5530';
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let x = 0; x < W; x += 70) ctx.fillRect(x, FLOOR + 6, 2, H - FLOOR);
  ctx.fillStyle = '#5e3a1f';
  ctx.fillRect(0, FLOOR, W, 4);
}

function drawPresents(ctx: CanvasRenderingContext2D, level: Level, cat: Cat): void {
  level.presents.forEach((pr, i) => {
    const h = pr.w * 0.8;
    const top = FLOOR - h;
    ctx.fillStyle = pick(PRESENT_COLORS, i);
    ctx.beginPath();
    ctx.roundRect(pr.x, top, pr.w, h, 4);
    ctx.fill();
    ctx.fillStyle = '#f7dc6f';
    ctx.fillRect(pr.x + pr.w / 2 - 4, top, 8, h);
    ctx.fillRect(pr.x, top + h * 0.45, pr.w, 7);
    ctx.beginPath();
    ctx.ellipse(pr.x + pr.w / 2 - 9, top - 3, 9, 6, -0.4, 0, Math.PI * 2);
    ctx.ellipse(pr.x + pr.w / 2 + 9, top - 3, 9, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    if (cat.hidden && presentAt(level, cat.x) === pr) drawPeekingHead(ctx, cat.x, top);
  });
}

// The cat hides behind the present: only its head shows over the top edge, with the eyes looking out.
function drawPeekingHead(ctx: CanvasRenderingContext2D, x: number, top: number): void {
  const hy = top - 8;
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.moveTo(x - 9, hy - 2);
  ctx.lineTo(x - 8, hy - 14);
  ctx.lineTo(x - 1, hy - 6);
  ctx.moveTo(x + 9, hy - 2);
  ctx.lineTo(x + 8, hy - 14);
  ctx.lineTo(x + 1, hy - 6);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, hy, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x - 4, hy - 2, 1.8, 0, Math.PI * 2);
  ctx.arc(x + 4, hy - 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

// A paper chain: a row of coloured links, each turned a quarter from the one before.
function drawGarland(ctx: CanvasRenderingContext2D, g: Garland): void {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(g.x1, g.y - 6);
  ctx.lineTo(g.x2, g.y - 6);
  ctx.stroke();

  let i = 0;
  for (let x = g.x1; x <= g.x2; x += 16, i++) {
    ctx.save();
    ctx.translate(x, g.y - 6);
    ctx.rotate(i % 2 === 0 ? 0 : Math.PI / 2);
    ctx.strokeStyle = pick(LINK_COLORS, i);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBauble(ctx: CanvasRenderingContext2D, b: Bauble, t: number): void {
  const sway = Math.sin(t * 3 + b.x * 0.1) * 1.5;
  const x = b.x + sway;
  const y = b.y;
  ctx.fillStyle = '#d4ac0d';
  ctx.fillRect(x - 4, y - 15, 8, 4);
  ctx.fillStyle = b.color;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.arc(x - 4, y - 4, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
  ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// The cat: a walk cycle from the legs and the tail; facing follows the direction it moved last.
// Hidden in a present the cat is not drawn (only its peeking head is). Hidden anywhere else it shows as a faint outline.
function catAlpha(g: Game): number {
  if (!g.cat.hidden) return 1;
  return presentAt(g.level, g.cat.x) !== null ? 0 : 0.3;
}

function drawCat(ctx: CanvasRenderingContext2D, c: Cat, t: number, alpha: number): void {
  if (alpha <= 0) return;
  const f = c.facing;
  const swing = c.moving ? Math.sin(c.walk) : 0;
  const airborne = !c.grounded;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(c.x, c.y);
  ctx.lineCap = 'round';

  // Tail.
  const wag = Math.sin(t * 4) * 4;
  ctx.strokeStyle = ORANGE_DARK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-f * 16, -24);
  ctx.bezierCurveTo(-f * 34, -24, -f * 40, -42 + wag, -f * 30, -52 + wag);
  ctx.stroke();

  // Legs: back pair first, then front pair, so the front ones show.
  const leg = (x: number, dx: number, dy: number): void => {
    ctx.beginPath();
    ctx.moveTo(x, -16);
    ctx.lineTo(x + dx, -2 + dy);
    ctx.stroke();
  };
  ctx.lineWidth = 5;
  leg(-f * 9, -swing * 6, 0);
  leg(-f * 3, swing * 6, 0);
  leg(f * 8, swing * 6, 0);
  leg(f * 14, -swing * 6, 0);
  if (airborne) {
    ctx.beginPath();
    ctx.moveTo(-f * 9, -16);
    ctx.lineTo(-f * 12, -8);
    ctx.stroke();
  }

  // Body and belly.
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.ellipse(0, -24, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.ellipse(f * 2, -19, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ORANGE_DARK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const sx of [-9, -1, 7]) {
    ctx.moveTo(sx, -33);
    ctx.lineTo(sx - 3, -27);
  }
  ctx.stroke();

  // Head and ears.
  const hx = f * 17;
  const hy = -40;
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.moveTo(hx - 9, hy - 5);
  ctx.lineTo(hx - 8, hy - 18);
  ctx.lineTo(hx + 1, hy - 9);
  ctx.moveTo(hx + 9, hy - 5);
  ctx.lineTo(hx + 8, hy - 18);
  ctx.lineTo(hx - 1, hy - 9);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(hx, hy, 11, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes, nose and whiskers.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(hx - 3 + f, hy - 2, 2, 0, Math.PI * 2);
  ctx.arc(hx + 4 + f, hy - 2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e88a9a';
  ctx.beginPath();
  ctx.ellipse(hx + f, hy + 3, 1.8, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(43, 29, 18, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(hx + f * 5, hy + 2);
  ctx.lineTo(hx + f * 16, hy);
  ctx.moveTo(hx + f * 5, hy + 4);
  ctx.lineTo(hx + f * 16, hy + 5);
  ctx.stroke();

  ctx.restore();
}

// A person from the front, cut off: only the torso and the arms are in the picture, the head is above the top and the legs below.
function drawPerson(ctx: CanvasRenderingContext2D, p: Person, cat: Cat, caught: boolean): void {
  const shoulderY = PEOPLE_TOP + 16;
  const armLength = 190;
  const swing = p.grab ? 0 : Math.sin(p.phase) * 0.45;
  const arms: Array<{ sx: number; angle: number; grab: boolean }> = [
    { sx: p.x - 62, angle: -swing, grab: false },
    { sx: p.x + 62, angle: swing, grab: p.grab && caught },
  ];

  for (const arm of arms) {
    const sx = arm.sx;
    const sy = shoulderY;
    let hx = sx + Math.sin(arm.angle) * armLength;
    let hy = sy + Math.cos(arm.angle) * armLength;
    if (arm.grab) {
      hx = cat.x;
      hy = cat.y - 22;
    }
    ctx.strokeStyle = p.coat;
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = SKIN;
    ctx.beginPath();
    ctx.arc(hx, hy, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso.
  ctx.fillStyle = p.coat;
  ctx.beginPath();
  ctx.roundRect(p.x - 75, PEOPLE_TOP, 150, H - PEOPLE_TOP + 30, 30);
  ctx.fill();
  // Lapels and buttons.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.moveTo(p.x - 40, PEOPLE_TOP);
  ctx.lineTo(p.x, PEOPLE_TOP + 90);
  ctx.lineTo(p.x - 14, PEOPLE_TOP);
  ctx.moveTo(p.x + 40, PEOPLE_TOP);
  ctx.lineTo(p.x, PEOPLE_TOP + 90);
  ctx.lineTo(p.x + 14, PEOPLE_TOP);
  ctx.fill();
  ctx.fillStyle = '#f4d03f';
  for (const by of [PEOPLE_TOP + 140, PEOPLE_TOP + 190, PEOPLE_TOP + 240]) {
    ctx.beginPath();
    ctx.arc(p.x, by, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A warning at the edge where someone is about to walk in: a pulsing bar along the edge and an arrow pointing in.
function drawWarning(ctx: CanvasRenderingContext2D, edge: 'left' | 'right', t: number): void {
  const pulse = 0.5 + 0.5 * Math.sin(t * 10);
  const inward = edge === 'left' ? 1 : -1;
  const x = edge === 'left' ? 14 : W - 14;
  ctx.save();
  ctx.globalAlpha = 0.5 + 0.5 * pulse;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(x, H / 2 - 28);
  ctx.lineTo(x + inward * 14, H / 2);
  ctx.lineTo(x, H / 2 + 28);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(edge === 'left' ? 0 : W - 6, 0, 6, H);
  ctx.restore();
}
