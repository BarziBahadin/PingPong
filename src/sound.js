// Every sound is made here, so there are no audio files.
import { store } from './store.js';

let ctx, master;
export const sound = {
  muted: store.get('mute', false),
  wake() {
    if (!ctx) try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = this.muted ? 0 : 1; master.connect(ctx.destination);
    } catch { return; }
    if (ctx.state === 'suspended') ctx.resume();
  },
  mute(m) { this.muted = m; store.set('mute', m); if (master) master.gain.value = m ? 0 : 1; },
  tone(freq, { type = 'sine', dur = 0.1, vol = 0.2, at = 0, to } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  },
};
// The knock of a ball: bat is higher and sharper, table is lower and rounder.
export const knock = {
  bat()    { sound.tone(1150, { type: 'triangle', dur: 0.05, vol: 0.3, to: 760 }); },
  table()  { sound.tone(520, { type: 'triangle', dur: 0.07, vol: 0.28, to: 330 }); },
  net()    { sound.tone(150, { type: 'triangle', dur: 0.16, vol: 0.3, to: 90 }); },
  point(w) { const n = w === 'you' ? [523, 784] : [392, 294]; n.forEach((f, i) => sound.tone(f, { dur: 0.22, vol: 0.16, at: i * 0.1 })); },
};
