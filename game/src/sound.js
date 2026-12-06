// Tiny WebAudio blips — original bleeps, no assets. Everything is guarded:
// sound never blocks play, and it stays silent until the first user gesture.

export function createSound() {
  const s = { ctx: null, muted: false, enabled: false };
  s.unlock = () => {
    if (s.enabled || s.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      s.ctx = new AC();
      s.enabled = true;
    } catch { /* sound is optional */ }
  };
  s.blip = (freq, dur, type, gain) => {
    if (!s.enabled || s.muted || !s.ctx) return;
    try {
      const t = s.ctx.currentTime;
      const o = s.ctx.createOscillator();
      const g = s.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(gain || 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(s.ctx.destination);
      o.start(t); o.stop(t + dur);
    } catch { /* ignore */ }
  };
  s.scan = () => s.blip(880, 0.12, 'sine', 0.04);
  s.chart = () => { s.blip(523, 0.1, 'triangle', 0.05); setTimeout(() => s.blip(784, 0.16, 'triangle', 0.05), 90); };
  s.dock = () => { s.blip(330, 0.1, 'sine', 0.05); setTimeout(() => s.blip(440, 0.14, 'sine', 0.05), 80); };
  s.warn = () => s.blip(196, 0.2, 'square', 0.03);
  s.win = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => s.blip(f, 0.22, 'triangle', 0.05), i * 110)); };
  return s;
}
