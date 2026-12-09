import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLOOR, LEVELS } from '../src/levels.ts';
import { baublesLeft, isSupported, landingY, newGame, presentAt, step, type Input } from '../src/game.ts';

const none: Input = { left: false, right: false, down: false };
const level0 = LEVELS[0]!;

test('the floor and the garland tops support the cat only inside their x range', () => {
  assert.equal(isSupported(level0, 500, FLOOR), true);
  const g = level0.garlands[0]!;
  assert.equal(isSupported(level0, (g.x1 + g.x2) / 2, g.y), true);
  assert.equal(isSupported(level0, g.x2 + 40, g.y), false);
  assert.equal(isSupported(level0, (g.x1 + g.x2) / 2, g.y - 30), false);
});

test('a falling cat lands on the first surface its feet pass through', () => {
  const g = level0.garlands[0]!;
  const cx = (g.x1 + g.x2) / 2;
  assert.equal(landingY(level0, cx, g.y - 40, g.y + 10), g.y);
  assert.equal(landingY(level0, cx, FLOOR - 40, FLOOR + 5), FLOOR);
  assert.equal(landingY(level0, cx, 10, 20), null);
});

test('a present is found by the cat\'s x inside its width', () => {
  const p = level0.presents[0]!;
  assert.equal(presentAt(level0, p.x + p.w / 2), p);
  assert.equal(presentAt(level0, p.x - 30), null);
});

test('level 1 has eleven baubles on the chains', () => {
  assert.equal(baublesLeft(newGame(0)), 11);
});

test('on level 1 a cat walking off the end of a chain drops into the box below and hides there', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  const p = level0.presents[0]!;
  const chain = level0.garlands[0]!;
  // Chain 1 ends at x 300; the box sits under 270 to 350. Walk right to the edge, then let the cat fall.
  g.cat.x = chain.x2 - 4;
  g.cat.y = chain.y;
  g.cat.grounded = true;
  for (let i = 0; i < 8; i++) step(g, { ...none, right: true }, false, 0.01);
  for (let i = 0; i < 60; i++) step(g, none, false, 0.01);
  assert.equal(g.cat.inBox, true);
  assert.equal(g.cat.hidden, true);
  assert.ok(Math.abs(g.cat.y - (FLOOR - p.w * 0.8)) < 1e-6);
  step(g, none, true, 0.01);
  assert.equal(g.cat.inBox, false);
  assert.ok(g.cat.vy < 0);
});

test('presents are landing spots only on level 1', () => {
  const p = level0.presents[0]!;
  const top = FLOOR - p.w * 0.8;
  assert.equal(landingY(level0, p.x + p.w / 2, top - 10, top + 5), top);
  assert.notEqual(landingY(LEVELS[1]!, p.x + p.w / 2, top - 10, top + 5), top);
});

test('a person passing the cat on the floor catches it when the cat is not hidden', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  g.cat.x = 500;
  g.people.push({ x: 500, dir: 1, speed: 80, coat: '#000', phase: 0, grab: false });
  step(g, none, false, 0.01);
  assert.equal(g.phase, 'caught');
});

test('a person passing does not catch the cat while it sits in a box', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  const p = level0.presents[1]!;
  g.cat.x = p.x + p.w / 2;
  g.cat.y = FLOOR - p.w * 0.8;
  g.cat.grounded = true;
  g.cat.inBox = true;
  g.people.push({ x: g.cat.x, dir: 1, speed: 80, coat: '#000', phase: 0, grab: false });
  step(g, none, false, 0.01);
  assert.equal(g.phase, 'playing');
});

test('a cat up on a chain is caught too when a person passes and it is not hidden', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  const chain = level0.garlands[0]!;
  g.cat.x = (chain.x1 + chain.x2) / 2;
  g.cat.y = chain.y;
  g.cat.grounded = true;
  g.people.push({ x: g.cat.x, dir: 1, speed: 80, coat: '#000', phase: 0, grab: false });
  step(g, none, false, 0.01);
  assert.equal(g.phase, 'caught');
});

test('on a level without boxes a cat hiding on a chain is not caught', () => {
  const g = newGame(1);
  g.spawnIn = 999;
  const chain = LEVELS[1]!.garlands[0]!;
  g.cat.x = (chain.x1 + chain.x2) / 2;
  g.cat.y = chain.y;
  g.cat.grounded = true;
  g.people.push({ x: g.cat.x, dir: 1, speed: 80, coat: '#000', phase: 0, grab: false });
  step(g, { ...none, down: true }, false, 0.01);
  assert.equal(g.cat.hidden, true);
  assert.equal(g.phase, 'playing');
});

