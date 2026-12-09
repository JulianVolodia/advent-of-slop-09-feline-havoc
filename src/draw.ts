// Everything on the canvas. The rules live in game.ts; this only shows them.
import { FLOOR, type Garland, type Level, type Theme } from './levels.ts';
import { DISCO_TIME, H, W, type Bauble, type Cat, type Confetti, type Game, type Particle, type Person, incomingEdge, pick, presentAt } from './game.ts';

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
  drawRoom(ctx, g.level.theme, g.time);
  drawFloor(ctx, g.level.theme);
  if (g.level.secret) drawSwitch(ctx, g.level.secret.x, g.discoDone, g.time);
  drawPresents(ctx, g.level, g.cat);
  for (const garland of g.level.garlands) drawGarland(ctx, garland);
  for (const b of g.baubles) if (!b.popped) drawBauble(ctx, b, g.time);
  for (const p of g.particles) drawParticle(ctx, p);
  // While someone is grabbing the cat it is drawn over them; otherwise the people walk in front of it.
  if (g.phase !== 'caught') drawCat(ctx, g.cat, g.time, catAlpha(g));
  if (g.disco > 0) drawDisco(ctx, g);
  for (const p of g.people) drawPerson(ctx, p, g.cat, g.phase === 'caught', g.disco > 0, g.time);
  if (g.phase === 'caught') drawCat(ctx, g.cat, g.time, 1);
  const edge = incomingEdge(g);
  if (edge !== null && g.phase === 'playing') drawWarning(ctx, edge, g.time);
  if (g.phase === 'won') {
    drawTrumpets(ctx, g.time);
    for (const c of g.confetti) drawConfetti(ctx, c);
  }
}

// Two trumpets, one at each side, with the bells turned towards the middle.
function drawTrumpets(ctx: CanvasRenderingContext2D, t: number): void {
  const bob = Math.sin(t * 6) * 4;
  const pulse = 1 + Math.max(0, Math.sin(t * 6)) * 0.04;
  drawTrumpet(ctx, 20, 170 + bob, 0.75 * pulse, -0.12);
  ctx.save();
  ctx.translate(W, 0);
  ctx.scale(-1, 1);
  drawTrumpet(ctx, 20, 170 - bob, 0.75 * pulse, -0.12);
  ctx.restore();
}

