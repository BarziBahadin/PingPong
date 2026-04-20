import * as THREE from 'three';

// ── Sound (Web Audio API — no external assets) ───────────────────
let audioCtx = null;
function initAudio() {
  if (audioCtx) return;
  try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
}
function playTone(freq, type, dur, vol = 0.2) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.connect(g); g.connect(audioCtx.destination);
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
  o.start(); o.stop(audioCtx.currentTime + dur);
}
const SFX = {
  paddle: () => { playTone(820, 'square', 0.05, 0.18); playTone(640, 'sine', 0.07, 0.1); },
  bounce: () => playTone(260, 'sine', 0.09, 0.15),
  score:  () => { playTone(523, 'sine', 0.12, 0.26); setTimeout(() => playTone(659, 'sine', 0.16, 0.26), 80); },
  net:    () => playTone(155, 'sawtooth', 0.1, 0.14),
};

// ── Difficulty ───────────────────────────────────────────────────
const DIFF = {
  easy:   { lerpPlay: 4.5,  lerpIdle: 1.8, error: 0.22 },
  medium: { lerpPlay: 10.0, lerpIdle: 3.5, error: 0.06 },
  hard:   { lerpPlay: 19.0, lerpIdle: 5.5, error: 0.008 },
};
let diff = DIFF.medium;

// ── Physics helpers (ported) ─────────────────────────────────────
const Physics = {
  bWall(ux, uy, wallNo) {
    return wallNo % 2 === 1 ? { vx: ux, vy: -uy } : { vx: -ux, vy: uy };
  },
};

// ── Renderer ─────────────────────────────────────────────────────
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080c1a);
scene.fog = new THREE.Fog(0x080c1a, 16, 42);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3.6, 5.6);
camera.lookAt(0, 1.0, -1.0);

// ── Lights ───────────────────────────────────────────────────────
scene.add(new THREE.HemisphereLight(0x9fc3ff, 0x1a1428, 0.45));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
keyLight.position.set(4, 9, 3);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
Object.assign(keyLight.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 22 });
keyLight.shadow.bias = -0.0005;
keyLight.shadow.radius = 3;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x6aa9ff, 0.45);
fillLight.position.set(-5, 4, -2);
scene.add(fillLight);

const rimCpu = new THREE.PointLight(0xff6b9a, 0.7, 14);
rimCpu.position.set(0, 2.5, -4.5);
scene.add(rimCpu);

const rimPlayer = new THREE.PointLight(0x5ee1ff, 0.55, 12);
rimPlayer.position.set(0, 2.5, 4.5);
scene.add(rimPlayer);

// ── Floor & grid ─────────────────────────────────────────────────
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(26, 64),
  new THREE.MeshStandardMaterial({ color: 0x080e1e, roughness: 0.9, metalness: 0.05 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(38, 38, 0x1b2744, 0x101828);
grid.position.y = 0.001;
grid.material.transparent = true;
grid.material.opacity = 0.28;
scene.add(grid);

// Ambient floating particles
const pCount = 220;
const pPos = new Float32Array(pCount * 3);
for (let i = 0; i < pCount; i++) {
  pPos[i * 3]     = (Math.random() - 0.5) * 32;
  pPos[i * 3 + 1] = Math.random() * 9;
  pPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const particles = new THREE.Points(
  pGeo,
  new THREE.PointsMaterial({ color: 0x3a78ff, size: 0.045, transparent: true, opacity: 0.3 }),
);
scene.add(particles);

// ── Table ────────────────────────────────────────────────────────
const TABLE = { length: 5.0, width: 2.8, height: 0.9, thickness: 0.08 };
const tableGroup = new THREE.Group();
scene.add(tableGroup);

const tableTop = new THREE.Mesh(
  new THREE.BoxGeometry(TABLE.width, TABLE.thickness, TABLE.length),
  new THREE.MeshStandardMaterial({ color: 0x0b4a8a, roughness: 0.5, metalness: 0.15 }),
);
tableTop.position.y = TABLE.height - TABLE.thickness / 2;
tableTop.receiveShadow = true; tableTop.castShadow = true;
tableGroup.add(tableTop);

const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.12 });
const lineY = TABLE.height + 0.0005;
function addLine(w, d, x, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.01, d), lineMat);
  m.position.set(x, lineY, z);
  tableGroup.add(m);
}
const bw = 0.035;
addLine(TABLE.width, bw, 0,  TABLE.length / 2 - bw / 2);
addLine(TABLE.width, bw, 0, -TABLE.length / 2 + bw / 2);
addLine(bw, TABLE.length,  TABLE.width / 2 - bw / 2, 0);
addLine(bw, TABLE.length, -TABLE.width / 2 + bw / 2, 0);
addLine(0.018, TABLE.length, 0, 0);

