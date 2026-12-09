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

test('holding down inside a present hides the cat and stops it walking', () => {
  const g = newGame(0);
  const p = level0.presents[0]!;
  g.cat.x = p.x + p.w / 2;
  step(g, { ...none, down: true, right: true }, false, 0.1);
  assert.equal(g.cat.hidden, true);
  assert.equal(g.cat.x, p.x + p.w / 2);
});

test('a person passing the cat on the floor catches it when the cat is not hidden', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  g.cat.x = 500;
  g.people.push({ x: 500, dir: 1, speed: 80, coat: '#000', phase: 0, grab: false });
  step(g, none, false, 0.01);
  assert.equal(g.phase, 'caught');
});

test('a person passing does not catch the cat while it hides in a present', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  const p = level0.presents[1]!;
  g.cat.x = p.x + p.w / 2;
  g.people.push({ x: g.cat.x, dir: 1, speed: 80, coat: '#000', phase: 0, grab: false });
  step(g, { ...none, down: true }, false, 0.01);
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

test('a cat hiding on a chain is not caught', () => {
  const g = newGame(0);
  g.spawnIn = 999;
  const chain = level0.garlands[0]!;
  g.cat.x = (chain.x1 + chain.x2) / 2;
  g.cat.y = chain.y;
  g.cat.grounded = true;
  g.people.push({ x: g.cat.x, dir: 1, speed: 80, coat: '#000', phase: 0, grab: false });
  step(g, { ...none, down: true }, false, 0.01);
  assert.equal(g.cat.hidden, true);
  assert.equal(g.phase, 'playing');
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
