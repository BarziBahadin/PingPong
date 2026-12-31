// Three places to play, each with its own light: a club in the afternoon, a rooftop at dusk, an arena at night.
import * as T from '../vendor/three.js';
import { H, rand, canvas, tex, grain, std, mesh, box, flare, makeTable } from './looks.js';

const flat = (w, d, m, y = 0) => { const f = new T.Mesh(new T.PlaneGeometry(w, d), m); f.rotation.x = -Math.PI / 2; f.position.y = y; f.receiveShadow = true; return f; };
const lit = (colour, o = {}) => new T.MeshBasicMaterial({ color: colour, fog: false, ...o });
// What shiny things reflect: a dim room with a few bright panels. [colour, width, height, x, y, z]
function room(sky, ground, panels) {
  const s = new T.Scene(), paint = canvas(4, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); sky.forEach((c, i) => l.addColorStop(i / (sky.length - 1) * 0.5, c)); l.addColorStop(0.52, ground); l.addColorStop(1, ground); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  s.add(new T.Mesh(new T.SphereGeometry(40, 32, 24), new T.MeshBasicMaterial({ map: tex(paint), side: T.BackSide })));
  for (const [c, power, w, h, x, y, z] of panels) { const m = new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }); m.color.multiplyScalar(power); const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.lookAt(0, 1, 0); s.add(p); }
  return s;
}
const planks = (tones, w = 1024, h = 1024, cols = 8) => canvas(w, h, g => {
  const cw = w / cols;
  for (let i = 0; i < cols; i++) for (let y = -rand() * 400; y < h;) {
    const len = 260 + rand() * 420; g.fillStyle = tones[Math.floor(rand() * tones.length)]; g.fillRect(i * cw, y, cw, len);
    for (let k = 0; k < 16; k++) { g.strokeStyle = `rgba(60,30,10,${0.03 + rand() * 0.09})`; g.lineWidth = 0.6 + rand() * 1.6; const x = i * cw + rand() * cw; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 4, y + len * 0.3, x - 4, y + len * 0.7, x, y + len); g.stroke(); }
    g.fillStyle = 'rgba(30,14,4,.55)'; g.fillRect(i * cw, y, cw, 1.6); y += len;
  }
  g.fillStyle = 'rgba(30,14,4,.5)'; for (let i = 0; i < cols; i++) g.fillRect(i * cw, 0, 1.6, h);
});