const legMat = new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.5, metalness: 0.6 });
const legGeo = new THREE.BoxGeometry(0.08, TABLE.height - TABLE.thickness, 0.08);
[[ 1, 1], [-1, 1], [ 1, -1], [-1, -1]].forEach(([sx, sz]) => {
  const leg = new THREE.Mesh(legGeo, legMat);
  leg.position.set(sx * (TABLE.width / 2 - 0.15), (TABLE.height - TABLE.thickness) / 2, sz * (TABLE.length / 2 - 0.15));
  leg.castShadow = true; leg.receiveShadow = true;
  tableGroup.add(leg);
});
[1, -1].forEach(s => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, TABLE.length - 0.4), legMat);
  b.position.set(s * (TABLE.width / 2 - 0.15), TABLE.height - TABLE.thickness - 0.1, 0);
  tableGroup.add(b);
});

// ── Net ──────────────────────────────────────────────────────────
const NET_HEIGHT = 0.18;
const NET_WIDTH  = TABLE.width + 0.15;
const netGroup = new THREE.Group();
netGroup.position.y = TABLE.height;
tableGroup.add(netGroup);

const netMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(NET_WIDTH, NET_HEIGHT, 24, 6),
  new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.85, side: THREE.DoubleSide }),
);
netMesh.position.y = NET_HEIGHT / 2;
netGroup.add(netMesh);

const cord = new THREE.Mesh(
  new THREE.CylinderGeometry(0.009, 0.009, NET_WIDTH, 12),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
);
cord.rotation.z = Math.PI / 2; cord.position.y = NET_HEIGHT;
netGroup.add(cord);

const postMat = new THREE.MeshStandardMaterial({ color: 0xc8c8c8, roughness: 0.3, metalness: 0.8 });
[-1, 1].forEach(s => {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, NET_HEIGHT + 0.05, 14), postMat);
  p.position.set(s * (NET_WIDTH / 2), (NET_HEIGHT + 0.05) / 2, 0);
  netGroup.add(p);
});

// ── Paddles ──────────────────────────────────────────────────────
const PADDLE = { radius: 0.16, depth: 0.018, halfDepth: 0.009 };

function makePaddle({ faceColorFront = 0xd12a2a, faceColorBack = 0x0a0a0a, handleColor = 0x5a3418 } = {}) {
  const g = new THREE.Group();

  const rubber = new THREE.Mesh(
    new THREE.CylinderGeometry(PADDLE.radius, PADDLE.radius, PADDLE.depth, 48),
    [
      new THREE.MeshStandardMaterial({ color: 0xf2e9d8, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: faceColorFront, roughness: 0.45 }),
      new THREE.MeshStandardMaterial({ color: faceColorBack,  roughness: 0.45 }),
    ],
  );
  rubber.rotation.x = -Math.PI / 2;
  rubber.castShadow = true;
  g.add(rubber);

  g.add(new THREE.Mesh(
    new THREE.TorusGeometry(PADDLE.radius + 0.002, 0.012, 12, 56),
    new THREE.MeshStandardMaterial({ color: 0xf2e9d8, roughness: 0.7 }),
  ));

  const brand = new THREE.Mesh(
    new THREE.CircleGeometry(0.03, 24),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.08 }),
  );
  brand.position.z = PADDLE.halfDepth + 0.0006;
  g.add(brand);

  const hg = new THREE.Group();
  g.add(hg);
  hg.rotation.x = -THREE.MathUtils.degToRad(70);

  const HLEN = 0.18;
  const hCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.024, HLEN, 20),
    new THREE.MeshStandardMaterial({ color: handleColor, roughness: 0.7 }),
  );
  hCore.position.y = -(PADDLE.radius + HLEN / 2);
  hCore.castShadow = true;
  hg.add(hCore);

  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.033, 0.031, HLEN - 0.03, 20),
    new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.95 }),
  );
  grip.position.y = -(PADDLE.radius + HLEN / 2);
  hg.add(grip);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.02, 20),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.6 }),
  );
  cap.position.y = -(PADDLE.radius + HLEN - 0.01);
  hg.add(cap);

  const flare = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.03, 0.04, 20),
    new THREE.MeshStandardMaterial({ color: handleColor, roughness: 0.7 }),
  );
  flare.position.y = -(PADDLE.radius + 0.005);
  hg.add(flare);

  return g;
}

