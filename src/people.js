// The three opponents. Each is built from simple shapes, then posed every frame: feet step, the arm reaches for the bat, the head follows the ball.
import * as T from '../vendor/three.js';
import { H, canvas, tex, std, mesh } from './looks.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
const THIGH = 0.8, SHIN = 0.8, ARM = 0.56, FORE = 0.56;
const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new T.SphereGeometry(r, 28, 20), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
const pill = (r, l, m, x = 0, y = 0, z = 0, rz = 0) => { const o = mesh(new T.CapsuleGeometry(r, l, 6, 16), m, x, y, z); o.rotation.z = rz; return o; };

export const WHO = {
  easy: { name: 'Otto', skin: '#e3a985', hair: '#d9d9d6', top: '#2f6b4f', trim: '#f1e6cf', legs: '#4a4f5a', shoes: '#f1ece2', wide: 1.2, sway: 1.3,
    hello: 'Mind my knees!', wins: ['Old tricks!', 'Forty years of that.', 'Too slow!'], loses: ['Ha! Good one.', 'My knees!', 'You practised!'], won: 'Tea, then a rematch?' },
  medium: { name: 'Mira', skin: '#a66a45', hair: '#1d1420', top: '#f0a63c', trim: '#2b2140', legs: '#23263a', shoes: '#ffffff', wide: 0.95, sway: 4.2,
    hello: 'Best view in town.', wins: ['On the beat!', 'Catch that?', 'Smooth.'], loses: ['Okay, nice.', 'Lucky!', 'Run it back.'], won: 'Same time tomorrow?' },
  hard: { name: 'Vega', skin: '#d79a72', hair: '#15151a', top: '#e8eaf0', trim: '#d3192c', legs: '#15171f', shoes: '#d3192c', wide: 1.05, sway: 2.2,
    hello: 'Try to keep up.', wins: ['Next.', 'Too easy.', 'Predictable.'], loses: ['Hm.', 'Not bad.', 'Do that again.'], won: 'Come back stronger.' },
};

function makeHead(key, w) {
  const g = new T.Group(), skin = std({ color: w.skin, roughness: 0.6 }), hair = std({ color: w.hair, roughness: 0.75 }), dark = std({ color: '#17120f', roughness: 0.3 }), white = std({ color: '#ffffff', roughness: 0.35 });
  g.add(ball(0.25, skin, 0, 0, 0, 0.93, 1.06, 0.98), ball(0.19, skin, 0, -0.13, 0.03, 0.95, 0.9, 0.95), ball(0.04, skin, 0, -0.03, 0.255, 0.9, 1.1, 1));
  for (const s of [-1, 1]) g.add(ball(0.06, skin, s * 0.235, -0.02, 0, 0.5, 1, 0.8), ball(0.05, white, s * 0.088, 0.035, 0.205, 1, 1.1, 0.6), ball(0.028, dark, s * 0.086, 0.032, 0.233, 1, 1.15, 0.6));
  const brow = [-1, 1].map(s => { const b = pill(0.014, 0.075, key === 'easy' ? hair : dark, s * 0.09, 0.115, 0.222, Math.PI / 2); g.add(b); return b; });
  const mouth = mesh(new T.TorusGeometry(0.06, 0.012, 8, 20, Math.PI), std({ color: '#7a2e28', roughness: 0.6 }), 0, -0.125, 0.212); mouth.rotation.z = Math.PI; g.add(mouth);
  const dome = (r, m, cut, y = 0.02, z = -0.02) => { const o = mesh(new T.SphereGeometry(r, 32, 20, 0, Math.PI * 2, 0, cut), m, 0, y, z); g.add(o); return o; };
  if (key === 'easy') { // flat cap, round glasses, a proper moustache
    const cap = std({ color: '#7b5a3c', roughness: 0.95 }), wire = std({ color: '#c9a24a', metalness: 0.9, roughness: 0.3 });
    dome(0.262, hair, Math.PI * 0.56, 0, -0.045); const c = dome(0.285, cap, Math.PI * 0.42, 0.055, 0); c.scale.set(1, 0.85, 1.1); g.add(ball(0.2, cap, 0, 0.14, 0.2, 1, 0.13, 0.75));
    for (const s of [-1, 1]) { g.add(mesh(new T.TorusGeometry(0.065, 0.008, 8, 28), wire, s * 0.09, 0.03, 0.25)); const m = pill(0.03, 0.08, hair, s * 0.055, -0.085, 0.245, Math.PI / 2 + s * 0.35); g.add(m); }
  } else if (key === 'medium') { // hair up in a bun, big headphones
    const h = dome(0.275, hair, Math.PI * 0.52, 0.025, -0.03); h.rotation.x = -0.35; g.add(ball(0.13, hair, 0, 0.33, -0.07), ball(0.2, hair, 0, -0.04, -0.12));
    const shell = std({ color: '#f4f1ea', roughness: 0.35 }), band = mesh(new T.TorusGeometry(0.285, 0.022, 10, 36, Math.PI), shell, 0, 0.01, 0); g.add(band);
    for (const s of [-1, 1]) { const cup = mesh(new T.CylinderGeometry(0.095, 0.095, 0.07, 28).rotateZ(Math.PI / 2), shell, s * 0.265, -0.01, 0), dot = mesh(new T.CylinderGeometry(0.055, 0.055, 0.075, 24).rotateZ(Math.PI / 2), std({ color: '#ff6b4a', roughness: 0.4 }), s * 0.268, -0.01, 0); g.add(cup, dot); }
  } else { // swept hair and a red headband
    const h = dome(0.268, hair, Math.PI * 0.46, 0.035, -0.025); h.rotation.x = -0.25;
    for (let i = 0; i < 5; i++) { const t = pill(0.055, 0.14, hair, -0.13 + i * 0.065, 0.255 - Math.abs(i - 2) * 0.014, 0.05, 0.75); t.rotation.x = -0.7; g.add(t); }
    g.add(ball(0.19, hair, 0, -0.03, -0.1)); const band = mesh(new T.CylinderGeometry(0.262, 0.262, 0.06, 40, 1, true), std({ color: w.trim, roughness: 0.8, side: T.DoubleSide }), 0, 0.125, -0.005); band.scale.set(0.95, 1, 1); band.rotation.x = -0.12; g.add(band);
  }
  return { g, brow, mouth };
}

