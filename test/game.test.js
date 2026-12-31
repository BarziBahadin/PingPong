import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, Score, LEVELS, BAT_Z } from '../src/game.js';

const DT = 1 / 120;
// Put a live ball anywhere, as if `hitter` just played it, with both bats out of the way.
function rally(hitter, ball, extra = {}) {
  const points = [], g = new Game({ on: { point: p => points.push(p) } });
  g.phase = 'rally'; g.hitter = hitter; g.serving = false; g.legal = false;
  Object.assign(g.ball, { vx: 0, vy: 0, vz: 0 }, ball); Object.assign(g, extra);
  g.moveBat = () => {}; g.bats.you.x = g.bats.cpu.x = 9;
  for (let i = 0; i < 600 && !points.length; i++) g.step(DT);
  return points[0];
}

test('your own shot landing on your own side loses the point (the old game gave it to you)', () => {
  assert.equal(rally('you', { x: 0, y: 0.4, z: 1 }).winner, 'cpu');
  assert.equal(rally('cpu', { x: 0, y: 0.4, z: -1 }).winner, 'you');
});
test('into the net loses the point', () => {
  assert.deepEqual([rally('you', { x: 0, y: 0.12, z: 0.3, vz: -5 })].map(p => [p.winner, p.why]), [['cpu', 'Net']]);
});
test('off the table without a bounce loses the point', () => {
  assert.equal(rally('you', { x: 0, y: 0.5, z: 0, vy: 3, vz: -7 }).winner, 'cpu');
  assert.equal(rally('you', { x: 0, y: 0.5, z: -0.2, vx: 6, vy: 2, vz: -1 }).winner, 'cpu');
});
test('a good shot nobody reaches wins the point', () => {
  assert.equal(rally('you', { x: 0, y: 0.5, z: -0.1, vz: -4 }).winner, 'you');
});
test('first to 11, win by 2', () => {
  const s = new Score(); s.you = 10; s.cpu = 10;
  assert.equal(s.point('you'), null); assert.equal(s.point('you'), 'you');
  s.point('cpu'); assert.equal(s.cpu, 10, 'no points after the match is won');
});
test('serve swaps every 2 points, then every point from 10-10', () => {
  const s = new Score(), order = [];
  for (let i = 0; i < 24; i++) { order.push(s.server[0]); s[i % 2 ? 'you' : 'cpu']++; }
  assert.equal(order.join(''), 'yyccyyccyyccyyccyyccycyc');
});
test('serves bounce once on each side and never fault', () => {
  for (let i = 0; i < 400; i++) {
    const sides = [], points = [], g = new Game({ on: { bounce: b => sides.push(b.side), point: p => points.push(p) } });
    g.reset(['easy', 'medium', 'hard'][i % 3]); g.target.x = Math.random() * 3.4 - 1.7; g.target.y = 0.12 + Math.random() * 1.3;
    for (let k = 0; k < Math.random() * 90; k++) g.step(DT);
    g.serve(); g.moveBat = () => {}; g.bats.cpu.x = 9;
    while (!points.length) g.step(DT);
    assert.deepEqual([sides[0], sides[1], points[0].winner], ['you', 'cpu', 'you'], `serve ${i}: ${JSON.stringify(points[0])}`);
  }
});
test('no serving once the match is won, and it always ends', () => {
  let over = 0; const g = new Game({ on: { over: () => over++ } });
  g.score.you = 10; g.score.cpu = 3; g.phase = 'rally'; g.end('you', 'Missed'); g.serve();
  assert.equal(g.phase, 'point');
  for (let i = 0; i < 1200; i++) g.step(DT);
  assert.equal(over, 1); assert.equal(g.phase, 'over'); g.serve(); assert.equal(g.phase, 'over');
});
test('topspin dips and kicks, backspin floats, sidespin curves, and all of them can land', () => {
  const shot = (vy, vx) => {
    const g = new Game(); Object.assign(g, { phase: 'rally', hitter: 'cpu' }); Object.assign(g.ball, { x: 0, y: 0.4, z: BAT_Z });
    g.shoot('you', 0, 0, { vx, vy }); g.moveBat = () => {}; g.bats.cpu.x = 9;
    const spin = [g.ball.top, g.ball.side]; let peak = 0, mid, land;
    g.on = { bounce: b => (land ??= b) };
    for (let i = 0; i < 200 && !land; i++) { g.step(DT); peak = Math.max(peak, g.ball.y); if (g.ball.z < 0) mid ??= g.ball.x; }
    return { spin, peak, land, bend: mid - land.x * BAT_Z / (BAT_Z - land.z) } // off the straight line, at the net;
  };
  const flat = shot(0, 0), top = shot(3, 0), back = shot(-3, 0), side = shot(0, 5);
  assert.ok(top.spin[0] > 0.5 && back.spin[0] < -0.5 && side.spin[1] > 0.5);
  assert.ok(top.peak > back.peak, 'topspin arcs higher and drops');
  assert.ok(side.bend < -0.05 && Math.abs(flat.bend) < 0.05, `sidespin bends ${side.bend}`);
  for (const s of [flat, top, back, side]) assert.equal(s.land.side, 'cpu');
});
test('the levels get harder', () => {
  const avg = level => {
    let shots = 0, n = 0; const g = new Game({ on: { point() { shots += g.rally; n++; g.score = new Score(); } } }); g.reset(level);
    while (n < 250) { // a steady player who always gets there
      if (g.phase === 'serve' && g.server === 'you' && g.wait > 0.3) g.serve();
      const p = g.phase === 'rally' && g.predict('you'); if (p) Object.assign(g.target, p); g.step(DT);
    }
    return shots / n;
  };
  const [a, b, c] = Object.keys(LEVELS).map(avg);
  assert.ok(a < b && b < c, `average rally ${a}, ${b}, ${c}`);
});
test('nothing ever becomes NaN or gets stuck in long random play', () => {
  const g = new Game(); let quiet = 0;
  for (let i = 0; i < 120 * 1200; i++) {
    if (i % 17 === 0) { g.target.x = Math.random() * 3.4 - 1.7; g.target.y = 0.12 + Math.random() * 1.38; }
    if (g.phase === 'serve' && g.server === 'you') g.serve();
    if (g.phase === 'over') g.reset(['easy', 'medium', 'hard'][i % 3]);
    const was = g.score.you + g.score.cpu + g.rally; g.step(DT);
    quiet = g.score.you + g.score.cpu + g.rally === was ? quiet + 1 : 0;
    assert.ok(Number.isFinite(g.ball.x + g.ball.y + g.ball.z + g.bats.you.x)); assert.ok(quiet < 120 * 8, `stuck in ${g.phase}`);
  }
});