const playerPaddle = makePaddle({ faceColorFront: 0xd12a2a, faceColorBack: 0x0a0a0a });
const cpuPaddle    = makePaddle({ faceColorFront: 0x0a0a0a, faceColorBack: 0xd12a2a });
scene.add(playerPaddle, cpuPaddle);

const PLAYER_Z = TABLE.length / 2 - 0.15;
const CPU_Z    = -TABLE.length / 2 + 0.15;
const PADDLE_DEFAULT_Y = TABLE.height + PADDLE.radius + 0.15;

playerPaddle.position.set(0, PADDLE_DEFAULT_Y, PLAYER_Z);
cpuPaddle.position.set(0, PADDLE_DEFAULT_Y, CPU_Z);
playerPaddle.rotation.y = Math.PI;
playerPaddle.rotation.x = -0.18;
cpuPaddle.rotation.x    = -0.18;

// ── Ball & Trail ─────────────────────────────────────────────────
const BALL_R = 0.05;
const ball = new THREE.Mesh(
  new THREE.SphereGeometry(BALL_R, 32, 32),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0.22 }),
);
ball.castShadow = true;
ball.add(new THREE.PointLight(0xffffff, 0.4, 2.0));
scene.add(ball);

const TRAIL_COUNT = 7;
const trailMeshes = Array.from({ length: TRAIL_COUNT }, (_, i) => {
  const f = (TRAIL_COUNT - i) / TRAIL_COUNT;
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_R * f * 0.68, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: f * 0.22 }),
  );
  m.visible = false;
  scene.add(m);
  return m;
});
const ballHistory = [];

// ── Game State ───────────────────────────────────────────────────
let gameActive = false;
let paused = false;

const STATE = {
  phase: 'idle',
  server: 'player',
  ballVel: new THREE.Vector3(),
  lastHitter: null,
  bouncesSinceHit: 0,
  playerScore: 0,
  cpuScore: 0,
  cpuServeTimer: 0,
};

const playerScoreEl = document.querySelector('#playerScore .score-value');
const cpuScoreEl    = document.querySelector('#cpuScore .score-value');
const messageEl     = document.getElementById('message');
const hudEl         = document.getElementById('hud');
const scoreboardEl  = document.getElementById('scoreboard');

function triggerScorePop(el) {
  el.classList.remove('score-pop');
  void el.offsetWidth;
  el.classList.add('score-pop');
}

function showMessage(text, who = 'player', ms = 1100) {
  messageEl.textContent = text;
  messageEl.className = 'show ' + who;
  clearTimeout(showMessage._t);
  showMessage._t = setTimeout(() => messageEl.classList.remove('show'), ms);
}

function updateHUD() {
  if (!gameActive || paused) { hudEl.innerHTML = ''; return; }
  if (STATE.phase === 'idle') {
    if (STATE.server === 'player') {
      hudEl.innerHTML = '<b>Your serve</b> — Click or <b>Space</b>';
      hudEl.className = 'serve-pulse';
    } else {
      hudEl.innerHTML = 'CPU is serving...';
      hudEl.className = '';
    }
  } else {
    hudEl.innerHTML = 'Move <b>mouse</b> &nbsp;·&nbsp; <b>Esc</b> to pause';
    hudEl.className = '';
  }
}

