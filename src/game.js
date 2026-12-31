// The match itself: rules, ball physics and the computer player. Nothing here touches the page, so it can be tested in Node.

export const TABLE = { w: 2.8, l: 5, net: 0.18 }; // heights are measured from the table top
export const BALL_R = 0.05;
export const BAT_Z = 2.35;
export const LOW = 0.24; // the lowest a bat goes, so the blade never touches the table
const G = 8.5, BOUNCE = 0.8, FLOOR = -1.38; // real tables are 76 cm high, which is this at our scale
const DIP = 0.5, CURVE = 0.36; // how hard topspin pulls the ball down, and sidespin pulls it sideways

export const LEVELS = {
  easy:   { label: 'Easy',   speed: 2.4, err: 0.135, pace: 0.86, spread: 0.55, spin: 0 },
  medium: { label: 'Medium', speed: 3.6, err: 0.105, pace: 0.74, spread: 0.8, spin: 0.45 },
  hard:   { label: 'Hard',   speed: 6.0, err: 0.092, pace: 0.62, spread: 1.0, spin: 0.9 },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());

// Move a ball one step through the air. b.top: 1 is full topspin, -1 full backspin. b.side: 1 curves right.
function fly(b, dt) {
  const v = Math.abs(b.vz);
  b.vy -= (G + DIP * b.top * v) * dt; b.vx += CURVE * b.side * v * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
}
// Topspin kicks low and forward off the table, backspin sits up and slows.
function bounce(b) {
  b.y = BALL_R; b.vy *= -BOUNCE * (1 - 0.1 * b.top);
  b.vz *= 1 + 0.12 * b.top; b.vx += b.side * 0.35;
  b.top *= 0.5; b.side *= 0.5;
}

const other = s => (s === 'you' ? 'cpu' : 'you');
const dir = s => (s === 'you' ? 1 : -1); // which end of the table a side stands at

// ── Match ────────────────────────────────────────────────────────
// First to 11, win by 2. Serve swaps every 2 points, and every point from 10-10.
export class Score {
  constructor() { this.you = 0; this.cpu = 0; }
  get server() {
    const n = this.you + this.cpu;
    return (n >= 20 ? n : Math.floor(n / 2)) % 2 ? 'cpu' : 'you';
  }
  get winner() {
    if (Math.max(this.you, this.cpu) < 11 || Math.abs(this.you - this.cpu) < 2) return null;
    return this.you > this.cpu ? 'you' : 'cpu';
  }
  point(side) { if (!this.winner) this[side]++; return this.winner; }
}