// ── The club ─────────────────────────────────────────────────────
function club() {
  const g = new T.Group(), wood = planks(['#b98550', '#c08c56', '#b07c48', '#c69460', '#b7834e']);
  g.add(flat(46, 40, std({ map: tex(wood, 7, 6), bumpMap: tex(wood, 7, 6, false), bumpScale: 0.6, roughness: 0.34 })));
  const brick = canvas(1024, 512, (c, w, h) => { c.fillStyle = '#cfc8bb'; c.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) { const v = 218 + rand() * 24; c.fillStyle = `rgb(${v},${v - 5},${v - 15})`; c.fillRect(i * 128 + (r % 2) * 64 + 3, r * 32 + 3, 122, 26); } });
  const wall = std({ map: tex(brick, 5, 2.6), bumpMap: tex(brick, 5, 2.6, false), bumpScale: 1.4, roughness: 0.92 }), green = std({ color: '#1f4a3c', roughness: 0.6 }), frame = std({ color: '#20262a', roughness: 0.5, metalness: 0.5 });
  const plaster = std({ map: tex(grain('#d9d3c7'), 4, 2), roughness: 0.95 });
  // back wall, with a painted green band at the bottom
  g.add(box(40, 11, 0.4, wall, 0, 0, -10.2), box(40, 2.3, 0.06, green, 0, 0, -9.97), box(40, 0.09, 0.12, std({ color: '#d9ae78', roughness: 0.5 }), 0, 2.3, -9.95));
  // the window wall on the left: sun really comes through the gaps
  const X = -8.2; g.add(box(0.5, 1.7, 40, plaster, X, 0, 4), box(0.5, 2.4, 40, plaster, X, 8.6, 4));
  for (let i = 0; i < 9; i++) { const z = -10 + i * 3.6; g.add(box(0.5, 7, 0.9, plaster, X, 1.7, z)); for (const k of [0.9, 1.8]) g.add(box(0.09, 7, 0.07, frame, X, 1.7, z + k * 1)); for (const y of [3.4, 5.1, 6.8]) g.add(box(0.09, 0.07, 3, frame, X, y, z + 1.8)); }
  const garden = canvas(256, 64, (c, w, h) => { const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#fffdf4'); l.addColorStop(0.5, '#fff3cf'); l.addColorStop(1, '#c9d59a'); c.fillStyle = l; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${120 + rand() * 60},${150 + rand() * 50},80,.35)`; c.beginPath(); c.arc(rand() * w, h * (0.5 + rand() * 0.5), 4 + rand() * 9, 0, 7); c.fill(); } });
  const out = new T.Mesh(new T.PlaneGeometry(44, 13), lit('#ffffff', { map: tex(garden) })); out.position.set(X - 3, 5, 4); out.rotation.y = Math.PI / 2; g.add(out);
  g.add(box(0.5, 11, 40, plaster, 11, 0, 4));
  // ceiling beams and long lamps
  for (let i = 0; i < 5; i++) g.add(box(20, 0.5, 0.35, frame, 1.4, 9.4, -8 + i * 4.4));
  for (const x of [-2.6, 2.6]) for (const z of [-6, -1]) g.add(box(0.28, 0.12, 3.4, frame, x, 8.2, z, false), box(0.2, 0.03, 3.3, lit('#fff6e0'), x, 8.17, z, false));
  // a folded table, a bench and ball bins against the wall
  const blue = std({ color: '#174a86', roughness: 0.45 });
  for (const [x, r] of [[5.2, -0.12], [6.1, -0.12]]) { const t = box(2.8, 2.5, 0.06, blue, x, 0.45, -8.9); t.rotation.y = r; g.add(t, box(2.4, 0.08, 0.7, frame, x, 0.2, -8.9), box(0.08, 0.5, 0.08, frame, x - 1, 0, -8.7), box(0.08, 0.5, 0.08, frame, x + 1, 0, -8.7)); }
  const oak = std({ color: '#a8743f', roughness: 0.5 }); g.add(box(4.6, 0.12, 0.8, oak, -4, 0.8, -9.2), ...[-1.9, 0, 1.9].map(k => box(0.1, 0.8, 0.7, frame, -4 + k, 0, -9.2)));
  const bin = mesh(new T.CylinderGeometry(0.42, 0.36, 0.8, 28, 1, true), std({ color: '#d8dcdd', roughness: 0.6, side: T.DoubleSide }), 0.6, 0.42, -9); g.add(bin);
  const white = std({ color: '#ffffff', roughness: 0.5 }), small = new T.SphereGeometry(0.075, 12, 10); for (let i = 0; i < 26; i++) g.add(mesh(small, i % 5 ? white : std({ color: '#f58a2c', roughness: 0.5 }), 0.6 + (rand() - 0.5) * 0.6, 0.74 + rand() * 0.12, -9 + (rand() - 0.5) * 0.6, false));
  for (const [x, z] of [[-4.6, -4.2], [4.3, -5.8], [-3.4, 1.8], [3.9, -1.7]]) g.add(mesh(small, white, x, 0.075, z)); // stray balls
  return { group: g, name: 'The club', table: '#12508f', spot: '#ffb03a', fog: ['#d8cdb8', 26, 70], sky: '#d8cdb8', exposure: 0.92,
    sun: ['#ffe2b0', 4.6, -12, 9.5, 3.4], rim: ['#cfe2ff', 0.5, 6, 6, 6], hemi: ['#fff4e2', '#9a7350', 0.75], envPower: 0.6, front: 0.5,
    env: room(['#cfc7b8', '#e8dfce'], '#7a5a3a', [['#fff1d0', 7, 5, 9, -9, 6, 3], ['#fff1d0', 7, 5, 9, -9, 6, -7], ['#fff6e0', 4, 8, 1, 0, 9, -2]]) };
}

// ── The rooftop ──────────────────────────────────────────────────
function rooftop() {
  const g = new T.Group(), deck = planks(['#5b4a40', '#64524a', '#544339', '#6b584c'], 1024, 1024, 7);
  g.add(flat(24, 22, std({ map: tex(deck, 4, 4), bumpMap: tex(deck, 4, 4, false), bumpScale: 1.6, roughness: 0.5 })));
  // sky and far city, painted small so it reads as out of focus
  const sky = canvas(1024, 512, (c, w, h) => {
    const l = c.createLinearGradient(0, 0, 0, h); [[0, '#141a3d'], [0.42, '#3a3268'], [0.62, '#a2486f'], [0.74, '#ee7a50'], [0.82, '#ffbd6b'], [0.86, '#ffd391']].forEach(([a, b]) => l.addColorStop(a, b)); l.addColorStop(1, '#2a2140'); c.fillStyle = l; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = rand() * w, y = h * (0.52 + rand() * 0.26), r = 40 + rand() * 120, k = c.createRadialGradient(0, 0, 0, 0, 0, r); k.addColorStop(0, `rgba(255,${130 + rand() * 70},120,.16)`); k.addColorStop(1, 'rgba(255,150,120,0)'); c.save(); c.translate(x, y); c.scale(1, 0.13); c.fillStyle = k; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); }
    for (const [base, tall, tone, dots] of [[0.865, 0.1, '#6d3f62', 0], [0.88, 0.16, '#352a50', 260], [0.92, 0.13, '#1c1836', 420]]) {
      c.fillStyle = tone; const tops = []; for (let x = 0; x < w;) { const bw = 12 + rand() * 34, bh = h * tall * (0.25 + rand() * rand()); c.fillRect(x, h * base - bh, bw + 1, h); tops.push([x, bw, h * base - bh]); x += bw; }
      for (let i = 0; i < dots; i++) { const [x, bw, y] = tops[Math.floor(rand() * tops.length)]; c.fillStyle = `rgba(255,${190 + rand() * 50},${110 + rand() * 90},${0.35 + rand() * 0.5})`; c.fillRect(x + 2 + rand() * (bw - 4), y + 3 + rand() * (h * 0.94 - y), 1.6, 1.6); }
    }
  });
  const dome = new T.Mesh(new T.CylinderGeometry(46, 46, 60, 64, 1, true), lit('#ffffff', { map: tex(sky, -2, 1), side: T.BackSide })); dome.position.y = 11.5; dome.rotation.y = 0.6; g.add(dome);
  // nearer towers with lit windows
  const face = canvas(256, 512, (c, w, h) => { c.fillStyle = '#17152c'; c.fillRect(0, 0, w, h); for (let y = 0; y < 42; y++) for (let x = 0; x < 17; x++) { const on = rand(); c.fillStyle = on > 0.7 ? `rgba(255,${180 + rand() * 50},${110 + rand() * 80},${0.2 + rand() * rand() * 0.75})` : 'rgba(84,80,130,.22)'; c.fillRect(6 + x * 14.6, 6 + y * 12, 9, 6.5); } const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(200,90,110,.22)'); l.addColorStop(0.5, 'rgba(40,24,60,.1)'); c.fillStyle = l; c.fillRect(0, 0, w, h); });
  for (const [x, z, w, top, r] of [[-15, -24, 7, 7, 0], [-6.5, -29, 6, 4.5, 0.2], [2, -31, 7, 3, 0], [10, -27, 6, 9, -0.2], [18, -23, 7, 5.5, 0.1], [-23, -15, 7, 9.5, 0.4], [24, -14, 7, 7.5, -0.3]]) { const b = mesh(new T.BoxGeometry(w, 30, w), lit('#ffffff', { map: tex(face, 1, 1) }), x, top - 15, z, false); b.rotation.y = r; g.add(b); }
  // parapet, rail, planters
  const conc = std({ map: tex(grain('#6d6872', 14000, 0.12), 6, 1), roughness: 0.92 }), iron = std({ color: '#17181d', metalness: 0.8, roughness: 0.4 });
  g.add(box(22, 1.5, 0.4, conc, 0, 0, -8.6), box(22.3, 0.12, 0.6, conc, 0, 1.5, -8.6)); for (const s of [-1, 1]) g.add(box(0.4, 1.5, 20, conc, s * 10.4, 0, 1.2), box(0.6, 0.12, 20, conc, s * 10.4, 1.5, 1.2));
  g.add(box(22, 0.06, 0.06, iron, 0, 2.35, -8.6), ...Array.from({ length: 10 }, (_, i) => box(0.05, 0.8, 0.05, iron, -9.9 + i * 2.2, 1.6, -8.6)));
  const pot = std({ color: '#2a2529', roughness: 0.7 }), leaf = std({ color: '#2f5238', roughness: 0.8, side: T.DoubleSide }), blade = new T.PlaneGeometry(0.09, 1.7).translate(0, 0.85, 0);
  for (const x of [-7.6, -5.2, 5.4, 7.8]) { g.add(box(1.9, 0.85, 0.8, pot, x, 0, -7.6)); const n = 70, im = new T.InstancedMesh(blade, leaf, n), o = new T.Object3D(); for (let i = 0; i < n; i++) { o.position.set(x + (rand() - 0.5) * 1.6, 0.8, -7.6 + (rand() - 0.5) * 0.5); o.rotation.set((rand() - 0.5) * 0.7, rand() * 6, (rand() - 0.5) * 0.7); o.scale.setScalar(0.55 + rand() * 0.7); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.castShadow = true; g.add(im); }
  // string lights
  const bulb = new T.SphereGeometry(0.085, 14, 10), hot = lit('#ffe3a6'); for (const s of [-1, 1]) g.add(box(0.1, 6.6, 0.1, iron, s * 7.2, 0, -7.3), box(0.1, 6.6, 0.1, iron, s * 7.2, 0, 5));
  const strand = (a, b, sag, n) => { for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t); if (i < n) { const t2 = (i + 1) / n, q = new T.Vector3(a[0] + (b[0] - a[0]) * t2, a[1] + (b[1] - a[1]) * t2 - sag * 4 * t2 * (1 - t2), a[2] + (b[2] - a[2]) * t2), p = new T.Vector3(x, y, z), w = mesh(new T.CylinderGeometry(0.012, 0.012, p.distanceTo(q), 5).rotateX(Math.PI / 2), iron, 0, 0, 0, false); w.position.copy(p).lerp(q, 0.5); w.lookAt(q); g.add(w); } if (i && i < n) { g.add(mesh(bulb, hot, x, y - 0.12, z, false), flare('#ffb457', 1.15, x, y - 0.12, z, 0.75)); } } };
  strand([-7.2, 6.5, -7.3], [7.2, 6.5, -7.3], 0.9, 13); strand([-7.2, 6.5, -7.3], [7.2, 6.5, 5], 1.1, 15); strand([7.2, 6.5, -7.3], [-7.2, 6.5, 5], 1.1, 15);
  return { group: g, name: 'The rooftop', table: '#0f6d74', spot: '#ff8a5c', fog: ['#5a3b5e', 24, 90], sky: '#2b2549', exposure: 1.0,
    sun: ['#ffd3a4', 3.1, 2.5, 10, 5], rim: ['#ff7d55', 0.8, -4, 3.2, -10], hemi: ['#8d86d8', '#50372f', 1.15], envPower: 0.8, front: 1.1,
    env: room(['#1a2148', '#5a3c70', '#ff9a62'], '#2c2230', [['#ffb05e', 5, 16, 4, 0, 4, -22], ['#ffc978', 6, 9, 0.5, 0, 9, -3], ['#ffc978', 6, 0.5, 9, 0, 9, 2]]) };
}