function resetToServe(server) {
  STATE.phase = 'idle';
  STATE.server = server;
  STATE.ballVel.set(0, 0, 0);
  STATE.lastHitter = null;
  STATE.bouncesSinceHit = 0;
  STATE.cpuServeTimer = 0;
  ballHistory.length = 0;
  trailMeshes.forEach(m => m.visible = false);
}

function serve() {
  if (!gameActive || paused || STATE.phase !== 'idle') return;
  initAudio();
  STATE.phase = 'play';
  const zDir = STATE.server === 'player' ? -1 : 1;
  STATE.ballVel.set(
    (Math.random() - 0.5) * 0.6,
    3.3,
    zDir * 3.5,
  );
  STATE.lastHitter = STATE.server;
  STATE.bouncesSinceHit = 0;
}

function showWinScreen(winner) {
  gameActive = false;
  document.getElementById('winBadge').textContent = winner === 'player' ? '🏆' : '🤖';
  const titleEl = document.getElementById('winTitle');
  titleEl.textContent = winner === 'player' ? 'You Win!' : 'CPU Wins';
  titleEl.className = `win-title ${winner}`;
  document.getElementById('winScore').textContent = `${STATE.playerScore} — ${STATE.cpuScore}`;
  document.getElementById('winScreen').classList.remove('hidden');
}

function scorePoint(winner) {
  if (winner === 'player') {
    STATE.playerScore++;
    playerScoreEl.textContent = STATE.playerScore;
    triggerScorePop(playerScoreEl);
    showMessage('Point!', 'player');
  } else {
    STATE.cpuScore++;
    cpuScoreEl.textContent = STATE.cpuScore;
    triggerScorePop(cpuScoreEl);
    showMessage('CPU Scores', 'cpu');
  }
  SFX.score();

  const playerWins = STATE.playerScore >= 11 && STATE.playerScore - STATE.cpuScore >= 2;
  const cpuWins    = STATE.cpuScore    >= 11 && STATE.cpuScore - STATE.playerScore >= 2;

  if (playerWins || cpuWins) {
    const w = playerWins ? 'player' : 'cpu';
    setTimeout(() => showWinScreen(w), 900);
  }
  resetToServe(winner === 'player' ? 'cpu' : 'player');
}

function initGame() {
  STATE.playerScore = 0; STATE.cpuScore = 0;
  playerScoreEl.textContent = '0'; cpuScoreEl.textContent = '0';
  resetToServe('player');
  gameActive = true;
  paused = false;
}

// ── Input ────────────────────────────────────────────────────────
const mouse = new THREE.Vector2(0, 0);
const raycaster = new THREE.Raycaster();
const playerPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, TABLE.height + 0.2, PLAYER_Z),
);
const hitPoint = new THREE.Vector3();
const smoothedTarget = new THREE.Vector3(0, TABLE.height + 0.18, PLAYER_Z);

window.addEventListener('pointermove', e => {
  mouse.x =  (e.clientX / window.innerWidth)  * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
});
window.addEventListener('pointerdown', () => { if (gameActive && !paused) serve(); });
window.addEventListener('keydown', e => {
  if (e.code === 'Space')  { e.preventDefault(); serve(); }
  if (e.code === 'Escape') togglePause();
});

function togglePause() {
  if (!gameActive) return;
  paused = !paused;
  document.getElementById('pauseScreen').classList.toggle('hidden', !paused);
  hudEl.innerHTML = '';
}

// ── Paddle control ───────────────────────────────────────────────
const PADDLE_MIN_Y = TABLE.height + PADDLE.radius + 0.02;

