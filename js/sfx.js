// Sound effects synthesized in code at startup (no audio files needed).
// Usage: sfx.play("explode"), sfx.play("shoot_e", -8)

const RATE = 22050;

export class Sfx {
  constructor() {
    this.buffers = {};
    this.samples = {};
    this.lastPlay = {};
    this.muted = false;
    this.ctx = null;
    this.buildAll();
  }

  /** Browsers only allow audio after a user gesture: call this from input handlers. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      for (const [name, data] of Object.entries(this.samples)) {
        const b = this.ctx.createBuffer(1, data.length, RATE);
        b.copyToChannel(data, 0);
        this.buffers[name] = b;
      }
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  play(sound, volDb = 0, pitchJitter = 0.06) {
    if (this.muted || !this.ctx || !this.buffers[sound]) return;
    const now = performance.now();
    if (now - (this.lastPlay[sound] ?? -1000) < 45) return;
    this.lastPlay[sound] = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[sound];
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;
    const g = this.ctx.createGain();
    g.gain.value = Math.pow(10, volDb / 20);
    src.connect(g).connect(this.master);
    src.start();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 1;
  }

  // ------------------------------------------------------------ synthesis helpers

  finish(name, b, peak) {
    // normalize, then a short fade-out so no sound ends with a click
    let m = 0.0001;
    for (const v of b) m = Math.max(m, Math.abs(v));
    const k = peak / m;
    for (let i = 0; i < b.length; i++) b[i] *= k;
    const fade = Math.min(330, b.length);
    for (let i = 0; i < fade; i++) b[b.length - 1 - i] *= i / fade;
    this.samples[name] = b;
  }

  buf(sec) {
    return new Float32Array(Math.floor(sec * RATE));
  }

  /** Frequency sweep tone. wave: "sine", "square", "tri" */
  sweep(b, start, dur, f0, f1, amp, wave = "square", decay = 3) {
    let phase = 0;
    const n = Math.floor(dur * RATE);
    const s0 = Math.floor(start * RATE);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      phase += (f0 + (f1 - f0) * t) / RATE;
      const p = phase - Math.floor(phase);
      let v;
      if (wave === "sine") v = Math.sin(phase * Math.PI * 2);
      else if (wave === "tri") v = 1 - 4 * Math.abs(p - 0.5);
      else v = p < 0.5 ? 1 : -1;
      const env = Math.exp(-decay * t) * Math.min(1, i / 60);
      const idx = s0 + i;
      if (idx < b.length) b[idx] += v * amp * env;
    }
  }

  /** Low-passed noise burst; smoothing goes from c0 to c1 (0..1). */
  noise(b, start, dur, amp, c0 = 0.5, c1 = 0.05, decay = 4) {
    const n = Math.floor(dur * RATE);
    const s0 = Math.floor(start * RATE);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      y += (Math.random() * 2 - 1 - y) * (c0 + (c1 - c0) * t);
      const env = Math.exp(-decay * t) * Math.min(1, i / 30);
      const idx = s0 + i;
      if (idx < b.length) b[idx] += y * amp * env * 2;
    }
  }

  notes(b, freqs, step, amp, wave = "square", hold = 1) {
    freqs.forEach((f, k) => {
      if (f > 0) this.sweep(b, k * step, step * hold, f, f, amp, wave, 2.5);
    });
  }

  buildAll() {
    let b;
    b = this.buf(0.14); // player shot: bright "pew"
    this.sweep(b, 0, 0.14, 1100, 260, 0.5, "square", 4);
    this.noise(b, 0, 0.05, 0.3, 0.8, 0.3, 6);
    this.finish("shoot_p", b, 0.55);
    b = this.buf(0.14); // enemy shot: lower thud-pew
    this.sweep(b, 0, 0.14, 620, 160, 0.5, "square", 4);
    this.noise(b, 0, 0.05, 0.3, 0.5, 0.2, 6);
    this.finish("shoot_e", b, 0.45);
    b = this.buf(0.08); // bullet hits something soft
    this.noise(b, 0, 0.08, 0.5, 0.6, 0.1, 5);
    this.finish("hit", b, 0.4);
    b = this.buf(0.3); // brick cracks / breaks
    this.noise(b, 0, 0.3, 0.6, 0.5, 0.03, 5);
    this.sweep(b, 0, 0.12, 140, 60, 0.5, "sine", 4);
    this.finish("brick", b, 0.6);
    b = this.buf(0.25); // steel ping
    this.sweep(b, 0, 0.25, 1500, 1450, 0.4, "sine", 6);
    this.sweep(b, 0, 0.2, 2250, 2200, 0.25, "sine", 8);
    this.noise(b, 0, 0.02, 0.3, 0.9, 0.5, 4);
    this.finish("steel", b, 0.45);
    b = this.buf(0.18); // armour clank (enemy hit but not destroyed)
    this.sweep(b, 0, 0.18, 420, 380, 0.4, "square", 9);
    this.noise(b, 0, 0.06, 0.4, 0.7, 0.2, 5);
    this.finish("clank", b, 0.5);
    b = this.buf(0.7); // tank explosion
    this.noise(b, 0, 0.7, 0.8, 0.35, 0.02, 4);
    this.sweep(b, 0, 0.45, 120, 35, 0.7, "sine", 3);
    this.finish("explode", b, 0.85);
    b = this.buf(1.0); // big explosion (bomb, artillery, mine)
    this.noise(b, 0, 1.0, 0.9, 0.25, 0.01, 3);
    this.sweep(b, 0, 0.7, 90, 28, 0.9, "sine", 2.5);
    this.finish("boom", b, 0.95);
    b = this.buf(0.3); // player hit: alarm buzz
    this.sweep(b, 0, 0.3, 260, 110, 0.5, "square", 2);
    this.noise(b, 0, 0.1, 0.4, 0.6, 0.1, 4);
    this.finish("player_hit", b, 0.7);
    b = this.buf(0.35); // item dropped: rising sparkle
    this.notes(b, [880, 1175, 1568], 0.09, 0.3, "tri", 1.4);
    this.finish("item_drop", b, 0.5);
    b = this.buf(0.42); // item picked up: happy arpeggio
    this.notes(b, [523, 659, 784, 1047], 0.08, 0.3, "square", 1.6);
    this.finish("pickup", b, 0.55);
    b = this.buf(0.55); // item stolen by a thief: sad descending
    this.notes(b, [784, 622, 523, 392], 0.11, 0.3, "square", 1.4);
    this.finish("steal", b, 0.55);
    b = this.buf(0.08); // mine placed: short beep
    this.sweep(b, 0, 0.08, 1800, 1800, 0.3, "sine", 6);
    this.finish("mine", b, 0.3);
    b = this.buf(1.3); // artillery shell whistle
    this.sweep(b, 0, 1.3, 2000, 700, 0.3, "sine", 0.6);
    this.finish("whistle", b, 0.25);
    b = this.buf(0.35); // flamethrower crackle
    this.noise(b, 0, 0.35, 0.5, 0.15, 0.08, 1.5);
    for (let k = 0; k < 6; k++) this.noise(b, Math.random() * 0.3, 0.02, 0.5, 0.9, 0.6, 3);
    this.finish("flame", b, 0.4);
    b = this.buf(0.35); // enemy spawn: soft rising whoosh
    this.sweep(b, 0, 0.35, 200, 700, 0.25, "sine", 2);
    this.noise(b, 0, 0.35, 0.15, 0.05, 0.3, 2);
    this.finish("spawn", b, 0.3);
    b = this.buf(0.6); // freeze: icy shimmer
    this.notes(b, [1568, 2093, 1760, 2349, 2637], 0.08, 0.25, "sine", 2.5);
    this.finish("freeze", b, 0.45);
    b = this.buf(0.05); // ui click
    this.sweep(b, 0, 0.05, 1200, 900, 0.3, "square", 8);
    this.finish("click", b, 0.3);
    // jingles
    b = this.buf(0.9);
    this.notes(b, [392, 523, 659, 784], 0.15, 0.3, "square", 1.3);
    this.sweep(b, 0.6, 0.3, 1047, 1047, 0.25, "tri", 2);
    this.finish("level_start", b, 0.55);
    b = this.buf(1.5);
    this.notes(b, [523, 523, 523, 659, 0, 784, 659, 784], 0.13, 0.3, "square", 1.1);
    this.sweep(b, 1.05, 0.45, 1047, 1047, 0.3, "square", 2);
    this.finish("level_clear", b, 0.6);
    b = this.buf(1.6);
    this.notes(b, [392, 370, 349, 330], 0.3, 0.3, "square", 1.2);
    this.sweep(b, 1.2, 0.4, 262, 200, 0.3, "square", 2);
    this.finish("game_over", b, 0.6);
    b = this.buf(2.0);
    this.notes(b, [523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.15, 0.3, "square", 1.2);
    this.sweep(b, 1.2, 0.8, 2093, 2093, 0.25, "tri", 1.5);
    this.finish("victory", b, 0.6);
  }
}
