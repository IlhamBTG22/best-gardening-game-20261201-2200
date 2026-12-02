// Generated WebAudio sounds: soft blips for planting, water, harvest, coins,
// aphid shooing, day chimes and a gentle birdsong loop. No audio files.

export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur);
  }

  function noise(dur, gain, filterFreq) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain || 0.4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    plant() {
      tone(220, 0.12, 'triangle', 0.5, 140);
      noise(0.08, 0.25, 700);
    },
    water() {
      noise(0.35, 0.45, 2400);
      tone(520, 0.2, 'sine', 0.18, 340);
    },
    harvest() {
      tone(660, 0.1, 'triangle', 0.5);
      setTimeout(() => tone(880, 0.14, 'triangle', 0.5), 70);
      setTimeout(() => tone(1320, 0.18, 'sine', 0.35), 150);
    },
    shoo() {
      noise(0.15, 0.4, 3000);
      tone(900, 0.1, 'square', 0.15, 500);
    },
    denied() {
      tone(160, 0.16, 'square', 0.25, 120);
    },
    buy() {
      tone(990, 0.09, 'sine', 0.45);
      setTimeout(() => tone(1480, 0.12, 'sine', 0.4), 60);
    },
    dayEnd() {
      tone(523, 0.18, 'triangle', 0.4);
      setTimeout(() => tone(659, 0.18, 'triangle', 0.4), 140);
      setTimeout(() => tone(784, 0.3, 'triangle', 0.4), 280);
    },
    seasonEnd(won) {
      const notes = won ? [523, 659, 784, 1046] : [392, 330, 262];
      notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.32, 'triangle', 0.45), i * 160));
    },
    bird() {
      tone(2100 + Math.random() * 600, 0.09, 'sine', 0.08, 2600);
    },
  };
}