function updatePlayerPaddle(dt) {
  raycaster.setFromCamera(mouse, camera);
  if (raycaster.ray.intersectPlane(playerPlane, hitPoint)) {
    smoothedTarget.x = THREE.MathUtils.clamp(hitPoint.x, -TABLE.width / 2 - 0.15, TABLE.width / 2 + 0.15);
    smoothedTarget.y = THREE.MathUtils.clamp(hitPoint.y, PADDLE_MIN_Y, TABLE.height + 1.1);
  }
  const lerp = 1 - Math.exp(-20 * dt);
  playerPaddle.position.x += (smoothedTarget.x - playerPaddle.position.x) * lerp;
  playerPaddle.position.y += (smoothedTarget.y - playerPaddle.position.y) * lerp;
  playerPaddle.position.z = PLAYER_Z;
}

function updateCpuPaddle(dt) {
  let targetX = 0, targetY = PADDLE_MIN_Y + 0.2;
  const incoming = STATE.ballVel.z < -0.1;
  if (incoming) {
    const tHit = Math.max(0.05, (CPU_Z - ball.position.z) / STATE.ballVel.z);
    targetX = ball.position.x + STATE.ballVel.x * tHit;
    targetY = ball.position.y + STATE.ballVel.y * tHit + 0.5 * -8.5 * tHit * tHit;
    targetX += (Math.random() - 0.5) * diff.error * 3.2;
    targetY += (Math.random() - 0.5) * diff.error * 2.4;
  }
  targetX = THREE.MathUtils.clamp(targetX, -TABLE.width / 2 - 0.1, TABLE.width / 2 + 0.1);
  targetY = THREE.MathUtils.clamp(targetY, PADDLE_MIN_Y, TABLE.height + 1.0);
  const lerp = 1 - Math.exp(-(incoming ? diff.lerpPlay : diff.lerpIdle) * dt);
  cpuPaddle.position.x += (targetX - cpuPaddle.position.x) * lerp;
  cpuPaddle.position.y += (targetY - cpuPaddle.position.y) * lerp;
  cpuPaddle.position.z = CPU_Z;
}

// ── Physics ──────────────────────────────────────────────────────
const GRAVITY      = -8.5;
const REST_TABLE   = 0.78;
const REST_PADDLE  = 0.95;

const prevPlayer  = new THREE.Vector3().copy(playerPaddle.position);
const prevCpu     = new THREE.Vector3().copy(cpuPaddle.position);
const prevBallPos = new THREE.Vector3();

function paddleHit(paddle, paddleNo, prevPos) {
  const faceZ = paddle.position.z;
  const before = prevPos.z - faceZ;
  const after  = ball.position.z - faceZ;
  const crossed = paddleNo === 3
    ? before <= PADDLE.halfDepth + BALL_R && after >= -PADDLE.halfDepth - BALL_R && STATE.ballVel.z > 0
    : before >= -PADDLE.halfDepth - BALL_R && after <= PADDLE.halfDepth + BALL_R && STATE.ballVel.z < 0;
  if (!crossed) return null;

  const denom = after - before;
  const t = Math.abs(denom) > 1e-5 ? THREE.MathUtils.clamp(-before / denom, 0, 1) : 0;
  const hitX = prevPos.x + (ball.position.x - prevPos.x) * t;
  const hitY = prevPos.y + (ball.position.y - prevPos.y) * t;
  const dx = hitX - paddle.position.x;
  const dy = hitY - paddle.position.y;
  if (Math.abs(dx) > PADDLE.radius + BALL_R * 0.5) return null;
  if (Math.abs(dy) > PADDLE.radius + BALL_R * 0.5) return null;
  if (dx * dx + dy * dy > (PADDLE.radius + BALL_R * 0.6) ** 2) return null;
  return { hitX, hitY, dx, dy };
}

