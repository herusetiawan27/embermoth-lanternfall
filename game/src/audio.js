// audio.js — all sound is synthesized with WebAudio; there are no audio
// files. A tiny voice helper plays shaped oscillator blips for effects, and
// a lookahead scheduler loops a slow 3/4 "ember-waltz": a low root note on
// beat one and two soft chord stabs after it, cycling through a wistful
// minor progression while the garden is under attack.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let nextBarAt = 0;
  let chordIndex = 0;

  // Am — F — C — G, voiced low and warm. Frequencies in Hz.
  const PROGRESSION = [
    { bass: 110.0, chord: [220.0, 261.63, 329.63] },
    { bass: 87.31, chord: [174.61, 220.0, 261.63] },
    { bass: 130.81, chord: [196.0, 261.63, 329.63] },
    { bass: 98.0, chord: [196.0, 246.94, 293.66] },
  ];
  const BAR_SECONDS = 1.9; // one bar of 3/4 at a gentle ~95 bpm

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.16;
    musicGain.connect(master);
    return true;
  }

  function tone({ freq, freqEnd = null, type = 'sine', dur = 0.15, vol = 0.3, at = 0, dest = null }) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(dest || master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst({ dur = 0.2, vol = 0.25, at = 0, low = 400, high = 2400 }) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + at;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(high, t0);
    filter.frequency.exponentialRampToValueAtTime(low, t0 + dur);
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function scheduleBar(when) {
    const step = when - ctx.currentTime;
    const { bass, chord } = PROGRESSION[chordIndex % PROGRESSION.length];
    chordIndex += 1;
    // Beat one: the bass root, soft and round.
    tone({ freq: bass, type: 'triangle', dur: 0.9, vol: 0.5, at: step, dest: musicGain });
    // Beats two and three: the chord, brushed in as two quiet stabs.
    for (const beat of [BAR_SECONDS / 3, (2 * BAR_SECONDS) / 3]) {
      for (const f of chord) {
        tone({ freq: f, type: 'sine', dur: 0.5, vol: 0.16, at: step + beat, dest: musicGain });
      }
    }
    // A faint sparkle on top, one bar in two.
    if (chordIndex % 2 === 0) {
      tone({ freq: chord[2] * 2, type: 'sine', dur: 0.7, vol: 0.05, at: step + BAR_SECONDS / 3, dest: musicGain });
    }
  }

  function pumpMusic() {
    if (!ctx) return;
    while (nextBarAt < ctx.currentTime + BAR_SECONDS * 1.5) {
      scheduleBar(nextBarAt);
      nextBarAt += BAR_SECONDS;
    }
  }

  return {
    // Browsers require a user gesture before audio; main.js calls unlock()
    // from the first click or keypress.
    unlock() {
      if (!ensure()) return;
      if (!musicTimer) {
        nextBarAt = ctx.currentTime + 0.1;
        chordIndex = 0;
        pumpMusic();
        musicTimer = setInterval(pumpMusic, 400);
      }
    },
    toggleMute() {
      muted = !muted;
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.02);
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone({ freq: 880, freqEnd: 320, type: 'square', dur: 0.09, vol: 0.07 });
    },
    enemyHit() {
      tone({ freq: 300, freqEnd: 140, type: 'sawtooth', dur: 0.07, vol: 0.1 });
    },
    enemyDie() {
      noiseBurst({ dur: 0.22, vol: 0.22 });
      tone({ freq: 520, freqEnd: 60, type: 'triangle', dur: 0.25, vol: 0.2 });
    },
    pickup() {
      tone({ freq: 1180, freqEnd: 1760, type: 'sine', dur: 0.1, vol: 0.14 });
    },
    dash() {
      noiseBurst({ dur: 0.16, vol: 0.12, low: 900, high: 3200 });
    },
    hurt() {
      tone({ freq: 196, freqEnd: 65, type: 'sawtooth', dur: 0.3, vol: 0.28 });
      noiseBurst({ dur: 0.25, vol: 0.2 });
    },
    lanternHurt() {
      tone({ freq: 146.83, freqEnd: 98, type: 'triangle', dur: 0.3, vol: 0.2 });
    },
    gift() {
      tone({ freq: 523.25, type: 'sine', dur: 0.16, vol: 0.18 });
      tone({ freq: 659.25, type: 'sine', dur: 0.16, vol: 0.18, at: 0.09 });
      tone({ freq: 783.99, type: 'sine', dur: 0.3, vol: 0.2, at: 0.18 });
    },
    waveClear() {
      tone({ freq: 392, type: 'triangle', dur: 0.2, vol: 0.2 });
      tone({ freq: 587.33, type: 'triangle', dur: 0.35, vol: 0.2, at: 0.12 });
    },
    gameOver() {
      tone({ freq: 329.63, freqEnd: 110, type: 'triangle', dur: 1.1, vol: 0.26 });
      tone({ freq: 164.81, freqEnd: 55, type: 'sine', dur: 1.4, vol: 0.22, at: 0.15 });
    },
    bossStir() {
      tone({ freq: 73.42, freqEnd: 49, type: 'sawtooth', dur: 0.9, vol: 0.3 });
      noiseBurst({ dur: 0.8, vol: 0.14, low: 120, high: 500 });
    },
  };
}
