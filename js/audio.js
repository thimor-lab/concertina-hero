// Moteur Audio (synthétiseur d'anche libre + métronome) et Détecteur Micro (YIN)

const PC_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.activeVoices = new Map();

    // Micro
    this.micActive = false;
    this.micStream = null;
    this.micCtx = null;
    this.analyser = null;
    this.micBuf = null;
    this.micTimer = null;
    this.onPitch = null;      // ({ freq, midi, pc, noteName, cents, rms })
    this.onNoteOnset = null;  // ({ pc, noteName, midi, freq })

    this._candPc = null;
    this._stableCount = 0;
    this._lastEmittedPc = null;
    this._silent = true;
  }

  ensureCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // Joue une note avec un timbre doux d'anche libre (concertina baryton)
  playNote(freq, durationSec = 0.45, gainLevel = 0.14) {
    if (this.muted || !freq) return;
    const ctx = this.ensureCtx();
    const now = ctx.currentTime;
    const dur = Math.max(0.08, durationSec);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc1.type = "sawtooth";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.003, now); // léger battement d'anche

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(2400, freq * 5.2), now);
    filter.Q.value = 1.2;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.025);
    env.gain.setValueAtTime(gainLevel * 0.9, now + Math.max(0.03, dur * 0.78));
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.04);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.06);
    osc2.stop(now + dur + 0.06);
  }

  // Maintien continu pour les clics/touches interactives sur les hexagones
  startHold(id, freq) {
    if (this.muted || !freq) return;
    this.stopHold(id);
    const ctx = this.ensureCtx();
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc1.type = "sawtooth";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.003, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(2400, freq * 5.2), now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.15, now + 0.025);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    this.activeVoices.set(id, { osc1, osc2, env });
  }

  stopHold(id) {
    const v = this.activeVoices.get(id);
    if (!v || !this.ctx) return;
    const now = this.ctx.currentTime;
    v.env.gain.cancelScheduledValues(now);
    v.env.gain.setTargetAtTime(0.0001, now, 0.025);
    v.osc1.stop(now + 0.12);
    v.osc2.stop(now + 0.12);
    this.activeVoices.delete(id);
  }

  stopAllHolds() {
    for (const id of [...this.activeVoices.keys()]) this.stopHold(id);
  }

  // Clic de métronome (accent = true sur le 1er temps)
  playClick(accent = false) {
    const ctx = this.ensureCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(accent ? 1200 : 820, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(accent ? 0.18 : 0.1, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  // ---------- Détection de hauteur au micro (YIN) ----------
  async startMic() {
    if (this.micActive) return true;
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
    } catch (e) {
      throw new Error(
        "Micro inaccessible : " + e.message +
        "\nAstuce : ouvrez via http://localhost:8080/index.html et autorisez le micro."
      );
    }

    this.micCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = this.micCtx.createMediaStreamSource(this.micStream);
    this.analyser = this.micCtx.createAnalyser();
    this.analyser.fftSize = 4096;
    src.connect(this.analyser);
    this.micBuf = new Float32Array(this.analyser.fftSize);

    this._candPc = null;
    this._stableCount = 0;
    this._lastEmittedPc = null;
    this._silent = true;
    this.micActive = true;

    this.micTimer = setInterval(() => this._pollMic(), 35);
    return true;
  }

  stopMic() {
    this.micActive = false;
    clearInterval(this.micTimer);
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.micCtx) {
      this.micCtx.close();
      this.micCtx = null;
    }
    if (this.onPitch) this.onPitch(null);
  }

  _yin(buf, sr) {
    // Tessiture baryton G2 (98 Hz) -> C5 (523 Hz), marge 85..950 Hz
    const minLag = Math.floor(sr / 950);
    const maxLag = Math.floor(sr / 85);
    const n = buf.length - maxLag - 1;
    if (n < 256) return -1;

    const d = new Float32Array(maxLag + 1);
    for (let t = minLag - 1; t <= maxLag; t++) {
      let s = 0;
      for (let i = 0; i < n; i++) {
        const x = buf[i] - buf[i + t];
        s += x * x;
      }
      d[t] = s;
    }

    let run = 0;
    const cmnd = new Float32Array(maxLag + 1);
    cmnd[0] = 1;
    for (let t = 1; t <= maxLag; t++) {
      run += d[t] || 0;
      cmnd[t] = t < minLag ? 1 : (d[t] * t) / (run || 1);
    }

    let best = -1;
    for (let t = minLag; t < maxLag; t++) {
      if (cmnd[t] < 0.16) {
        while (t + 1 < maxLag && cmnd[t + 1] < cmnd[t]) t++;
        best = t;
        break;
      }
    }
    if (best < 0) return -1;

    const a = cmnd[best - 1];
    const b = cmnd[best];
    const e = cmnd[best + 1];
    const den = a + e - 2 * b;
    const refined = best + (den ? (a - e) / (2 * den) : 0);
    return sr / refined;
  }

  _pollMic() {
    if (!this.micActive || !this.analyser) return;
    this.analyser.getFloatTimeDomainData(this.micBuf);
    let sum = 0;
    for (let i = 0; i < this.micBuf.length; i++) sum += this.micBuf[i] * this.micBuf[i];
    const rms = Math.sqrt(sum / this.micBuf.length);

    if (rms < 0.012) {
      this._silent = true;
      this._candPc = null;
      this._stableCount = 0;
      if (this.onPitch) this.onPitch({ freq: -1, rms });
      return;
    }

    const freq = this._yin(this.micBuf, this.micCtx.sampleRate);
    if (freq < 0) {
      this._candPc = null;
      this._stableCount = 0;
      if (this.onPitch) this.onPitch({ freq: -1, rms });
      return;
    }

    const midi = 69 + 12 * Math.log2(freq / 440);
    const nearest = Math.round(midi);
    const cents = (midi - nearest) * 100;
    const pc = ((nearest % 12) + 12) % 12;
    const noteName = PC_NAMES[pc];

    if (this.onPitch) {
      this.onPitch({ freq, midi: nearest, pc, noteName, cents, rms });
    }

    if (pc === this._candPc) {
      this._stableCount++;
    } else {
      this._candPc = pc;
      this._stableCount = 1;
    }

    // Déclenchement d'une note stable (3 frames ≈ 105 ms)
    if (this._stableCount === 3 && (this._silent || pc !== this._lastEmittedPc)) {
      this._lastEmittedPc = pc;
      this._silent = false;
      if (this.onNoteOnset) {
        this.onNoteOnset({ pc, noteName, midi: nearest, freq });
      }
    } else if (this._stableCount >= 3) {
      this._silent = false;
    }
  }
}