function applyPaddleHit(paddle, paddleNo, prev, hit, dt) {
  const reflected = Physics.bWall(STATE.ballVel.x, STATE.ballVel.z, 1);
  STATE.ballVel.x = reflected.vx;
  STATE.ballVel.z = reflected.vy * REST_PADDLE;
  STATE.ballVel.x += hit.dx * 6.5;
  STATE.ballVel.y  = 3.0 + (-hit.dy) * 4.0 + Math.random() * 0.3;

  const invDt = dt > 1e-4 ? 1 / dt : 60;
  STATE.ballVel.x += (paddle.position.x - prev.x) * invDt * 0.35;
  STATE.ballVel.y += (paddle.position.y - prev.y) * invDt * 0.25;

  const zCap = 7.2;
  if (Math.abs(STATE.ballVel.z) > zCap) STATE.ballVel.z = Math.sign(STATE.ballVel.z) * zCap;

  const faceSign = paddleNo === 3 ? -1 : 1;
  ball.position.set(hit.hitX, hit.hitY, paddle.position.z + faceSign * (PADDLE.halfDepth + BALL_R + 0.005));
  STATE.lastHitter = paddleNo === 3 ? 'player' : 'cpu';
  STATE.bouncesSinceHit = 0;
  SFX.paddle();
}

function updatePhysics(dt) {
  if (STATE.phase !== 'play') return;
  STATE.ballVel.y += GRAVITY * dt;
  ball.position.addScaledVector(STATE.ballVel, dt);

  const pHit = paddleHit(playerPaddle, 3, prevBallPos);
  if (pHit) { applyPaddleHit(playerPaddle, 3, prevPlayer, pHit, dt); return; }
  const cHit = paddleHit(cpuPaddle, 1, prevBallPos);
  if (cHit) { applyPaddleHit(cpuPaddle, 1, prevCpu, cHit, dt); return; }

  const crossedNet = Math.sign(prevBallPos.z) !== Math.sign(ball.position.z) && prevBallPos.z !== 0;
  if (crossedNet) {
    const denom = ball.position.z - prevBallPos.z;
    const t = Math.abs(denom) > 1e-5 ? -prevBallPos.z / denom : 0;
    const yAtNet = prevBallPos.y + (ball.position.y - prevBallPos.y) * t;
    const xAtNet = prevBallPos.x + (ball.position.x - prevBallPos.x) * t;
    if (yAtNet < TABLE.height + NET_HEIGHT && Math.abs(xAtNet) < NET_WIDTH / 2) {
      STATE.phase = 'scored';
      const winner = STATE.lastHitter === 'player' ? 'cpu' : 'player';
      const r = Physics.bWall(STATE.ballVel.y, STATE.ballVel.z, 2);
      STATE.ballVel.y = r.vx * 0.3;
      STATE.ballVel.z = r.vy * 0.3;
      STATE.ballVel.x *= 0.5;
      SFX.net();
      setTimeout(() => scorePoint(winner), 120);
      return;
    }
  }

  const onTableX = Math.abs(ball.position.x) <= TABLE.width / 2;
  const onTableZ = Math.abs(ball.position.z) <= TABLE.length / 2;
  if (ball.position.y - BALL_R <= TABLE.height && STATE.ballVel.y < 0 && onTableX && onTableZ) {
    ball.position.y = TABLE.height + BALL_R;
    const r = Physics.bWall(STATE.ballVel.x, STATE.ballVel.y, 1);
    STATE.ballVel.x = r.vx * 0.985;
    STATE.ballVel.y = r.vy * REST_TABLE;
    STATE.ballVel.z *= 0.985;
    STATE.bouncesSinceHit++;
    SFX.bounce();
    if (STATE.bouncesSinceHit >= 2) { scorePoint(STATE.lastHitter); return; }
  }

  if (ball.position.y < 0.05 ||
      Math.abs(ball.position.x) > TABLE.width / 2 + 3 ||
      Math.abs(ball.position.z) > TABLE.length / 2 + 3) {
    if (!STATE.lastHitter) { resetToServe(STATE.server); return; }
    const ballOnPlayerEnd  = ball.position.z > 0;
    const hitterWasPlayer  = STATE.lastHitter === 'player';
    const ballBehindHitter = (hitterWasPlayer && ballOnPlayerEnd) || (!hitterWasPlayer && !ballOnPlayerEnd);
    const winner = ballBehindHitter
      ? (hitterWasPlayer ? 'cpu' : 'player')
      : STATE.bouncesSinceHit >= 1 ? STATE.lastHitter : (hitterWasPlayer ? 'cpu' : 'player');
    scorePoint(winner);
  }
}

