// audio.js — all sounds are synthesized with WebAudio: no audio files,
// no network. A tiny helper builds short blips, sweeps and arpeggios.
const AudioFX = (() => {
  let ctx = null;
  let muted = false;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq || 1200;
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
  }

  return {
    unlock() { ac(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    click() { tone(660, 0.06, 'square', 0.06); },
    cast() { noise(0.35, 0.18, 900); tone(300, 0.3, 'sine', 0.05, 90); },
    plip() { tone(880, 0.12, 'sine', 0.12, 420); noise(0.08, 0.08, 2400); },
    nibble() { tone(520, 0.07, 'sine', 0.08); },
    bite() { tone(1046, 0.14, 'square', 0.10); setTimeout(() => tone(1318, 0.18, 'square', 0.10), 90); },
    reelTick() { tone(1900, 0.03, 'square', 0.035); },
    snap() { noise(0.25, 0.22, 3000); tone(180, 0.3, 'sawtooth', 0.12, 60); },
    escape() { tone(420, 0.35, 'sine', 0.10, 140); },
    catchFanfare(rare) {
      const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.22, 'triangle', 0.12), i * 95));
    },
    buy() { tone(784, 0.1, 'triangle', 0.10); setTimeout(() => tone(1046, 0.16, 'triangle', 0.10), 100); },
    win() {
      [523, 659, 784, 1046, 784, 1046].forEach((n, i) =>
        setTimeout(() => tone(n, 0.25, 'triangle', 0.12), i * 130));
    },
    lose() { [392, 330, 262].forEach((n, i) => setTimeout(() => tone(n, 0.3, 'sine', 0.10), i * 160)); },
  };
})();
