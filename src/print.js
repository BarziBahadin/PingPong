// The prize: a match seen from above like a long-exposure photo. One streak of light per shot, wider where the ball flew higher.
import { TABLE } from './game.js';
import { store } from './store.js';

const KEEP = 24;
const NAMES = { easy: 'Club', medium: 'Rooftop', hard: 'Arena' };
const INKS = {
  easy:   { top: '#0f3f73', end: '#071a33', you: '#ffe9c4', cpu: '#4aa3ff', last: '#ffb03a' },
  medium: { top: '#4a2a5e', end: '#140f2b', you: '#ffd9b8', cpu: '#2fd0c4', last: '#ff8a5c' },
  hard:   { top: '#1a2f8f', end: '#060818', you: '#ffffff', cpu: '#5b7bff', last: '#ff3d52' },
};
export const nameOf = place => NAMES[place];
export const dateOf = p => new Date(p.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// Records a match as whole centimetres: [side, x, z, height, x, z, height, ...]
export class Recorder {
  constructor() { this.clear(); }
  clear() { this.shots = []; this.now = null; }
  hit(side, ball) { this.now = [side === 'you' ? 1 : 0]; this.shots.push(this.now); this.add(ball); }
  add(b) { this.at = { x: b.x, z: b.z }; this.now.push(Math.round(b.x * 100), Math.round(b.z * 100), Math.max(0, Math.round(b.y * 100))); }
  track(b) { if (this.now && Math.hypot(b.x - this.at.x, b.z - this.at.z) > 0.12 && Math.abs(b.z) < 3.1 && Math.abs(b.x) < 2.3) this.add(b); }
  stop() { this.now = null; }
}

const shotLine = (g, s, colour, extra = 0) => {
  const n = (s.length - 1) / 3; if (n < 2) return;
  const P = i => [s[1 + i * 3] / 100, s[2 + i * 3] / 100, s[3 + i * 3] / 100], a = [], b = [];
  for (let i = 0; i < n; i++) {
    const p = P(i), q = P(Math.min(i + 1, n - 1)), o = P(Math.max(i - 1, 0)), dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1, w = 0.007 + p[2] * 0.05 + extra;
    a.push([p[0] - dz / l * w, p[1] + dx / l * w]); b.unshift([p[0] + dz / l * w, p[1] - dx / l * w]);
  }
  g.fillStyle = colour; g.beginPath(); [...a, ...b].forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.fill();
};

/* Paint a print on a canvas with a 5:7 shape. `part` from 0 to 1 draws only the first shots. */
export function paint(canvas, p, part = 1) {
  const g = canvas.getContext('2d'), k = INKS[p.place], u = canvas.width / 1000, { w, l } = TABLE;
  g.setTransform(u, 0, 0, u, 0, 0);
  const bg = g.createLinearGradient(0, 0, 0, 1400); bg.addColorStop(0, k.top); bg.addColorStop(1, k.end); g.fillStyle = bg; g.fillRect(0, 0, 1000, 1400);
  g.save(); g.translate(500, 560); g.scale(182, 182);
  g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(-w / 2, -l / 2, w, l);
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.02; g.strokeRect(-w / 2, -l / 2, w, l);
  g.lineWidth = 0.008; g.beginPath(); g.moveTo(0, -l / 2); g.lineTo(0, l / 2); g.stroke();
  g.lineWidth = 0.02; g.beginPath(); g.moveTo(-w / 2 - 0.2, 0); g.lineTo(w / 2 + 0.2, 0); g.stroke();
  g.save(); g.beginPath(); g.rect(-2.75, -3.08, 5.5, 5.85); g.clip(); g.globalCompositeOperation = 'lighter';
  const n = Math.ceil(p.shots.length * part), end = p.shots.length - 1;
  const light = (s, colour, a) => { g.globalAlpha = 0.1 * a; shotLine(g, s, colour, 0.06); g.globalAlpha = 0.16 * a; shotLine(g, s, colour, 0.02); g.globalAlpha = 0.6 * a; shotLine(g, s, colour, -0.002); };
  for (let i = 0; i < n; i++) if (i < end) light(p.shots[i], p.shots[i][0] ? k.you : k.cpu, 1);
  if (n > end && end >= 0) { g.globalCompositeOperation = 'source-over'; light(p.shots[end], k.last, 2); g.globalAlpha = 1; shotLine(g, p.shots[end], k.last, 0.012); } // match point goes on top
  g.restore(); g.restore();
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.letterSpacing = '0px';
  g.font = '900 250px Shoulders, Impact, sans-serif'; g.textAlign = 'left'; g.fillText(`${p.you}–${p.cpu}`, 56, 1322);
  g.textAlign = 'right'; g.font = '900 84px Shoulders, Impact, sans-serif'; g.fillStyle = k.last; g.fillText(NAMES[p.place].toUpperCase(), 940, 1218);
  g.fillStyle = '#fff'; g.font = '600 30px Familjen, system-ui, sans-serif'; g.fillText(dateOf(p), 940, 1274); g.fillText(`Longest rally ${p.best}`, 940, 1318);
}

export const prints = {
  all: () => store.get('prints', []),
  add(p) {
    let list = [p, ...this.all()].slice(0, KEEP);
    while (list.length && !store.set('prints', list)) list = list.slice(0, -1); // storage full: drop the oldest
    return list.length > 0;
  },
};

export async function save(p) {
  const c = document.createElement('canvas'); c.width = 2000; c.height = 2800; paint(c, p);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], `pingpong-${NAMES[p.place].toLowerCase()}-${p.you}-${p.cpu}.png`, { type: 'image/png' });
  if (matchMedia('(hover:none)').matches && navigator.canShare?.({ files: [file] })) { // phones: the share sheet can save to Photos
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
