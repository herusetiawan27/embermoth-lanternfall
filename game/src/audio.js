// All of the game's sound is synthesised with WebAudio — no audio files, no
// network. Short oscillator-and-noise voices for the shots, burns and bells,
// and a slow ember-waltz loop underneath. Sound starts on the first user
// gesture, as browsers require, and M mutes it.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  const ensure = () => {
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
    return true;
  };

  /** One short voice: an oscillator gliding from f0 to f1 over `dur` seconds. */
  const blip = (type, f0, f1, dur, vol, when = 0) => {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  /** A burst of filtered noise: the sound of a moth burning up. */
  const noise = (dur, vol, freq, when = 0) => {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
  };

  // The ember-waltz: a slow 3/4 loop of soft triangles over a low root note.
  const WALTZ = [220, 261.6, 329.6, 261.6, 196, 261.6, 329.6, 392, 174.6, 220, 261.6, 220, 196, 246.9, 293.7, 246.9];
  const tickMusic = () => {
    if (!ctx || muted) return;
    const note = WALTZ[musicStep % WALTZ.length];
    blip('triangle', note, note, 0.42, 0.055);
    if (musicStep % 3 === 0) blip('sine', note / 2, note / 2, 0.8, 0.05);
    musicStep += 1;
  };

  return {
    /** Call from any click or key press: wakes the context and the music. */
    unlock() {
      if (!ensure()) return;
      if (!musicTimer) musicTimer = window.setInterval(tickMusic, 310);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    shoot() { blip('square', 880, 320, 0.07, 0.05); },
    burn() { noise(0.16, 0.16, 1400); blip('sawtooth', 300, 60, 0.14, 0.06); },
    bigBurn() { noise(0.5, 0.3, 700); blip('sawtooth', 160, 34, 0.5, 0.16); },
    hurt() { blip('sawtooth', 220, 46, 0.34, 0.22); noise(0.24, 0.14, 500); },
    lanternHit() { blip('sine', 1320, 1180, 0.1, 0.07); },
    pickup(step) { const base = 620 * Math.pow(1.059, Math.min(step, 12)); blip('sine', base, base * 1.5, 0.09, 0.07); },
    dash() { noise(0.1, 0.06, 2600); },
    waveStart() { [392, 523, 659].forEach((f, i) => blip('triangle', f, f, 0.16, 0.1, i * 0.09)); },
    bossRoar() { blip('sawtooth', 82, 55, 0.9, 0.24); blip('sawtooth', 110, 49, 0.9, 0.14, 0.06); },
    upgrade() { [523, 659, 784, 1046].forEach((f, i) => blip('triangle', f, f, 0.14, 0.09, i * 0.07)); },
    gameOver() { [392, 330, 262, 196].forEach((f, i) => blip('triangle', f, f * 0.94, 0.3, 0.12, i * 0.22)); },
  };
}