export class Game {
  constructor({ batR = 0.2, on = {} } = {}) {
    Object.assign(this, { batR, on: {}, level: LEVELS.medium, auto: false });
    this.ball = { x: 0, y: 0.35, z: 2.1, vx: 0, vy: 0, vz: 0, top: 0, side: 0 };
    this.bats = { you: { x: 0, y: 0.35, vx: 0, vy: 0 }, cpu: { x: 0, y: 0.35, vx: 0, vy: 0 } };
    this.target = { x: 0, y: 0.35 };
    this.reset();
    this.on = on; // after the first reset, so the page is never called before it is ready
  }
  emit(name, data) { this.on[name]?.(data); }
  reset(level) {
    if (level) this.level = LEVELS[level];
    this.score = new Score();
    this.best = 0;
    this.ready();
  }
  ready() {
    this.phase = 'serve'; this.wait = 0; this.rally = 0;
    this.server = this.score.server; this.hitter = null;
    this.aim = this.newAim();
    this.emit('ready', this.server);
  }
  newAim() {
    const e = this.level.err * (0.8 + 0.25 * Math.min(2, Math.abs(this.ball.vz) / 5) + 0.3 * Math.hypot(this.ball.top, this.ball.side));
    return { x: gauss() * e, y: gauss() * e };
  }
  serve() {
    if (this.phase !== 'serve') return;
    const b = this.ball, d = dir(this.server), d1 = 0.9, h = Math.max(0.3, b.y - BALL_R);
    const reach = 2.25 + Math.random() * 0.6;
    b.vz = Math.sqrt((reach - 0.8 * d1) * G * d1 / (1.6 * h));
    const t = d1 / b.vz;
    b.vy = (0.5 * G * t * t - h) / t;
    b.vx = (Math.random() - 0.5) * 0.9 - b.x * 0.9;
    b.vz *= -d;
    this.phase = 'rally'; this.hitter = this.server;
    this.serving = true; this.legal = false;
    this.emit('hit', { side: this.server, serve: true });
  }
  // Pick a landing spot and work out the shot that gets there.
  shoot(side, dx, dy, bat) {
    const b = this.ball, d = dir(side), you = side === 'you' && !this.auto;
    let tx, tz, T, top, curl;
    if (you) {
      tx = dx * 4.6 + bat.vx * 0.16;
      tz = 1.45 + dy * 3.4 + clamp(bat.vy, -3, 3) * 0.1;
      T = 0.78 - Math.min(0.24, Math.hypot(bat.vx, bat.vy) * 0.045) - Math.min(0.1, this.rally * 0.006);
      top = clamp(bat.vy / 3.5, -1, 1); curl = clamp(bat.vx / 6, -1, 1); // brush the ball to spin it
    } else {
      tx = (Math.random() * 2 - 1) * 1.15 * this.level.spread;
      tz = 1.1 + Math.random() * (0.5 + 0.55 * this.level.spread);
      T = this.level.pace - Math.min(0.12, this.rally * 0.006);
      top = (Math.random() * 1.6 - 0.6) * this.level.spin; curl = (Math.random() * 2 - 1) * this.level.spin;
    }
    const y = b.y - BALL_R;
    b.top = top; b.side = curl;
    b.vz = (-d * tz - b.z) / T;
    const v = Math.abs(b.vz);
    b.vx = (tx - b.x) / T - 0.5 * CURVE * curl * v * T;
    b.vy = 0.5 * (G + DIP * top * v) * T - y / T;
    this.hitter = side; this.legal = false; this.serving = false;
    this.rally++; this.best = Math.max(this.best, this.rally);
    this.aim = this.newAim();
    this.emit('hit', { side });
  }
  end(winner, why) {
    this.phase = 'point'; this.wait = 0;
    const over = this.score.point(winner);
    this.emit('point', { winner, why, over });
  }
  moveBat(side, tx, ty, max, dt) {
    const bat = this.bats[side], px = bat.x, py = bat.y, k = 1 - Math.exp(-26 * dt);
    let sx = (tx - bat.x) * k, sy = (ty - bat.y) * k;
    const s = Math.hypot(sx, sy), m = max * dt;
    if (s > m) { sx *= m / s; sy *= m / s; }
    bat.x = clamp(px + sx, -TABLE.w / 2 - 0.3, TABLE.w / 2 + 0.3);
    bat.y = clamp(py + sy, LOW, 1.5);
    bat.vx += ((bat.x - px) / dt - bat.vx) * 0.2;
    bat.vy += ((bat.y - py) / dt - bat.vy) * 0.2;
  }
  // Where the ball will be when it gets to a bat, counting one bounce.
  predict(side) {
    const b = this.ball, z = dir(side) * BAT_Z;
    const p = { ...b };
    if (b.vz * dir(side) <= 0) return null;
    for (let i = 0; i < 240; i++) {
      fly(p, 1 / 120);
      if (p.y < BALL_R && p.vy < 0 && Math.abs(p.z) < TABLE.l / 2) bounce(p);
      if ((p.z - z) * dir(side) >= 0) return { x: p.x, y: p.y };
    }
    return null;
  }
  robot(side, dt) {
    const p = this.phase === 'rally' && this.hitter !== side ? this.predict(side) : null;
    this.moveBat(side, p ? p.x + this.aim.x : 0, p ? p.y + this.aim.y : 0.35, p ? this.level.speed : 1.6, dt);
  }
  step(dt) {
    const b = this.ball;
    if (this.auto) this.robot('you', dt);
    else this.moveBat('you', this.target.x, this.target.y, 30, dt);
    this.robot('cpu', dt);
    this.wait += dt;

    if (this.phase === 'serve') {
      const bat = this.bats[this.server], k = 1 - Math.exp(-18 * dt);
      b.x += (clamp(bat.x, -1.2, 1.2) - b.x) * k;
      b.y += (0.38 + Math.sin(this.wait * 4) * 0.03 - b.y) * k;
      b.z += (dir(this.server) * 2.1 - b.z) * k;
      b.vx = b.vy = b.vz = b.top = b.side = 0;
      if ((this.server === 'cpu' || this.auto) && this.wait > 1) this.serve();
      return;
    }
    const pz = b.z;
    fly(b, dt);
    const onTable = Math.abs(b.x) < TABLE.w / 2 + 0.02 && Math.abs(b.z) < TABLE.l / 2 + 0.02;
    const landed = b.y < BALL_R && b.vy < 0 && onTable && b.y > -0.12;
    if (landed) bounce(b);
    const side = b.z > 0 ? 'you' : 'cpu';

    if (this.phase === 'point') {
      if (landed) this.emit('bounce', { side, x: b.x, z: b.z, dead: true });
      if (b.y < FLOOR + BALL_R && b.vy < 0) { b.y = FLOOR + BALL_R; b.vy *= -0.7; b.vx *= 0.8; b.vz *= 0.8; b.top = b.side = 0; } // rolls away on the floor
      if (this.wait > (this.score.winner ? 1.1 : 1.25)) {
        if (this.score.winner) { this.phase = 'over'; this.emit('over', this.score.winner); }
        else this.ready();
      }
      return;
    }
    if (this.phase !== 'rally') return;

    if (landed) {
      this.emit('bounce', { side, x: b.x, z: b.z });
      if (side === this.hitter) {
        if (this.serving) this.serving = false;
        else return this.end(other(this.hitter), 'Own side');
      } else if (this.legal) return this.end(this.hitter, 'Two bounces');
      else this.legal = true;
    }
    if (pz * b.z < 0 && b.y < TABLE.net + 0.02 && Math.abs(b.x) < TABLE.w / 2 + 0.1) {
      b.z = pz; b.vz *= -0.12; b.vx *= 0.4; b.top = b.side = 0;
      this.emit('net');
      return this.end(other(this.hitter), 'Net');
    }
    const to = other(this.hitter), plane = dir(to) * BAT_Z;
    if (this.legal && (pz - plane) * (b.z - plane) <= 0) {
      const bat = this.bats[to], dx = b.x - bat.x, dy = b.y - bat.y;
      const r = this.batR + (to === 'you' ? 0.07 : 0);
      if (Math.hypot(dx, dy) < r) { b.z = plane; return this.shoot(to, dx, dy, bat); }
    }
    if (b.y < FLOOR + BALL_R || Math.abs(b.z) > 5.5 || Math.abs(b.x) > 4.5) {
      return this.legal ? this.end(this.hitter, 'Missed') : this.end(other(this.hitter), 'Long');
    }
  }
}

// One short line on why a point ended.
export const because = ({ winner, why }) => ({
  Net: winner === 'you' ? 'They hit the net' : 'Into the net',
  Long: winner === 'you' ? 'They missed the table' : 'Off the table',
  Missed: winner === 'you' ? 'Got past them' : 'Got past you',
}[why] || why);