// ── Resize ───────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ── UI Handlers ──────────────────────────────────────────────────
let selectedDiff = 'medium';

document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedDiff = btn.dataset.diff;
  });
});

document.getElementById('startBtn').addEventListener('click', () => {
  initAudio();
  diff = DIFF[selectedDiff];
  document.getElementById('startScreen').classList.add('hidden');
  scoreboardEl.classList.remove('hidden');
  initGame();
});

document.getElementById('resumeBtn').addEventListener('click', () => {
  paused = false;
  document.getElementById('pauseScreen').classList.add('hidden');
  updateHUD();
});

document.getElementById('restartBtn').addEventListener('click', () => {
  paused = false; gameActive = false;
  document.getElementById('pauseScreen').classList.add('hidden');
  scoreboardEl.classList.add('hidden');
  hudEl.innerHTML = '';
  document.getElementById('startScreen').classList.remove('hidden');
});

document.getElementById('playAgainBtn').addEventListener('click', () => {
  document.getElementById('winScreen').classList.add('hidden');
  scoreboardEl.classList.add('hidden');
  hudEl.innerHTML = '';
  document.getElementById('startScreen').classList.remove('hidden');
});

// ── Main Loop ────────────────────────────────────────────────────
const clock = new THREE.Clock();

function animate() {
  const dt = Math.min(clock.getDelta(), 1 / 30);

  particles.rotation.y += dt * 0.018;

  prevPlayer.copy(playerPaddle.position);
  updatePlayerPaddle(dt);
  playerPaddle.rotation.z = THREE.MathUtils.clamp((playerPaddle.position.x - prevPlayer.x) * 8, -0.4, 0.4);

  if (!gameActive) {
    const t = performance.now() * 0.001;
    ball.position.set(0, TABLE.height + 0.28 + Math.sin(t * 1.4) * 0.06, 0);
    ball.rotation.y += dt * 0.6;
    const il = 1 - Math.exp(-2 * dt);
    cpuPaddle.position.x += (0 - cpuPaddle.position.x) * il;
    cpuPaddle.position.y += (PADDLE_DEFAULT_Y - cpuPaddle.position.y) * il;
    trailMeshes.forEach(m => m.visible = false);
  } else if (!paused) {
    prevCpu.copy(cpuPaddle.position);
    prevBallPos.copy(ball.position);

    updateCpuPaddle(dt);

    if (STATE.phase === 'play') {
      ballHistory.unshift(ball.position.clone());
      if (ballHistory.length > TRAIL_COUNT) ballHistory.length = TRAIL_COUNT;
    } else {
      ballHistory.length = 0;
    }

    if (STATE.phase === 'idle') {
      const server = STATE.server === 'player' ? playerPaddle : cpuPaddle;
      const sign = STATE.server === 'player' ? 1 : -1;
      ball.position.x += (server.position.x - ball.position.x) * 0.2;
      ball.position.z += ((server.position.z - sign * 0.25) - ball.position.z) * 0.2;
      ball.position.y = TABLE.height + 0.26 + Math.sin(performance.now() * 0.004) * 0.03;
      if (STATE.server === 'cpu') {
        STATE.cpuServeTimer += dt;
        if (STATE.cpuServeTimer > 1.1) serve();
      }
    } else {
      updatePhysics(dt);
    }

    cpuPaddle.rotation.z = THREE.MathUtils.clamp(-(cpuPaddle.position.x - prevCpu.x) * 8, -0.4, 0.4);
    ball.rotation.x += STATE.ballVel.z * dt * 3;
    ball.rotation.z -= STATE.ballVel.x * dt * 3;

    trailMeshes.forEach((m, i) => {
      if (i < ballHistory.length) {
        m.position.copy(ballHistory[i]);
        m.visible = true;
      } else {
        m.visible = false;
      }
    });

    updateHUD();
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