// ── The arena ────────────────────────────────────────────────────
function arena() {
  const g = new T.Group();
  const mat = canvas(1024, 1024, (c, w, h) => { c.fillStyle = '#6a0f1c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { c.fillStyle = `rgba(${rand() > 0.5 ? '255,150,150' : '0,0,0'},${rand() * 0.08})`; c.fillRect(rand() * w, rand() * h, 2, 1); } const r = c.createRadialGradient(w / 2, h * 0.52, 120, w / 2, h * 0.52, 620); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(4,2,10,.9)'); c.fillStyle = r; c.fillRect(0, 0, w, h); });
  g.add(flat(60, 60, std({ color: '#07070c', roughness: 0.6 }), -0.01), flat(19, 24, std({ map: tex(mat), roughness: 0.88 })));
  // LED boards around the court
  const led = canvas(2048, 128, (c, w, h) => { c.fillStyle = '#0a0f2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff2f45'; c.fillRect(0, h - 9, w, 9); c.font = '900 92px Shoulders, Impact, sans-serif'; c.textBaseline = 'middle'; for (let i = 0; i < 4; i++) { c.fillStyle = '#fff'; c.fillText('PINGPONG', 40 + i * 512, h / 2 + 2); const e = 40 + i * 512 + c.measureText('PINGPONG').width; c.fillStyle = '#ff2f45'; c.beginPath(); c.arc((e + 552 + i * 512) / 2, h / 2 - 3, 20, 0, 7); c.fill(); } });
  const board = n => lit('#ffffff', { map: tex(led, n, 1) }), dark = std({ color: '#0a0b12', roughness: 0.6 });
  const rail = (w, x, z, r, n) => { const b = new T.Group(); b.add(mesh(new T.PlaneGeometry(w, 1.25), board(n), 0, 0.72, 0.07, false), box(w, 1.36, 0.1, dark, 0, 0, 0)); b.position.set(x, 0, z); b.rotation.y = r; g.add(b); };
  rail(19, 0, -9.5, 0, 1); rail(21, -9.5, 1, Math.PI / 2, 1); rail(21, 9.5, 1, -Math.PI / 2, 1);
  // stands: rows of people painted small, so they sit softly out of focus behind the court
  const crowd = canvas(1024, 512, (c, w, h) => {
    c.fillStyle = '#06060d'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 13; r++) { const y = 26 + r * 40, light = 0.25 + r / 13 * 0.6; for (let i = -1; i < 42; i++) { if (rand() < 0.07) continue; const x = i * 25 + (r % 2) * 12 + rand() * 6, s = 0.9 + rand() * 0.25, tone = [[120, 52, 56], [52, 62, 92], [150, 150, 156], [34, 36, 46], [44, 44, 52], [96, 92, 84], [66, 72, 88]][Math.floor(rand() * 7)], skin = [[214, 164, 130], [160, 110, 80], [104, 70, 50], [230, 186, 152]][Math.floor(rand() * 4)], f = (q, l) => `rgb(${q.map(v => Math.round(v * l)).join()})`;
      c.fillStyle = f(tone, light * 0.62); c.beginPath(); c.moveTo(x - 13 * s, y + 44); c.quadraticCurveTo(x - 14 * s, y + 15 * s, x - 4 * s, y + 12 * s); c.lineTo(x + 4 * s, y + 12 * s); c.quadraticCurveTo(x + 14 * s, y + 15 * s, x + 13 * s, y + 44); c.fill(); c.fillStyle = f(skin, light * 0.8); c.beginPath(); c.ellipse(x, y + 4, 6 * s, 7.6 * s, 0, 0, 7); c.fill(); c.fillStyle = f([40, 28, 22], light); c.beginPath(); c.ellipse(x, y + 0.5, 6.3 * s, 5.6 * s, 0, Math.PI, 7); c.fill(); }
    c.fillStyle = 'rgba(4,4,10,.55)'; c.fillRect(0, y + 38, w, 5); }
    const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(4,4,12,.95)'); l.addColorStop(0.55, 'rgba(4,4,12,.35)'); l.addColorStop(1, 'rgba(4,4,12,.05)'); c.fillStyle = l; c.fillRect(0, 0, w, h);
  });
  const soft = canvas(300, 150, c => { c.imageSmoothingQuality = 'high'; c.drawImage(crowd, 0, 0, 300, 150); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(190,215,255,${0.25 + rand() * 0.5})`; c.fillRect(rand() * 300, 20 + rand() * 120, 1.4, 1.4); } }); // small on purpose: it blurs like a camera would
  const stand = (w, x, z, r, n) => { const p = new T.Mesh(new T.PlaneGeometry(w, 13.5), lit('#ffffff', { map: tex(soft, n, 1) })); p.rotation.order = 'YXZ'; p.rotation.set(-0.62, r, 0); p.position.set(x, 6.3, z); g.add(p); return p; };
  const stands = [stand(34, 0, -15.5, 0, 1.3), stand(34, -15.6, 0, Math.PI / 2, 1.3), stand(34, 15.6, 0, -Math.PI / 2, 1.3)];
  // rig of lamps, with beams through the haze
  const truss = std({ color: '#14161f', metalness: 0.7, roughness: 0.5 }), beam = new T.MeshBasicMaterial({ color: '#9fb4ff', transparent: true, opacity: 0.045, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, map: tex(canvas(4, 128, (c, w, h) => { const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#fff'); l.addColorStop(1, '#000'); c.fillStyle = l; c.fillRect(0, 0, w, h); })) });
  g.add(box(20, 0.25, 0.25, truss, 0, 11, -8), box(20, 0.25, 0.25, truss, 0, 11.8, -8));
  for (let i = 0; i < 8; i++) { const x = -8.4 + i * 2.4; g.add(mesh(new T.CylinderGeometry(0.2, 0.28, 0.5, 18), truss, x, 10.7, -8, false), flare('#dfe7ff', 2.6, x, 10.4, -7.7, 0.95)); const b = new T.Mesh(new T.CylinderGeometry(0.15, 1.7, 11, 24, 1, true).translate(0, -5.5, 0), beam); b.position.set(x, 10.4, -8); b.rotation.set(-0.42, 0, -x * 0.045); g.add(b); }
  const flashes = Array.from({ length: 10 }, () => { const s = flare('#ffffff', 1.5, 0, 0, 0, 0); g.add(s); return s; });
  const cheer = (power, t) => { // the crowd bounces a little and cameras flash
    stands.forEach((p, i) => { p.position.y = 6.3 + Math.sin(t * 13 + i) * 0.05 * power; });
    flashes.forEach(s => { if (s.material.opacity > 0.02) s.material.opacity *= 0.8; else { s.material.opacity = 0; if (Math.random() < power * 0.12) { const u = Math.random(); s.position.set((Math.random() - 0.5) * 24, 2.8 + u * 7, -11.6 - u * 5); s.material.opacity = 1; } } });
  };
  return { group: g, name: 'The arena', table: '#1440b8', spot: '#ff2f45', fog: ['#07070f', 16, 60], sky: '#05050b', exposure: 1.02, cheer,
    sun: ['#fff8f0', 3.6, 2.5, 11, 6], rim: ['#7f9bff', 0.7, -3, 6, -9], hemi: ['#5a6390', '#3a0d16', 0.5], envPower: 0.5, front: 1.5,
    env: room(['#04040a', '#0a0c1c'], '#1a060b', [['#e8eeff', 12, 7, 1.2, -4, 10, -6], ['#e8eeff', 12, 7, 1.2, 4, 10, -6], ['#e8eeff', 9, 6, 2, 0, 11, 3], ['#ff3a50', 2, 18, 1.2, 0, 1, -10]]) };
}

export const PLACES = { easy: club(), medium: rooftop(), hard: arena() };
for (const p of Object.values(PLACES)) { p.group.add(makeTable(p.table)); p.group.visible = false; }