// One trumpet in its own frame: the mouthpiece at (0, 0), the bell pointing right.
function drawTrumpet(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, tilt: number): void {
  const gold = '#d4ac0d';
  const brass = '#f4d03f';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // The tube, with a loop under the valves.
  ctx.strokeStyle = gold;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(150, 0);
  ctx.stroke();
  ctx.strokeStyle = brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.lineTo(150, -2);
  ctx.stroke();

  // Valves.
  ctx.fillStyle = gold;
  for (const vx of [70, 84, 98]) ctx.fillRect(vx, -22, 8, 20);
  ctx.fillStyle = brass;
  for (const vx of [70, 84, 98]) ctx.fillRect(vx, -26, 8, 5);

  // The bell, flaring to the right.
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(150, -6);
  ctx.lineTo(220, -40);
  ctx.quadraticCurveTo(232, 0, 220, 40);
  ctx.lineTo(150, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.ellipse(220, 0, 6, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  // The mouthpiece.
  ctx.fillStyle = '#8a6d0b';
  ctx.fillRect(-14, -6, 14, 12);
  ctx.restore();
}

function drawConfetti(ctx: CanvasRenderingContext2D, c: Confetti): void {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.rot);
  ctx.scale(1, Math.cos(c.wobble));
  ctx.fillStyle = c.color;
  ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
  ctx.restore();
}

// The room: the wall in the level's colours, its furniture, and the snow outside the window.
function drawRoom(ctx: CanvasRenderingContext2D, theme: Theme, t: number): void {
  const grd = ctx.createLinearGradient(0, 0, 0, FLOOR);
  grd.addColorStop(0, theme.wallTop);
  grd.addColorStop(1, theme.wallBottom);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, W, FLOOR);

  // Wallpaper dots.
  ctx.fillStyle = theme.dots;
  for (let y = 24; y < FLOOR; y += 48) {
    for (let x = 24 + ((y / 48) % 2) * 24; x < W; x += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (theme.room === 'parlour') drawParlour(ctx, t);
  if (theme.room === 'hall') drawHall(ctx);
  if (theme.room === 'attic') drawAttic(ctx);

  drawSnow(ctx, t);
}

// Parlour: a window with the night outside, and a brick fireplace with a flickering fire.
function drawParlour(ctx: CanvasRenderingContext2D, t: number): void {
  drawWindow(ctx, 400, 36, 180, 150, '#5b4a7a');

  const fx = 380;
  const fy = 300;
  ctx.fillStyle = '#5a2e26';
  ctx.fillRect(fx, fy, 120, FLOOR - fy);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let y = fy + 12; y < FLOOR; y += 16) ctx.fillRect(fx, y, 120, 2);
  // Mantel.
  ctx.fillStyle = '#e7d3b0';
  ctx.fillRect(fx - 10, fy - 10, 140, 12);
  // Firebox with a flame that moves.
  ctx.fillStyle = '#1a0e0a';
  ctx.fillRect(fx + 20, fy + 70, 80, FLOOR - fy - 70);
  const flick = 1 + Math.sin(t * 9) * 0.08;
  ctx.fillStyle = '#f39c12';
  ctx.beginPath();
  ctx.ellipse(fx + 60, FLOOR - 10, 26 * flick, 40 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f9e27a';
  ctx.beginPath();
  ctx.ellipse(fx + 60, FLOOR - 6, 12 * flick, 22 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Hall: wainscot panels along the bottom, and two framed paintings.
function drawHall(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(0, FLOOR - 110, W, 110);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 3;
  for (let x = 20; x < W; x += 120) ctx.strokeRect(x, FLOOR - 96, 92, 72);

  drawPainting(ctx, 60, 50, 110, 80, '#c0392b', '#f5b041');
  drawPainting(ctx, 760, 40, 130, 90, '#1f618d', '#a9dfbf');
}

// Attic: sloping beams and a round window, with a bare bulb hanging from the roof.
function drawAttic(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, 60);
  ctx.lineTo(260, 0);
  ctx.moveTo(W, 60);
  ctx.lineTo(W - 260, 0);
  ctx.stroke();

  ctx.fillStyle = '#0a1230';
  ctx.beginPath();
  ctx.arc(480, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b5a45';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(480, 110 - 52);
  ctx.lineTo(480, 110 + 52);
  ctx.moveTo(480 - 52, 110);
  ctx.lineTo(480 + 52, 110);
  ctx.stroke();

  // Bulb on a cord, with a warm glow.
  ctx.strokeStyle = '#2a2a2a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(180, 0);
  ctx.lineTo(180, 70);
  ctx.stroke();
  const glow = ctx.createRadialGradient(180, 84, 4, 180, 84, 120);
  glow.addColorStop(0, 'rgba(255, 220, 140, 0.45)');
  glow.addColorStop(1, 'rgba(255, 220, 140, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(60, 0, 240, 210);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(180, 84, 11, 0, Math.PI * 2);
  ctx.fill();
}

function drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frame: string): void {
  ctx.fillStyle = '#0a1230';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = frame;
  ctx.lineWidth = 8;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
}

function drawPainting(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a: string, b: string): void {
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  ctx.fillStyle = a;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = b;
  ctx.beginPath();
  ctx.arc(x + w * 0.65, y + h * 0.4, h * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + w * 0.15, y + h * 0.6, w * 0.5, h * 0.2);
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

// Floor: wooden planks for the parlour and the attic, grey tiles for the hall.
function drawFloor(ctx: CanvasRenderingContext2D, theme: Theme): void {
  ctx.fillStyle = theme.floor;
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  if (theme.room === 'hall') {
    for (let x = 0; x < W; x += 80) ctx.fillRect(x, FLOOR + 6, 2, H - FLOOR);
    for (let y = FLOOR + 40; y < H; y += 40) ctx.fillRect(0, y, W, 2);
  } else {
    for (let x = 0; x < W; x += 70) ctx.fillRect(x, FLOOR + 6, 2, H - FLOOR);
  }
  ctx.fillStyle = theme.floorDark;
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
    if (cat.inBox && presentAt(level, cat.x) === pr) drawPeekingHead(ctx, cat.x, top);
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
// Hidden on a chain or the floor, the cat is greyed out (faint). In a box it is not drawn: only its peeking head shows.
function catAlpha(g: Game): number {
  if (!g.cat.hidden) return 1;
  return g.cat.inBox ? 0 : 0.3;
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
function drawPerson(
  ctx: CanvasRenderingContext2D,
  p: Person,
  cat: Cat,
  caught: boolean,
  dancing: boolean,
  t: number,
): void {
  const shoulderY = PEOPLE_TOP + 16;
  const armLength = 190;
  const swing = p.grab ? 0 : Math.sin(p.phase) * 0.45;
  // During the disco both arms go up and wave.
  const leftAngle = dancing ? -(2.5 + 0.4 * Math.sin(t * 8 + 1)) : -swing;
  const rightAngle = dancing ? 2.5 + 0.4 * Math.sin(t * 8) : swing;
  const arms: Array<{ sx: number; angle: number; grab: boolean }> = [
    { sx: p.x - 62, angle: leftAngle, grab: false },
    { sx: p.x + 62, angle: rightAngle, grab: p.grab && caught },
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

// The switch on the floor: a red button on a plate. It sinks once it has been pressed, and a ring pulses around it
// until then.
function drawSwitch(ctx: CanvasRenderingContext2D, x: number, pressed: boolean, t: number): void {
  ctx.save();
  ctx.fillStyle = '#56606a';
  ctx.beginPath();
  ctx.roundRect(x - 20, FLOOR - 4, 40, 6, 3);
  ctx.fill();
  if (!pressed) {
    ctx.strokeStyle = `rgba(255, 230, 150, ${0.3 + 0.3 * Math.sin(t * 4)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, FLOOR - 4, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = pressed ? '#7a1d1d' : '#e74c3c';
  ctx.beginPath();
  ctx.ellipse(x, FLOOR - 4, 14, pressed ? 4 : 12, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

// The disco: the whole room takes on shifting colours, coloured spots dance over the walls and the floor, and the
// ball turns on its way up and down.
function drawDisco(ctx: CanvasRenderingContext2D, g: Game): void {
  const t = g.time;
  ctx.save();
  ctx.fillStyle = `hsla(${(t * 120) % 360}, 100%, 55%, 0.16)`;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) {
    const x = (i * 97 + t * 140 * (1 + (i % 3) * 0.4)) % W;
    const y = (i * 61 + Math.sin(t * 2 + i) * 40 + 90) % (H - 40);
    ctx.fillStyle = `hsla(${(i * 47 + t * 200) % 360}, 100%, 60%, 0.35)`;
    ctx.beginPath();
    ctx.arc(x, y, 18 + (i % 4) * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (g.level.secret) drawDiscoBall(ctx, g.level.secret.x, g.disco, t);
}

// The ball rises from under the X over the first 0.6 s and sinks back over the last 0.6 s.
function drawDiscoBall(ctx: CanvasRenderingContext2D, x: number, disco: number, t: number): void {
  const up = Math.min(1, (DISCO_TIME - disco) / 0.6);
  const down = Math.min(1, disco / 0.6);
  const f = Math.min(up, down);
  if (f <= 0) return;
  const cy = FLOOR - 4;
  const y = cy - (cy - 90) * f;

  // Light beams from the ball, turning.
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 12; i++) {
    const a = t * 0.8 + (i * Math.PI * 2) / 12;
    ctx.fillStyle = `hsla(${(t * 90 + i * 30) % 360}, 100%, 60%, 0.22)`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.08) * 900, Math.sin(a - 0.08) * 900);
    ctx.lineTo(Math.cos(a + 0.08) * 900, Math.sin(a + 0.08) * 900);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // The ball with its mirror tiles, which turn.
  const r = 26;
  ctx.fillStyle = '#cfd8dc';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let k = 0; k < 8; k++) {
      const lon = t * 1.2 + (k * Math.PI * 2) / 8;
      if (Math.cos(lon) <= 0) continue;
      const px = x + r * Math.cos((lat * Math.PI) / 180) * Math.sin(lon);
      const py = y + r * Math.sin((lat * Math.PI) / 180);
      ctx.fillStyle = `hsla(${(k * 45 + t * 60) % 360}, 60%, 70%, 0.9)`;
      ctx.fillRect(px - 3, py - 3, 6, 6);
    }
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.arc(x - 8, y - 8, 4, 0, Math.PI * 2);
  ctx.fill();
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