function makeTorso(key, w) {
  const shirt = canvas(512, 256, (c, W, HH) => { // the middle of the picture is the chest
    c.fillStyle = w.top; c.fillRect(0, 0, W, HH); c.fillStyle = w.trim;
    if (key === 'easy') { c.fillRect(0, 96, W, 16); c.fillRect(0, 122, W, 6); c.fillRect(W / 2 - 3, 0, 6, 70); }
    if (key === 'medium') { c.fillStyle = '#d98a2b'; c.fillRect(0, 200, W, 56); c.fillStyle = w.trim; c.fillRect(W / 2 - 46, 150, 92, 6); c.fillRect(W / 2 - 14, 20, 4, 60); c.fillRect(W / 2 + 10, 20, 4, 60); }
    if (key === 'hard') { for (const x of [0, W / 2]) { c.beginPath(); c.moveTo(x + 60, 0); c.lineTo(x + 104, 0); c.lineTo(x + 24, HH); c.lineTo(x - 20, HH); c.fill(); } }
  });
  const t = tex(shirt); t.offset.x = 0.5;
  const belly = key === 'easy' ? 0.08 : 0, P = [[0.02, -0.12], [0.25, -0.1], [0.27 + belly, 0.08], [0.26 + belly, 0.3], [0.29 + belly / 3, 0.55], [0.33, 0.76], [0.3, 0.9], [0.17, 0.98], [0.1, 1.02]].map(([x, y]) => new T.Vector2(x, y));
  const g = new T.Group(), body = mesh(new T.LatheGeometry(P, 40), std({ map: t, roughness: 0.85 })); body.scale.set(w.wide, 1, 0.74 * (key === 'easy' ? 1.2 : 1)); g.add(body);
  g.add(mesh(new T.CylinderGeometry(0.085, 0.1, 0.2, 20), std({ color: w.skin, roughness: 0.6 }), 0, 1.05, 0.01));
  if (key === 'medium') { const hood = mesh(new T.TorusGeometry(0.17, 0.065, 12, 28), std({ color: w.top, roughness: 0.9 }), 0, 0.98, -0.03); hood.rotation.x = Math.PI / 2 + 0.25; g.add(hood); }
  else { const collar = mesh(new T.TorusGeometry(0.115, 0.022, 10, 28), std({ color: w.trim, roughness: 0.8 }), 0, 1, 0); collar.rotation.x = Math.PI / 2; g.add(collar); }
  return g;
}