test('on the first level holding down on a chain fades the cat out', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  const chain = level0.garlands[0]!;
  g.cat.x = (chain.x1 + chain.x2) / 2;
  g.cat.y = chain.y;
  g.cat.grounded = true;
  step(g, { ...none, down: true }, false, 0.01);
  assert.equal(g.cat.hidden, true);
});

test('touching a bauble pops it and adds points', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  const b = g.baubles[0]!;
  g.cat.x = b.x;
  g.cat.y = b.y + 12;
  g.cat.grounded = true;
  step(g, none, false, 0.01);
  assert.equal(b.popped, true);
  assert.equal(g.score, 10);
});

test('popping every bauble ends a level and moves on to the next one', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  for (const b of g.baubles) b.popped = true;
  step(g, none, false, 0.01);
  assert.equal(g.phase, 'levelDone');
});

test('the score carries into the next level', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  for (const b of g.baubles) b.popped = true;
  g.score = 110;
  step(g, none, false, 0.01);
  assert.equal(g.phase, 'levelDone');
  const next = newGame(g.levelIndex + 1, g.score);
  assert.equal(next.levelIndex, 1);
  assert.equal(next.score, 110);
  assert.equal(next.phase, 'playing');
});

test('every chain in every level can be reached from the floor', () => {
  // A jump goes up about 114 px and clears a gap of about 120 px sideways. The cat can also drop to any lower surface.
  const maxUp = 114;
  const maxGap = 120;
  for (const level of LEVELS) {
    const nodes = [{ y: FLOOR, x1: 0, x2: 960 }, ...level.garlands];
    const seen = new Set<number>([0]);
    const queue = [0];
    while (queue.length > 0) {
      const a = nodes[queue.shift()!]!;
      nodes.forEach((b, j) => {
        if (seen.has(j)) return;
        const gap = Math.max(b.x1 - a.x2, a.x1 - b.x2, 0);
        const reach = b.y > a.y || (a.y - b.y <= maxUp);
        if (gap <= maxGap && reach) {
          seen.add(j);
          queue.push(j);
        }
      });
    }
    assert.equal(seen.size, nodes.length, `not every chain is reachable in ${level.name}`);
  }
});

test('the win screen keeps confetti falling until a new game starts', () => {
  const g = newGame(2, 0, 'won');
  for (let i = 0; i < 200; i++) step(g, none, false, 0.02);
  assert.ok(g.confetti.length > 0);
  assert.equal(g.phase, 'won');
});

test('the run time counts only while playing and carries into the next level', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  for (let i = 0; i < 10; i++) step(g, none, false, 0.1);
  assert.ok(Math.abs(g.elapsed - 1) < 1e-9);
  g.phase = 'caught';
  step(g, none, false, 0.5);
  assert.ok(Math.abs(g.elapsed - 1) < 1e-9);
  assert.equal(newGame(1, 0, 'playing', 5).elapsed, 5);
});

test('standing on the X on level 2 starts a five second disco in which nobody spots the cat', () => {
  const g = newGame(1);
  g.spawnIn = 999;
  g.cat.x = LEVELS[1]!.secret!.x;
  g.cat.y = FLOOR;
  g.cat.grounded = true;
  step(g, none, false, 0.01);
  assert.equal(g.discoDone, true);
  assert.ok(Math.abs(g.disco - 5) < 0.05);
  g.people.push({ x: g.cat.x, dir: 1, speed: 0, coat: '#000', phase: 0, grab: false });
  step(g, none, false, 0.01);
  assert.equal(g.phase, 'playing');
  step(g, none, false, 5);
  assert.equal(g.disco, 0);
  step(g, none, false, 0.01);
  assert.equal(g.phase, 'caught');
});

test('holding down on the floor does not hide the cat on any level', () => {
  for (const index of [0, 1, 2]) {
    const g = newGame(index);
    g.spawnIn = 999;
    g.cat.x = 500;
    g.cat.y = FLOOR;
    g.cat.grounded = true;
    step(g, { ...none, down: true }, false, 0.01);
    assert.equal(g.cat.hidden, false, `level ${index}`);
  }
});
