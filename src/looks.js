// Materials and objects shared by every place: painted textures, the table, the net and the bats.
import * as T from '../vendor/three.js';
import { TABLE } from './game.js';

export const H = 1.38; // table height
const rand = (seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646)(11); // same "random" every time
export { rand };

export function canvas(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; }
export function tex(source, rx = 1, ry = 1, colour = true) {
  const t = new T.CanvasTexture(source); if (colour) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const speckle = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${rand() * a})` : `rgba(0,0,0,${rand() * a})`; g.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2); } };
export const grain = (base, n = 9000, a = 0.07, s = 512) => canvas(s, s, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, n, a); });
export const std = (o) => new T.MeshStandardMaterial({ roughness: 0.7, metalness: 0, ...o });
export const mesh = (geo, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = shadow; return o; };
export const box = (w, h, d, m, x, y, z, shadow) => mesh(new T.BoxGeometry(w, h, d), m, x, y + h / 2, z, shadow); // y is the underside
export const glow = new T.CanvasTexture(canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.55)'); r.addColorStop(0.5, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
export const flare = (colour, size, x, y, z, opacity = 1) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: colour, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); return s; };

const steel = std({ color: '#aeb4ba', metalness: 0.95, roughness: 0.32 }), black = std({ color: '#111418', roughness: 0.5, metalness: 0.4 }), rubber = std({ color: '#0b0c0e', roughness: 0.9 });

// A tournament table: painted top with real line widths, steel apron, folding legs on wheels.
export function makeTable(colour) {
  const g = new T.Group(), { w, l } = TABLE;
  const face = canvas(1024, 1828, (c, W, L) => {
    c.fillStyle = colour; c.fillRect(0, 0, W, L); speckle(c, W, L, 26000, 0.045);
    c.fillStyle = '#f4f6f7'; const e = 13; c.fillRect(0, 0, W, e); c.fillRect(0, L - e, W, e); c.fillRect(0, 0, e, L); c.fillRect(W - e, 0, e, L); c.fillRect(W / 2 - 2, 0, 4, L);
  });
  const top = new T.MeshPhysicalMaterial({ map: tex(face), roughness: 0.42, clearcoat: 0.22, clearcoatRoughness: 0.45 }), edge = std({ color: '#0c1420', roughness: 0.5 });
  for (const s of [-1, 1]) { // two halves with a hairline between, like a real folding table
    const half = mesh(new T.BoxGeometry(w, 0.05, l / 2 - 0.006), [edge, edge, top, edge, edge, edge], 0, H - 0.025, s * l / 4);
    const uv = half.geometry.attributes.uv; for (let i = 8; i < 12; i++) uv.setY(i, uv.getY(i) / 2 + (s < 0 ? 0.5 : 0)); // each half shows its half of the painting
    g.add(half);
    for (const k of [-1, 1]) g.add(box(0.05, 0.11, l / 2 - 0.12, black, k * (w / 2 - 0.05), H - 0.16, s * l / 4));
    g.add(box(w - 0.1, 0.11, 0.05, black, 0, H - 0.16, s * (l / 2 - 0.05)), box(w - 0.1, 0.11, 0.05, black, 0, H - 0.16, s * 0.09));
    for (const k of [-1, 1]) {
      const leg = (z, tilt) => { const o = mesh(new T.BoxGeometry(0.09, H - 0.12, 0.09), black, k * (w / 2 - 0.42), (H - 0.06) / 2, z); o.rotation.x = tilt; return o; };
      g.add(leg(s * (l / 2 - 0.5), s * -0.06), leg(s * 0.62, s * 0.05), mesh(new T.CylinderGeometry(0.1, 0.1, 0.06, 20).rotateZ(Math.PI / 2), rubber, k * (w / 2 - 0.42), 0.1, s * 0.58));
    }
    g.add(box(w - 0.84, 0.05, 0.05, steel, 0, 0.42, s * (l / 2 - 0.52)), box(w - 0.84, 0.05, 0.05, steel, 0, 0.3, s * 0.6));
  }
  // net: fine dark mesh, white tape, steel clamps
  const weave = canvas(64, 64, c => { c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(16,24,28,.95)'; c.lineWidth = 9; c.strokeRect(0, 0, 64, 64); });
  const net = mesh(new T.PlaneGeometry(w + 0.5, 0.17), std({ map: tex(weave, 84, 5), transparent: true, side: T.DoubleSide, roughness: 0.9, alphaTest: 0.05 }), 0, H + 0.085, 0, false);
  const tape = std({ color: '#f3f4f2', roughness: 0.85 });
  g.add(net, box(w + 0.5, 0.028, 0.022, tape, 0, H + 0.158, 0));
  for (const k of [-1, 1]) { const x = k * (w / 2 + 0.25); g.add(mesh(new T.CylinderGeometry(0.022, 0.022, 0.34, 16), steel, x, H + 0.03, 0), box(0.3, 0.05, 0.09, black, x - k * 0.13, H - 0.15, 0), mesh(new T.CylinderGeometry(0.035, 0.035, 0.05, 16), black, x, H - 0.2, 0)); }
  return g;
}

// A real bat: plywood blade, sponge and pimpled rubber on both sides, flared handle.
export function makeBat() {
  const g = new T.Group(), R = 0.2;
  const outline = r => { const s = new T.Shape(), a = 0.62; s.absarc(0, 0, r, -Math.PI / 2 + a, Math.PI * 1.5 - a, false); s.bezierCurveTo(-r * 0.42, -r * 0.98, -r * 0.2, -r * 1.02, -r * 0.17, -r * 1.22); s.lineTo(r * 0.17, -r * 1.22); s.bezierCurveTo(r * 0.2, -r * 1.02, r * 0.42, -r * 0.98, r * Math.sin(a), -r * Math.cos(a)); return s; };
  const ply = tex(canvas(256, 256, c => { c.fillStyle = '#d9ae78'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(120,72,30,${0.06 + rand() * 0.16})`; c.lineWidth = 1 + rand() * 2; const x = rand() * 256; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 8, 90, x - 8, 170, x + 3, 256); c.stroke(); } }), 2.5, 2.5);
  const wood = std({ map: ply, roughness: 0.55 });
  g.add(mesh(new T.ExtrudeGeometry(outline(R), { depth: 0.014, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, curveSegments: 40 }).translate(0, 0, -0.007), wood));
  const pimples = tex(canvas(64, 64, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, 64, 64); const r = c.createRadialGradient(32, 32, 4, 32, 32, 26); r.addColorStop(0, '#aaa'); r.addColorStop(1, '#808080'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }), 60, 60, false);
  const pad = r => { const s = new T.Shape(), a = 0.5; s.absarc(0, 0, r, -Math.PI / 2 + a, Math.PI * 1.5 - a, false); s.closePath(); return s; };
  for (const [side, colour] of [[1, '#b50d18'], [-1, '#0d0e10']]) {
    const sheet = d => new T.ExtrudeGeometry(pad(R * 0.985), { depth: d, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, curveSegments: 48 });
    g.add(mesh(sheet(0.007).translate(0, 0, side > 0 ? 0.01 : -0.017), std({ color: '#e8b04a', roughness: 0.95 })));
    g.add(mesh(sheet(0.005).translate(0, 0, side > 0 ? 0.019 : -0.024), new T.MeshPhysicalMaterial({ color: colour, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3, bumpMap: pimples, bumpScale: 0.25 })));
  }
  const grip = mesh(new T.CylinderGeometry(0.03, 0.042, 0.24, 24).scale(1, 1, 0.78), std({ map: tex(canvas(128, 64, c => { ['#6d3b1c', '#d8a565', '#16232f', '#d8a565', '#6d3b1c', '#d8a565', '#16232f', '#d8a565'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 16, 0, 16, 64); }); })), roughness: 0.45 }), 0, -0.345, 0);
  g.add(grip);
  return g;
}