function makePerson(key) {
  const w = WHO[key], g = new T.Group(), skin = std({ color: w.skin, roughness: 0.6 }), top = std({ color: w.top, roughness: 0.85 }), legs = std({ color: w.legs, roughness: 0.8 }), shoe = std({ color: w.shoes, roughness: 0.55 }), sole = std({ color: '#f5f5f5', roughness: 0.7 });
  const head = makeHead(key, w), torso = makeTorso(key, w); g.add(torso, head.g);
  const bone = (r1, r2, l, m) => { const o = new T.Group(); o.add(mesh(new T.CylinderGeometry(r2, r1, l, 20), m), ball(r1, m, 0, -l / 2, 0), ball(r2, m, 0, l / 2, 0)); g.add(o); return o; };
  const arm = () => { // long sleeves for the hoodie, short for the others
    const a = bone(0.105, 0.085, ARM, key === 'medium' ? top : skin), f = bone(0.08, 0.055, FORE, key === 'medium' ? top : skin), hand = ball(0.085, skin, 0, 0, 0, 1, 1.1, 0.85); g.add(hand);
    if (key !== 'medium') { const s = mesh(new T.CylinderGeometry(0.128, 0.118, ARM * 0.6, 22), top, 0, -ARM * 0.2, 0); a.add(s, ball(0.12, top, 0, -ARM / 2, 0)); }
    return { a, f, hand };
  };
  const leg = () => { const t = bone(0.15, 0.115, THIGH, legs), s = bone(0.11, 0.075, SHIN, key === 'medium' ? legs : skin), foot = new T.Group();
    if (key !== 'medium') t.add(mesh(new T.CylinderGeometry(0.15, 0.178, THIGH * 0.72, 22), legs, 0, -THIGH * 0.12, 0)); // shorts
    else s.add(mesh(new T.CylinderGeometry(0.1, 0.13, SHIN * 0.9, 20), legs, 0, 0, 0));
    foot.add(ball(0.12, shoe, 0, 0.02, 0.07, 0.85, 0.72, 1.7), ball(0.125, sole, 0, -0.055, 0.07, 0.88, 0.32, 1.72)); g.add(foot); return { t, s, foot }; };
  const p = { key, w, group: g, head, torso, right: arm(), left: arm(), legs: [leg(), leg()], x: 0.3, feet: [{ x: -0.1, t: 1 }, { x: 0.7, t: 1 }], joy: 0, sad: 0, turn: 0, nod: 0, clock: 0 };
  g.visible = false; return p;
}

// ── Posing ───────────────────────────────────────────────────────
const d = V(), mid = V(), pole = V(), a1 = V(), a2 = V(), t1 = V(), t2 = V();
const stretch = (o, a, b) => { o.position.copy(a).lerp(b, 0.5); o.quaternion.setFromUnitVectors(UP, d.copy(b).sub(a).normalize()); };
// Two bones from a to b with the joint bending toward `bend`. b is pulled in if it is out of reach.
function reach(upper, lower, a, b, l1, l2, bend) {
  d.copy(b).sub(a); const n = Math.min(d.length(), (l1 + l2) * 0.998); d.normalize(); b.copy(a).addScaledVector(d, n);
  const along = (l1 * l1 - l2 * l2 + n * n) / (2 * n), off = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  pole.copy(bend).addScaledVector(d, -bend.dot(d)).normalize(); mid.copy(a).addScaledVector(d, along).addScaledVector(pole, off);
  stretch(upper, a, mid); stretch(lower, mid, b);
}
const KNEE = V(0, 0.1, 1), ELBOW = V(-0.7, -1, -0.5), ELBOW2 = V(0.8, -1, -0.3), Z = -3.2;

