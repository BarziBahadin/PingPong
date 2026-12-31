// PingPong: three real places to play. Win, and the match you just played becomes a print.
import * as T from '../vendor/three.js';
import { Game, TABLE, BAT_Z, BALL_R, because } from './game.js';
import { sound, knock } from './sound.js';
import { store } from './store.js';
import { PLACES } from './places.js';
import { H, glow, makeBat, std } from './looks.js';
import { PEOPLE, WHO, pose } from './people.js';
import { Recorder, paint, prints, save, nameOf, dateOf } from './print.js';
import { $, run, say, calm } from './app.js';

const ORDER = ['easy', 'medium', 'hard'];

// ── Scene ────────────────────────────────────────────────────────
const renderer = new T.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, 0.1, 130), mirror = new T.PMREMGenerator(renderer);
const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight(), rim = new T.DirectionalLight(), front = new T.DirectionalLight('#fff1e4'); front.position.set(-1.5, 2.6, 9); // so faces are never in the dark
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 34 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.07;
scene.add(hemi, sun, rim, front, ...Object.values(PLACES).map(p => p.group), ...Object.values(PEOPLE).map(p => p.group));

const bats = { you: makeBat(), cpu: makeBat() }, swing = { you: 0, cpu: 0 }, clear = [];
// Your bat turns see-through when the ball is behind it. Nearest layer first, so the inside never shows.
bats.you.children.slice().sort((a, b) => depth(b) - depth(a)).forEach((o, i) => { o.material = o.material.clone(); o.material.transparent = true; o.renderOrder = i + 1; clear.push(o.material); });
function depth(o) { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.max.z; }
const ball = new T.Mesh(new T.SphereGeometry(BALL_R * 1.1, 32, 24), std({ color: '#ffffff', roughness: 0.45, emissive: '#ffffff', emissiveIntensity: 0.28 })); ball.castShadow = true;
const spot = new T.Mesh(new T.PlaneGeometry(0.34, 0.34), new T.MeshBasicMaterial({ map: glow, color: '#000', transparent: true, opacity: 0.6, depthWrite: false })); spot.rotation.x = -Math.PI / 2;
// a soft streak behind the ball
const N = 16, streak = new T.BufferGeometry(), sp = new T.BufferAttribute(new Float32Array(N * 6), 3), sc = new T.BufferAttribute(new Float32Array(N * 8), 4);
sp.usage = sc.usage = T.DynamicDrawUsage; streak.setAttribute('position', sp); streak.setAttribute('color', sc);
streak.setIndex(Array.from({ length: N - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
const trail = new T.Mesh(streak, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false })); trail.frustumCulled = false;
scene.add(bats.you, bats.cpu, ball, spot, trail);

// the print, as a sheet of paper that lands on the table
const sheet = document.createElement('canvas'); sheet.width = 1200; sheet.height = 1680;
const ink = new T.CanvasTexture(sheet); ink.colorSpace = T.SRGBColorSpace; ink.anisotropy = 8;
const paper = new T.Mesh(new T.PlaneGeometry(2.6, 3.64), new T.MeshBasicMaterial({ map: ink, side: T.DoubleSide, toneMapped: false, fog: false })); paper.castShadow = true; paper.visible = false; scene.add(paper);
let prize = null, prizeAge = 0, drawn = 0;

// ── Match ────────────────────────────────────────────────────────
const tape = new Recorder(), touch = matchMedia('(hover:none)');
let place = null, past = [], cheer = 0, clock = 0;
const playing = () => !game.auto && document.body.dataset.screen === 'play';
const hint = t => { $('#hint').textContent = t || (game.phase === 'serve' && game.server === 'you' ? (touch.matches ? 'Tap to serve, slide to move' : 'Click or press Space to serve') : ''); };
const flip = (el, n) => { if (el.textContent === String(n)) return; el.textContent = n; el.classList.remove('turn'); void el.offsetWidth; el.classList.add('turn'); };
const scores = () => { flip($('#you'), game.score.you); flip($('#cpu'), game.score.cpu); };
// each table sounds like what it is made of
const buzz = ms => { if (touch.matches) navigator.vibrate?.(ms); }; // Android only; iPhones do not allow it
const WARM = new T.Color('#ff9a3d'), COOL = new T.Color('#4fb3ff'), WHITE = new T.Color('#fff');
const surface = {
  easy() { knock.table(); sound.tone(180, { type: 'triangle', dur: 0.07, vol: 0.12 }); },
  medium() { sound.tone(780, { type: 'triangle', dur: 0.05, vol: 0.3, to: 610 }); },
  hard() { knock.table(); },
};

const game = new Game({ batR: 0.2, on: {
  ready(server) { past = []; $('.score').dataset.serve = server; if (game.auto) return; if (!game.score.you && !game.score.cpu) tape.clear(); scores(); hint(); if (!game.score.you && !game.score.cpu) talk(WHO[place].hello, 2.2); },
  hit({ side }) { swing[side] = 1; if (game.auto) return; tape.hit(side, game.ball); if (playing()) { knock.bat(); hint(); if (side === 'you') buzz(12); } },
  bounce(b) { if (game.auto) return; if (!b.dead && tape.now) tape.add({ ...game.ball, y: 0 }); surface[place](); },
  net() { if (playing()) knock.net(); },
  point(p) {
    cheer = 1; PEOPLE[place][p.winner === 'you' ? 'sad' : 'joy'] = 1; if (game.auto) return;
    const lines = WHO[place][p.winner === 'you' ? 'loses' : 'wins']; talk(lines[(game.score.you + game.score.cpu) % lines.length], 1.3);
    scores(); knock.point(p.winner); buzz(p.winner === 'you' ? [20, 50, 20] : 40); hint(because(p));
    say(`${because(p)}. You ${game.score.you}, ${WHO[place].name} ${game.score.cpu}`);
  },
  over(w) {
    tape.stop();
    const { you, cpu } = game.score, win = w === 'you', next = win && ORDER[ORDER.indexOf(place) + 1];
    let kept = true;
    if (win) {
      const wins = store.get('wins', {}); wins[place] = (wins[place] || 0) + 1; store.set('wins', wins);
      prize = { place, you, cpu, best: game.best, date: Date.now(), shots: tape.shots };
      navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear the wall
      kept = prints.add(prize); prizeAge = drawn = 0; paint(sheet, prize, 0); ink.needsUpdate = true;
    }
    $('#result').textContent = win ? `You beat ${WHO[place].name}` : `${WHO[place].name} wins`;
    $('#stats').textContent = `${you} to ${cpu}. ` + (!win ? `“${WHO[place].won}”` : kept ? 'This print of your match is yours to keep.' : 'Save this print now. Your browser is not letting me keep it.');
    $('#next').textContent = next ? `Go to the ${nameOf(next).toLowerCase()}` : 'Play again';
    $('#next').dataset.to = next || place;
    $('#again').hidden = !next; $('#save').hidden = !win;
    say(`${$('#result').textContent}, ${you} to ${cpu}`);
  },
} });

$('#next').addEventListener('click', e => { if (performance.now() - overAt < 450) return; app.pick(e.currentTarget.dataset.to); app.start(); });
$('#save').addEventListener('click', () => prize && save(prize));

// ── Prints ───────────────────────────────────────────────────────
function hang() {
  const list = prints.all(), wall = $('#wall');
  $('#empty').hidden = list.length > 0; $('#limit').hidden = !list.length;
  wall.replaceChildren(...list.map(p => {
    const li = document.createElement('li'), c = document.createElement('canvas'), b = document.createElement('button'), name = `${nameOf(p.place)}, ${p.you} to ${p.cpu}`;
    c.width = 600; c.height = 840; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Print: ${name}, ${dateOf(p)}`); paint(c, p);
    b.textContent = 'Save'; b.setAttribute('aria-label', `Save print: ${name}`); b.addEventListener('click', () => save(p));
    li.append(c, b); return li;
  }));
}
function menuNotes() {
  const n = prints.all().length, wins = store.get('wins', {});
  $('#count').textContent = n ? `Your prints (${n})` : 'Your prints';
  for (const l of ORDER) $(`#won-${l}`).hidden = !wins[l];
}

let fade = 0;
function go(name) {
  const first = !place; place = name;
  document.documentElement.style.setProperty('--spot', PLACES[name].spot); $('meta[name=theme-color]').content = PLACES[name].sky;
  clearTimeout(fade);
  if (first) return enter();
  $('#c').style.opacity = 0; fade = setTimeout(() => { enter(); $('#c').style.opacity = 1; }, 220); // cut between places in the dark
}
function enter() {
  const p = PLACES[place];
  for (const q of Object.values(PLACES)) q.group.visible = q === p;
  $('#rival').textContent = WHO[place].name;
  scene.background = new T.Color(p.sky); scene.fog = new T.Fog(...p.fog);
  scene.environment = (p.mirror ??= mirror.fromScene(p.env, 0.02).texture); scene.environmentIntensity = p.envPower;
  renderer.toneMappingExposure = p.exposure;
  for (const [l, [c, power, ...at]] of [[sun, p.sun], [rim, p.rim]]) { l.color.set(c); l.intensity = power; l.position.set(...at); }
  front.intensity = p.front; hemi.color.set(p.hemi[0]); hemi.groundColor.set(p.hemi[1]); hemi.intensity = p.hemi[2];
}

// ── Camera ───────────────────────────────────────────────────────
const pos = new T.Vector3(), look = new T.Vector3(), eye = new T.Vector3(), at = new T.Vector3();
const push = { x: 0, y: 0 }, free = { x: 0, y: 0 }; // room taken by the panel, now and wanted
let W, HH, overAt = 0;
const tan = Math.tan(camera.fov * Math.PI / 360);
function aim(screen) {
  const a = W / HH, tall = a < 1;
  if (screen === 'over' && prize) { // straight above the print
    const d = Math.max(4.1 / (2 * tan * (1 - free.y / HH)), 3 / (2 * tan * a * (1 - free.x / W)));
    eye.set(0, H + 0.2 + d, 0.02); at.set(0, H, 0);
  } else if (screen === 'menu' || screen === 'over' || screen === 'prints') {
    const s = calm.matches ? 0 : Math.sin(clock * 0.16) * 0.5;
    if (tall) { eye.set(3.4 + s, 4.3, 11.2); at.set(0.1, 1.75, -0.8); } else { eye.set(4.1 + s, 2.9, 5.9); at.set(-0.1, 1.35, -1.1); }
  } else {
    const d = Math.max(HH < 480 ? 4.8 : 4.1, (TABLE.w / 2 + 0.28) / (tan * a));
    eye.set(0, H + d * 0.52, 2.4 + d * 0.8); at.set(0, H, tall ? 0.2 : -0.9);
  }
}
function measure() {
  const el = document.querySelector('.panel:not([hidden])'); free.x = free.y = 0;
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.width > W * 0.9) free.y = r.height; else free.x = r.width;
}
let sharp = Math.min(devicePixelRatio || 1, 2), slow = 0;
function size() {
  W = innerWidth; HH = innerHeight; camera.aspect = W / HH;
  renderer.setPixelRatio(sharp); renderer.setSize(W, HH, false); camera.updateProjectionMatrix(); measure();
}
// If a phone cannot keep up, draw fewer pixels.
function pace(dt) {
  slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 2);
  if (slow > 90 && sharp > 1) { sharp = Math.max(1, sharp - 0.5); slow = 0; size(); }
}

// ── Frame ────────────────────────────────────────────────────────
const side = new T.Vector3(), along = new T.Vector3(), tint = new T.Color();
function drawTrail(b, on) {
  trail.visible = on && past.length > 2; if (!trail.visible) return;
  tint.lerpColors(WHITE, b.top > 0 ? WARM : COOL, Math.min(1, Math.abs(b.top) * 1.6)); // warm for topspin, cool for backspin
  for (let i = 0; i < N; i++) {
    const p = past[Math.min(i, past.length - 1)], q = past[Math.min(i + 1, past.length - 1)], o = past[Math.max(0, Math.min(i, past.length - 1) - 1)], k = 1 - i / (N - 1);
    side.copy(camera.position).sub(p).cross(along.copy(o).sub(q)).normalize().multiplyScalar(BALL_R * 0.95 * k);
    sp.setXYZ(i * 2, p.x + side.x, p.y + side.y, p.z + side.z); sp.setXYZ(i * 2 + 1, p.x - side.x, p.y - side.y, p.z - side.z);
    for (const n of [0, 1]) sc.setXYZW(i * 2 + n, tint.r, tint.g, tint.b, 0.5 * k * k);
  }
  sp.needsUpdate = sc.needsUpdate = true;
}

function layPrint(dt, screen) {
  paper.visible = screen === 'over' && !!prize;
  if (!paper.visible) return;
  prizeAge += dt;
  const u = calm.matches ? 1 : Math.min(1, prizeAge / 0.9), e = 1 - (1 - u) ** 3;
  paper.position.set((1 - e) * 1.2, H + 0.21 + (1 - e) * 2.4, (1 - e) * 1.5);
  paper.rotation.set(-Math.PI / 2 + (1 - e) * 0.7, (1 - e) * 0.5, (1 - e) * 0.6);
  // then the shots draw themselves, in the order you played them
  const part = calm.matches ? 1 : Math.max(0, Math.min(1, (prizeAge - 0.7) / 1.8)), n = Math.ceil(prize.shots.length * part);
  if (n !== drawn) { drawn = n; paint(sheet, prize, part); ink.needsUpdate = true; }
}

// ── The opponent ─────────────────────────────────────────────────
const hand = { you: -1, cpu: 1 }, grip = { you: -1, cpu: 1 }, face = new T.Vector3(), bubble = $('#bubble');
let talking = 0;
function talk(line, seconds) { bubble.textContent = line; talking = seconds; }
function person(dt, screen, match) {
  const p = PEOPLE[place], there = match && PLACES[place].group.visible;
  for (const q of Object.values(PEOPLE)) q.group.visible = q === p && there;
  if (!there) { bubble.hidden = true; return; }
  if (screen !== 'pause') pose(p, dt, { bat: bats.cpu, eyeOn: ball.visible ? ball.position : camera.position, holding: ball.visible && game.phase === 'serve' && game.server === 'cpu' ? ball.position : null, still: calm.matches });
  if (screen === 'play') talking -= dt;
  bubble.hidden = screen !== 'play' || talking <= 0; if (bubble.hidden) return;
  face.copy(p.head.g.position).project(camera); // the words sit beside the head
  const x = (face.x + 1) / 2 * W, y = (1 - face.y) / 2 * HH, w = bubble.offsetWidth, h = bubble.offsetHeight, head = 0.46 / camera.position.distanceTo(p.head.g.position) * HH;
  const beside = x + head + w < W - 10; // no room beside the head on a phone, so go above it
  bubble.style.translate = beside ? `${x + head}px ${Math.max(y - h * 0.7, 84)}px` : `${Math.min(x, W - w - 10)}px ${Math.max(y - head * 1.3 - h, 74)}px`;
}

function draw(dt, screen) {
  clock += dt;
  if (screen === 'prints') return; // the wall covers the room
  if (screen === 'play') { pace(dt); if (game.phase === 'rally' || game.phase === 'point') tape.track(game.ball); }
  const f = calm.matches ? 1 : 1 - Math.exp(-4.2 * dt);
  aim(screen); pos.lerp(eye, f); look.lerp(at, f); camera.position.copy(pos); camera.lookAt(look);
  push.x += (free.x - push.x) * f; push.y += (free.y - push.y) * f;
  if (push.x + push.y > 0.5) camera.setViewOffset(W, HH, -push.x / 2, push.y / 2, W, HH); else if (camera.view?.enabled) camera.clearViewOffset();

  camera.near = prize && screen === 'over' && Math.hypot(pos.x, pos.z) < 1.5 ? Math.max(0.1, pos.y - H - 3.4) : 0.1; camera.updateProjectionMatrix(); // looks past the lamps
  if (cheer > 0) { cheer = Math.max(0, cheer - dt / 1.4); if (!calm.matches) PLACES[place].cheer?.(Math.min(1, cheer * 2), clock); }

  const match = !(screen === 'over' && prize);
  for (const s of ['you', 'cpu']) {
    const b = game.bats[s], d = s === 'you' ? 1 : -1, m = bats[s]; m.visible = match;
    swing[s] = Math.max(0, swing[s] - dt * 5); const k = Math.sin(swing[s] * Math.PI) * 0.5;
    // The handle points at the player's hand. The lower the bat, the flatter it lies, so it always clears the table.
    const lift = s === 'cpu' ? Math.sin(Math.min(1, PEOPLE[place].joy * 1.6) * Math.PI / 2) * 0.75 : 0, y = b.y + lift;
    if (s === 'cpu') hand.cpu = PEOPLE[place].x - 0.36 > b.x ? 1 : -1; else if (Math.abs(b.x - 0.1) > 0.18) hand.you = b.x > 0.1 ? -1 : 1;
    const flat = Math.acos(Math.max(0.2, Math.min(0.9, (y - 0.09) / 0.47))) * hand[s];
    grip[s] += (flat - grip[s]) * Math.min(1, dt * 16);
    // while the handle swings from one side to the other, the bat rises over the table
    m.position.set(b.x, Math.max(y, 0.09 + 0.47 * Math.cos(grip[s])) + H, d * (BAT_Z + 0.05 - k * 0.3)); m.rotation.set(-0.16 * d - k * d, 0, grip[s]);
  }
  const b = game.ball, above = Math.abs(b.x) < TABLE.w / 2 && Math.abs(b.z) < TABLE.l / 2 && b.y > 0;
  ball.visible = spot.visible = match && screen !== 'over';
  ball.position.set(b.x, b.y + H, b.z);
  spot.position.set(b.x, above ? H + 0.006 : 0.01, b.z); spot.scale.setScalar(1 + Math.max(0, b.y) * 0.8); spot.material.opacity = 0.65 / (1 + Math.max(0, b.y));
  person(dt, screen, match);
  const you = game.bats.you, hides = b.z < BAT_Z && Math.hypot(b.x - you.x, b.y - you.y) < 0.75; for (const m of clear) m.opacity += ((hides || screen === 'play' ? (hides ? 0.45 : 0.85) : 1) - m.opacity) * Math.min(1, dt * 14);
  if (screen === 'play' || screen === 'menu') { past.unshift(ball.position.clone()); if (past.length > 20) past.pop(); }
  drawTrail(b, game.phase === 'rally' && ball.visible);
  layPrint(dt, screen);
  renderer.render(scene, camera);
}

const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), -BAT_Z), hit = new T.Vector3(), ndc = new T.Vector2();
const app = run(game, {
  draw, onLevel: go,
  toBat(x, y) { ray.setFromCamera(ndc.set(x / W * 2 - 1, 1 - y / HH * 2), camera); return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, y: hit.y - H } : game.target; },
  dragToBat(dx, dy) { const k = 4.4 / Math.min(W, 620); return { x: dx * k, y: -dy * k }; },
  onScreen(next, from) {
    if (next === 'over') overAt = performance.now();
    if (next === 'menu') menuNotes();
    if (next === 'prints') { hang(); $('.prints').scrollTop = 0; }
    if (from === 'over') prize = null;
    size();
    if (!from) { aim('menu'); pos.copy(eye); look.copy(at); push.x = free.x; push.y = free.y; }
  },
});
addEventListener('resize', size);
document.querySelectorAll('[disabled]').forEach(b => { b.disabled = false; });
document.fonts?.ready.then(measure);
// warm up the other rooms, so switching to them does not stutter
ORDER.forEach((n, i) => setTimeout(() => {
  const p = PLACES[n], v = p.group.visible; p.mirror ??= mirror.fromScene(p.env, 0.02).texture;
  p.group.visible = true; renderer.compile(p.group, camera, scene); p.group.visible = v;
  p.group.traverse(o => [o.material].flat().forEach(m => m?.map && renderer.initTexture(m.map)));
}, 500 + i * 350));
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.pingpong = { bats, people: PEOPLE, game, app, renderer, camera, places: PLACES }; // for testing only
