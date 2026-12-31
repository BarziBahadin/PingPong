// Screens, input and the frame loop.
import { LEVELS, TABLE, LOW } from './game.js';
import { sound } from './sound.js';
import { store } from './store.js';

export const $ = s => document.querySelector(s);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const say = text => { $('#say').textContent = text; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* draw(dt, screen)    paint one frame
   toBat(px, py)       screen point -> bat position, for a mouse
   dragToBat(dx, dy)   finger movement -> bat movement, so a finger never has to cover the bat */
export function run(game, { draw, toBat, dragToBat, onScreen, onLevel }) {
  let screen, shownAt = 0, last = 0, acc = 0, drag = null;
  const keys = new Set();
  const level = () => $('input[name=level]:checked').value;
  const saved = store.get('level');
  if (LEVELS[saved]) $(`input[name=level][value=${saved}]`).checked = true;

  function show(next) {
    const from = screen; screen = next; shownAt = performance.now();
    document.body.dataset.screen = next;
    document.querySelectorAll('[data-on]').forEach(el => { el.hidden = !el.dataset.on.split(' ').includes(next); });
    // the menu plays itself behind the panel; coming back from the prints leaves that match running
    if (next === 'menu' && from !== 'prints') { game.auto = true; game.reset(level()); }
    if (from === 'menu') history.pushState({ away: true }, '');
    keys.clear(); drag = null;
    onScreen(next, from);
    if (!from) return;
    document.activeElement?.blur?.();
    $(`[data-on~="${next}"] [data-focus]`)?.focus({ preventScroll: true });
  }
  const start = () => { game.auto = false; game.reset(level()); show('play'); };
  const pause = () => { if (screen === 'play' && game.phase !== 'over') show('pause'); };
  const menu = () => (history.state?.away ? history.back() : show('menu'));
  const act = { start, pause, menu, resume: () => show('play'), prints: () => show('prints') };
  // The phone or browser Back button: pause a live match, otherwise go to the menu.
  history.replaceState(null, '');
  addEventListener('popstate', () => {
    if (screen === 'play') { history.pushState({ away: true }, ''); pause(); } else if (screen !== 'menu') show('menu');
  });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (!b) return;
    sound.wake();
    if (screen === 'over' && performance.now() - shownAt < 450) return; // a late swing is not a choice
    act[b.dataset.do]?.();
  });
  const pick = value => { const i = $(`input[name=level][value=${value}]`); i.checked = true; i.dispatchEvent(new Event('change')); };
  document.querySelectorAll('input[name=level]').forEach(i => i.addEventListener('change', () => {
    store.set('level', i.value); onLevel(i.value);
    if (screen === 'menu') game.reset(i.value);
  }));

  const mute = $('#mute');
  const paintMute = () => { mute.setAttribute('aria-pressed', !sound.muted); mute.textContent = sound.muted ? 'Sound off' : 'Sound on'; };
  mute.addEventListener('click', () => { sound.wake(); sound.mute(!sound.muted); paintMute(); if (screen === 'play') mute.blur(); });
  paintMute();

  const aim = p => {
    game.target.x = clamp(p.x, -TABLE.w / 2 - 0.3, TABLE.w / 2 + 0.3);
    game.target.y = clamp(p.y, LOW, 1.5);
  };
  addEventListener('pointerdown', e => {
    if (screen !== 'play' || e.target.closest('button')) return;
    sound.wake();
    if (e.pointerType === 'mouse') aim(toBat(e.clientX, e.clientY));
    else drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (game.server === 'you') game.serve();
  });
  addEventListener('pointermove', e => {
    if (screen !== 'play') return;
    if (e.pointerType === 'mouse') return aim(toBat(e.clientX, e.clientY));
    if (drag?.id !== e.pointerId) return;
    const d = dragToBat(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX; drag.y = e.clientY;
    aim({ x: game.target.x + d.x, y: game.target.y + d.y });
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (drag?.id === e.pointerId) drag = null; });

  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (e.repeat) return;
      if (screen === 'play') pause(); else if (screen === 'pause') show('play'); else if (screen !== 'menu') menu();
      return;
    }
    if (screen !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) { keys.add(e.code); e.preventDefault(); }
    if (e.code === 'Space' && !e.target.closest?.('button')) { e.preventDefault(); if (game.server === 'you') { sound.wake(); game.serve(); } }
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  const held = (a, b) => +(keys.has(a) || keys.has(b));

  const ended = game.on.over;
  game.on.over = w => { if (screen !== 'play') return game.reset(level()); ended(w); show('over'); };

  // Game controller: left stick moves, A serves and confirms, B goes back, Start pauses.
  let pressed = {};
  function pad(dt) {
    const p = navigator.getGamepads?.().find(q => q?.connected && q.mapping === 'standard'); if (!p) return;
    const once = i => { const on = p.buttons[i]?.pressed, first = on && !pressed[i]; pressed[i] = on; return first; };
    const a = once(0), b = once(1), start9 = once(9), dead = v => (Math.abs(v) < 0.15 ? 0 : v), x = dead(p.axes[0]), y = dead(p.axes[1]);
    if (screen === 'play') {
      if (x || y) aim({ x: game.target.x + x * 4.2 * dt, y: game.target.y - y * 4.2 * dt });
      if (a && game.server === 'you') { sound.wake(); game.serve(); }
      if (b || start9) pause();
    } else if (a || start9) $(`[data-on="${screen}"] .go`)?.click();
    else if (b && screen !== 'menu') menu();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    pad(dt);
    if (screen === 'play' || (screen === 'menu' && !calm.matches)) {
      if (keys.size) aim({
        x: game.target.x + (held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA')) * 3.4 * dt,
        y: game.target.y + (held('ArrowUp', 'KeyW') - held('ArrowDown', 'KeyS')) * 3.4 * dt,
      });
      // fixed steps, so the match plays the same on every screen
      for (acc += dt; acc >= 1 / 120; acc -= 1 / 120) game.step(1 / 120);
    }
    draw(dt, screen);
  }
  onLevel(level());
  show('menu');
  requestAnimationFrame(frame);
  return { show, start, pick, level, get screen() { return screen; } };
}