/* Pose one opponent. bat: the mesh in their hand. eyeOn: what they look at. holding: the ball, before they serve. */
export function pose(p, dt, { bat, eyeOn, holding, still }) {
  p.clock += still ? 0 : dt; p.joy = Math.max(0, p.joy - dt / 1.5); p.sad = Math.max(0, p.sad - dt / 1.5);
  const k = 1 - Math.exp(-7 * dt), up = Math.sin(Math.min(1, p.joy * 1.6) * Math.PI / 2), low = Math.sin(Math.min(1, p.sad * 1.6) * Math.PI / 2), beat = Math.sin(p.clock * p.w.sway);
  p.x += (bat.position.x * 0.78 + 0.34 - p.x) * k;
  const hip = 1.4 + up * 0.13 + beat * 0.018 + up * Math.abs(Math.sin(p.clock * 11)) * 0.05, lean = 0.3 - up * 0.32 + low * 0.18;
  p.torso.position.set(p.x + beat * 0.02, hip, Z); p.torso.rotation.set(lean, (bat.position.x - p.x) * 0.25, -beat * 0.02); p.torso.updateMatrix();
  // feet stay planted, and step when the body has moved away from them
  p.legs.forEach((l, i) => {
    const f = p.feet[i], s = i ? 1 : -1, want = p.x + s * 0.36;
    if (f.t >= 1 && Math.abs(want - f.x) > 0.2 && p.feet[1 - i].t >= 0.6) { f.from = f.x; f.t = 0; }
    if (f.t < 1) { f.t = Math.min(1, f.t + dt * 6); f.x = f.from + (want - f.from) * f.t; }
    const lift = f.t < 1 ? Math.sin(f.t * Math.PI) * 0.11 : 0;
    l.foot.position.set(f.x, 0.1 + lift, Z - 0.06); l.foot.rotation.y = s * 0.22;
    reach(l.t, l.s, a1.set(p.x + s * 0.17 * p.w.wide, hip, Z), t1.set(f.x, 0.17 + lift, Z - 0.06), THIGH, SHIN, KNEE);
  });
  const shoulder = (v, s) => v.set(s * 0.33 * p.w.wide, 0.85, 0).applyMatrix4(p.torso.matrix);
  bat.updateMatrixWorld(); reach(p.right.a, p.right.f, shoulder(a1, -1), bat.localToWorld(t1.set(0, -0.35, 0)), ARM, FORE, ELBOW); p.right.hand.position.copy(t1);
  // the free hand: balance, hold the ball for a serve, or punch the air
  if (holding) t2.copy(holding).setY(holding.y - 0.11); else t2.set(p.x + 0.62, hip + 0.42 + beat * 0.03 + up * 0.95 - low * 0.35, Z + 0.55 - up * 0.3 - low * 0.3);
  p.hand ??= t2.clone(); p.hand.lerp(t2, 1 - Math.exp(-12 * dt)); t2.copy(p.hand);
  reach(p.left.a, p.left.f, shoulder(a2, 1), t2, ARM, FORE, ELBOW2); p.left.hand.position.copy(t2);
  // head and face
  const h = p.head.g; h.position.set(0, 1.31, 0.03).applyMatrix4(p.torso.matrix);
  const yaw = Math.max(-0.7, Math.min(0.7, Math.atan2(eyeOn.x - h.position.x, eyeOn.z - h.position.z))), pitch = Math.max(-0.15, Math.min(0.45, Math.atan2(h.position.y - eyeOn.y, Math.hypot(eyeOn.x - h.position.x, eyeOn.z - h.position.z))));
  p.turn += (yaw - p.turn) * k; p.nod += (pitch * 0.6 + low * 0.45 - up * 0.2 - p.nod) * k;
  h.rotation.set(p.nod + (p.key === 'medium' ? Math.max(0, beat) * 0.07 : 0), p.turn, p.key === 'medium' ? beat * 0.04 : 0);
  const smile = p.key === 'hard' ? 0.25 + up * 0.8 - low * 0.9 : 0.75 + up * 0.7 - low * 1.5; p.head.mouth.scale.set(1, Math.abs(smile) < 0.12 ? 0.12 : smile, 1);
  p.head.brow.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = Math.PI / 2 + s * ((p.key === 'hard' ? 0.3 : -0.08) - low * 0.5 - up * 0.1); b.position.y = 0.115 + up * 0.03; });
}

export const PEOPLE = { easy: makePerson('easy'), medium: makePerson('medium'), hard: makePerson('hard') };
