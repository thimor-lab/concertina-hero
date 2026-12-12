import { SONGS, parseSong } from "./songs.js";
import { AudioEngine } from "./audio.js";
import { HighwayView } from "./highway.js";
import { HandsView } from "./hands.js";
import { ScoreView } from "./score.js";
import { formatNoteName } from "./concertina.js";

const $ = (id) => document.getElementById(id);

class ConcertinaApp {
  constructor() {
    this.audio = new AudioEngine();
    this.highway = new HighwayView($("highwayCanvas"));
    this.hands = new HandsView($("hexLeft"), $("hexRight"), {
      onPress: (btn, info) => this._onManualButtonPress(btn, info),
      onRelease: (btn) => this.audio.stopHold(btn.id)
    });
    this.score = new ScoreView($("scoreContainer"), {
      onSeekNote: (note) => this.seekToBeat(note.startBeat)
    });

    // État principal
    this.songKey = "bluey";
    this.songData = null;
    this.viewTab = "learn";      // 'learn' | 'score'
    this.playMode = "rhythm";    // 'rhythm' | 'wait'
    this.notation = localStorage.getItem("ch_notation") || "solfege"; // 'solfege' | 'english'
    this.showFingers = true;
    this.speedPct = 100;
    this.metronomeOn = false;
    this.countdownOn = true;

    // Lecture temporelle
    this.playing = false;
    this.currentBeat = 0;
    this.lastFrameTime = 0;
    this.countdownRemaining = 0;
    this.countdownText = "";
    this.triggeredNotes = new Set();
    this.lastMetroBeat = -1;

    // Mode Attente & Scoring Micro
    this.waitingNote = null;
    this.judgements = new Map(); // note.idx -> 'hit' | 'miss'
    this.hits = 0;
    this.attempts = 0;
    this.streak = 0;
    this.micHeardPc = null;

    // Boucle A-B
    this.loopEnabled = false;
    this.loopStartBar = 0;
    this.loopEndBar = 1;

    // Empêcher la mise en veille (Screen Wake Lock API)
    this.wakeEnabled = true;
    this.wakeLock = null;

    this._populateSongSelect();
    this._bindEvents();
    this._bindMicCallbacks();
    this.loadSong("bluey");
    this._applyNotation();
    this._updateWakeLock();
    this._loop(performance.now());
  }

  _populateSongSelect() {
    const sel = $("songSelect");
    sel.innerHTML = "";
    const groups = { Exercices: [], Zelda: [], Morceaux: [] };
    for (const [key, meta] of Object.entries(SONGS)) {
      (groups[meta.category] || groups.Morceaux).push([key, meta]);
    }
    for (const [cat, items] of Object.entries(groups)) {
      const og = document.createElement("optgroup");
      og.label = cat;
      for (const [key, meta] of items) {
        const opt = document.createElement("option");
        opt.value = key;
        opt.textContent = `${meta.title} (${meta.difficulty})`;
        og.appendChild(opt);
      }
      sel.appendChild(og);
    }
  }

  _bindEvents() {
    $("songSelect").addEventListener("change", (e) => this.loadSong(e.target.value));

    // Onglets Vue Apprentissage / Partition
    $("tabLearn").addEventListener("click", () => this.setViewTab("learn"));
    $("tabScore").addEventListener("click", () => this.setViewTab("score"));

    // Mode Rythme / Mode Attente
    $("modeRhythm").addEventListener("click", () => this.setPlayMode("rhythm"));
    $("modeWait").addEventListener("click", () => this.setPlayMode("wait"));

    // Contrôles transport
    $("btnPlay").addEventListener("click", () => this.togglePlay());
    $("btnRestart").addEventListener("click", () => this.restart());

    // Vitesse (%)
    $("speedRange").addEventListener("input", (e) => {
      this.speedPct = parseInt(e.target.value, 10);
      this._updateTempoDisplay();
    });

    // Options
    $("chkSound").addEventListener("change", (e) => {
      this.audio.muted = !e.target.checked;
    });
    $("chkMetro").addEventListener("change", (e) => {
      this.metronomeOn = e.target.checked;
    });
    $("chkFingers").addEventListener("change", (e) => {
      this.showFingers = e.target.checked;
      this.hands.setShowFingers(this.showFingers);
    });
    $("chkWake").addEventListener("change", (e) => {
      this.wakeEnabled = e.target.checked;
      this._updateWakeLock();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        this._updateWakeLock();
      }
    });
    $("btnNotation").addEventListener("click", () => {
      this.notation = this.notation === "solfege" ? "english" : "solfege";
      localStorage.setItem("ch_notation", this.notation);
      this._applyNotation();
    });

    // Boucle A-B
    $("btnLoop").addEventListener("click", () => {
      this.loopEnabled = !this.loopEnabled;
      $("btnLoop").classList.toggle("active", this.loopEnabled);
      $("loopControls").classList.toggle("hidden", !this.loopEnabled);
      if (this.loopEnabled) {
        const { startBeat } = this._getLoopBeats();
        if (this.currentBeat < startBeat) this.seekToBeat(startBeat);
      }
    });
    $("loopA").addEventListener("change", (e) => {
      this.loopStartBar = parseInt(e.target.value, 10);
      if (this.loopEndBar < this.loopStartBar) {
        this.loopEndBar = this.loopStartBar;
        $("loopB").value = String(this.loopEndBar);
      }
    });
    $("loopB").addEventListener("change", (e) => {
      this.loopEndBar = parseInt(e.target.value, 10);
      if (this.loopEndBar < this.loopStartBar) {
        this.loopStartBar = this.loopEndBar;
        $("loopA").value = String(this.loopStartBar);
      }
    });

    // Micro
    $("btnMic").addEventListener("click", () => this.toggleMic());

    // Barre de progression interactive
    $("progressRange").addEventListener("input", (e) => {
      const beat = parseFloat(e.target.value);
      this.seekToBeat(beat);
    });

    // Raccourcis clavier
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        this.togglePlay();
      } else if (e.key === "r" || e.key === "R") {
        this.restart();
      }
    });

    window.addEventListener("resize", () => this.highway.resize());
  }

  _bindMicCallbacks() {
    this.audio.onPitch = (data) => {
      if (!data || data.freq < 0) {
        this.micHeardPc = null;
        $("micHeard").textContent = "–";
        $("micHz").textContent = "";
        return;
      }
      this.micHeardPc = data.pc;
      $("micHeard").textContent = formatNoteName(data.noteName + "4", this.notation, false);
      $("micHz").textContent = `${Math.round(data.freq)} Hz`;
      const offset = Math.max(-50, Math.min(50, data.cents)) * 1.1;
      $("tunerNeedle").style.left = `calc(50% + ${offset}px)`;
    };

    this.audio.onNoteOnset = (ev) => {
      this._handlePlayedPitch(ev.pc, true);
    };
  }

  _onManualButtonPress(btn, info) {
    this.audio.startHold(btn.id, info.freq);
    // Permet aussi de valider une note en Mode Attente en cliquant sur le bouton !
    this._handlePlayedPitch(info.pc, false);
  }

  _handlePlayedPitch(pc, fromMic) {
    if (!this.songData) return;

    // 1. Mode Attente : si on attend une note précise, on la valide !
    if (this.playMode === "wait" && this.waitingNote) {
      if (this.waitingNote.info.pc === pc) {
        this.judgements.set(this.waitingNote.idx, "hit");
        this.hits++;
        this.attempts++;
        this.streak++;
        this.highway.addFeedback("Parfait !", "#4ade80");
        this.triggeredNotes.add(this.waitingNote.idx);
        // Avance légèrement après le début de la note pour débloquer
        this.currentBeat = this.waitingNote.startBeat + 0.02;
        this.waitingNote = null;
        this._updateScoreHUD();
      } else if (fromMic) {
        this.highway.addFeedback("Autre note", "#f87171");
      }
      return;
    }

    // 2. Mode Rythme avec micro actif : évalue la précision temporelle
    if (this.playMode === "rhythm" && this.playing && fromMic) {
      let best = null;
      let bestDist = 0.7; // fenêtre de tolérance en temps
      for (const note of this.songData.notes) {
        if (this.judgements.has(note.idx)) continue;
        const dist = Math.abs(note.startBeat - this.currentBeat);
        if (dist < bestDist && note.info.pc === pc) {
          bestDist = dist;
          best = note;
        }
      }
      if (best) {
        this.judgements.set(best.idx, "hit");
        this.hits++;
        this.attempts++;
        this.streak++;
        const perfect = bestDist <= 0.25;
        this.highway.addFeedback(perfect ? "Parfait !" : "Bien !", perfect ? "#4ade80" : "#facc15");
        this._updateScoreHUD();
      }
    }
  }

  loadSong(key) {
    this.stop();
    this.songKey = key;
    this.songData = parseSong(key);
    this.currentBeat = 0;
    this.waitingNote = null;
    this.judgements.clear();
    this.triggeredNotes.clear();
    this.hits = 0;
    this.attempts = 0;
    this.streak = 0;

    $("songSelect").value = key;
    $("songDesc").textContent = this.songData.meta.description || "";
    $("progressRange").max = String(this.songData.totalBeats);
    $("progressRange").value = "0";

    // Remplir les sélecteurs de boucle A-B
    const loopA = $("loopA");
    const loopB = $("loopB");
    loopA.innerHTML = "";
    loopB.innerHTML = "";
    for (let i = 0; i < this.songData.totalBars; i++) {
      const o1 = new Option(`M${i + 1}`, String(i));
      const o2 = new Option(`M${i + 1}`, String(i));
      loopA.add(o1);
      loopB.add(o2);
    }
    this.loopStartBar = 0;
    this.loopEndBar = Math.min(3, this.songData.totalBars - 1);
    loopA.value = String(this.loopStartBar);
    loopB.value = String(this.loopEndBar);

    this._updateTempoDisplay();
    this._updateScoreHUD();
    this.score.render(this.songData, this.notation);
    this.highway.resize();
  }

  setViewTab(tab) {
    this.viewTab = tab;
    $("tabLearn").classList.toggle("active", tab === "learn");
    $("tabScore").classList.toggle("active", tab === "score");
    $("learnStage").classList.toggle("hidden", tab !== "learn");
    $("scoreStage").classList.toggle("hidden", tab !== "score");
    if (tab === "learn") {
      requestAnimationFrame(() => this.highway.resize());
    }
  }

  setPlayMode(mode) {
    this.playMode = mode;
    $("modeRhythm").classList.toggle("active", mode === "rhythm");
    $("modeWait").classList.toggle("active", mode === "wait");
    this.waitingNote = null;
    if (mode === "wait") {
      $("modeHint").textContent = "Mode Attente : le défilement se met en pause sur chaque note jusqu'à ce que vous la jouiez (au micro ou en cliquant sur le bouton).";
    } else {
      $("modeHint").textContent = "Mode Rythme : les notes défilent en continu vers la ligne de frappe. Activez le micro pour obtenir votre score !";
    }
  }

  _applyNotation() {
    $("btnNotation").textContent = this.notation === "solfege" ? "Do Ré Mi" : "C D E";
    this.highway.notation = this.notation;
    this.hands.setNotation(this.notation);
    if (this.songData) this.score.render(this.songData, this.notation);
  }

  _effectiveBpm() {
    if (!this.songData) return 100;
    return Math.round((this.songData.meta.tempo * this.speedPct) / 100);
  }

  _updateTempoDisplay() {
    $("speedVal").textContent = `${this.speedPct}% (${this._effectiveBpm()} BPM)`;
  }

  _getLoopBeats() {
    const starts = this.songData.barStarts;
    const startBeat = starts[this.loopStartBar] ? starts[this.loopStartBar].beat : 0;
    const endBeat =
      this.loopEndBar + 1 < starts.length
        ? starts[this.loopEndBar + 1].beat
        : this.songData.totalBeats;
    return { startBeat, endBeat };
  }

  togglePlay() {
    if (this.playing) {
      this.pause();
    } else {
      this.play();
    }
  }

  play() {
    this.audio.ensureCtx();
    if (this.currentBeat >= this.songData.totalBeats - 0.05) {
      this.restart();
    }
    this.playing = true;
    this._updateWakeLock();
    this.lastFrameTime = performance.now();
    this.lastMetroBeat = Math.floor(this.currentBeat) - 1;
    $("btnPlay").textContent = "⏸ Pause";
    $("btnPlay").classList.add("playing");

    // Décompte 3-2-1 en mode Rythme si on part du début
    if (this.playMode === "rhythm" && this.countdownOn && this.currentBeat < 0.05) {
      this.countdownRemaining = 3;
      this.countdownText = "3";
      this.audio.playClick(true);
    } else {
      this.countdownRemaining = 0;
      this.countdownText = "";
    }
  }

  pause() {
    this.playing = false;
    this.countdownRemaining = 0;
    this.countdownText = "";
    $("btnPlay").textContent = "▶ Reprendre";
    $("btnPlay").classList.remove("playing");
    this._updateWakeLock();
  }

  stop() {
    this.playing = false;
    this.countdownRemaining = 0;
    this.countdownText = "";
    this.waitingNote = null;
    $("btnPlay").textContent = "▶ Jouer";
    $("btnPlay").classList.remove("playing");
    this._updateWakeLock();
  }

  restart() {
    const startBeat = this.loopEnabled ? this._getLoopBeats().startBeat : 0;
    this.seekToBeat(startBeat);
    this.judgements.clear();
    this.hits = 0;
    this.attempts = 0;
    this.streak = 0;
    this._updateScoreHUD();
  }

  seekToBeat(beat) {
    this.currentBeat = Math.max(0, Math.min(this.songData.totalBeats, beat));
    this.waitingNote = null;
    this.triggeredNotes.clear();
    for (const n of this.songData.notes) {
      if (n.startBeat < this.currentBeat - 0.02) this.triggeredNotes.add(n.idx);
    }
    this.lastMetroBeat = Math.floor(this.currentBeat);
    $("progressRange").value = String(this.currentBeat);
  }

  async toggleMic() {
    if (this.audio.micActive) {
      this.audio.stopMic();
      $("btnMic").textContent = "🎤 Micro";
      $("btnMic").classList.remove("active");
      $("micPanel").classList.add("hidden");
      this._updateWakeLock();
      return;
    }
    try {
      await this.audio.startMic();
      $("btnMic").textContent = "⏹ Micro actif";
      $("btnMic").classList.add("active");
      $("micPanel").classList.remove("hidden");
      // Coupe le synthé en mode micro pour éviter l'auto-écoute
      $("chkSound").checked = false;
      this.audio.muted = true;
      this._updateWakeLock();
    } catch (err) {
      alert(err.message);
    }
  }

  async _updateWakeLock() {
    const label = $("wakeLabel");
    if (!("wakeLock" in navigator)) {
      if (label) label.textContent = "☀️ Écran actif (non supporté)";
      return;
    }

    const shouldKeepAwake = this.wakeEnabled;
    // Quand la case « Écran actif » est cochée, on empêche la veille tant que la page est visible
    if (shouldKeepAwake && document.visibilityState === "visible") {
      if (!this.wakeLock) {
        try {
          this.wakeLock = await navigator.wakeLock.request("screen");
          this.wakeLock.addEventListener("release", () => {
            this.wakeLock = null;
            if (label && !this.wakeEnabled) label.textContent = "☀️ Écran actif";
          });
          if (label) label.textContent = "☀️ Veille bloquée";
        } catch (_e) {
          // Peut échouer si appelé avant interaction ou économiseur de batterie actif
          if (label) label.textContent = "☀️ Écran actif";
        }
      }
    } else if (this.wakeLock) {
      try {
        await this.wakeLock.release();
      } catch (_e) {}
      this.wakeLock = null;
      if (label) label.textContent = "☀️ Écran actif";
    } else if (label) {
      label.textContent = "☀️ Écran actif";
    }
  }

  _updateScoreHUD() {
    const acc = this.attempts > 0 ? Math.round((this.hits / this.attempts) * 100) : 100;
    $("hudScore").textContent = `${this.hits}/${this.attempts} (${acc}%)`;
    $("hudStreak").textContent = `🔥 ${this.streak}`;
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.playing && this.songData) {
      const beatsPerSec = this._effectiveBpm() / 60;

      // Gestion du décompte 3 - 2 - 1
      if (this.countdownRemaining > 0) {
        const prevCeil = Math.ceil(this.countdownRemaining);
        this.countdownRemaining -= dt * beatsPerSec;
        const newCeil = Math.ceil(this.countdownRemaining);
        if (newCeil > 0 && newCeil !== prevCeil) {
          this.countdownText = String(newCeil);
          this.audio.playClick(newCeil === 1);
        }
        if (this.countdownRemaining <= 0) {
          this.countdownRemaining = 0;
          this.countdownText = "";
        }
      } else if (!this.waitingNote) {
        const prevBeat = this.currentBeat;
        const nextBeat = prevBeat + dt * beatsPerSec;

        // Métronome sur les temps entiers
        if (this.metronomeOn) {
          const curInt = Math.floor(nextBeat);
          if (curInt > this.lastMetroBeat) {
            this.lastMetroBeat = curInt;
            const bpb = (this.songData.meta.ts && this.songData.meta.ts[0]) || 4;
            this.audio.playClick(curInt % bpb === 0);
          }
        }

        // Mode Attente : vérifier si on atteint la prochaine note non jouée
        if (this.playMode === "wait") {
          const toWait = this.songData.notes.find(
            (n) => !this.triggeredNotes.has(n.idx) && n.startBeat <= nextBeat + 0.01
          );
          if (toWait) {
            this.currentBeat = toWait.startBeat;
            this.waitingNote = toWait;
          } else {
            this.currentBeat = nextBeat;
          }
        } else {
          // Mode Rythme continu
          this.currentBeat = nextBeat;
          for (const n of this.songData.notes) {
            if (!this.triggeredNotes.has(n.idx) && n.startBeat <= this.currentBeat) {
              this.triggeredNotes.add(n.idx);
              const durSec = (n.beats / beatsPerSec) * 0.92;
              this.audio.playNote(n.info.freq, durSec);
            }
            // Marquer comme manquée si micro actif et passée de > 0.7 temps
            if (
              this.audio.micActive &&
              !this.judgements.has(n.idx) &&
              this.currentBeat - n.startBeat > 0.7
            ) {
              this.judgements.set(n.idx, "miss");
              this.attempts++;
              this.streak = 0;
              this._updateScoreHUD();
            }
          }
        }

        // Gestion de la boucle A-B ou fin de morceau
        if (this.loopEnabled) {
          const { startBeat, endBeat } = this._getLoopBeats();
          if (this.currentBeat >= endBeat) {
            this.seekToBeat(startBeat);
            for (const n of this.songData.notes) {
              if (n.startBeat >= startBeat && n.startBeat < endBeat) {
                this.judgements.delete(n.idx);
              }
            }
          }
        } else if (this.currentBeat >= this.songData.totalBeats + 0.5) {
          this.stop();
          this.currentBeat = this.songData.totalBeats;
        }

        $("progressRange").value = String(this.currentBeat);
      }
    }

    // Rendu synchronisé à 60 FPS
    if (this.songData) {
      const { startBeat: loopA, endBeat: loopB } = this._getLoopBeats();

      if (this.viewTab === "learn") {
        this.highway.render({
          songData: this.songData,
          currentBeat: this.currentBeat,
          judgements: this.judgements,
          loopA,
          loopB,
          loopEnabled: this.loopEnabled,
          countdownText: this.countdownText,
          waitingNote: this.waitingNote,
          showFingers: this.showFingers
        });
        this.hands.update(this.songData, this.currentBeat, {
          waitingNote: this.waitingNote,
          micHeardPc: this.micHeardPc
        });
      } else {
        // Surlignage dans la vue partition
        let activeIdx = -1;
        for (const n of this.songData.notes) {
          if (this.currentBeat >= n.startBeat && this.currentBeat <= n.endBeat + 0.05) {
            activeIdx = n.idx;
            break;
          }
        }
        if (this.waitingNote) activeIdx = this.waitingNote.idx;
        this.score.highlight(activeIdx, this.judgements);
      }

      // Affichage mesure courante
      let curBar = 1;
      for (const bs of this.songData.barStarts) {
        if (this.currentBeat >= bs.beat - 0.01) curBar = bs.bar + 1;
      }
      $("barIndicator").textContent = `Mesure ${curBar} / ${this.songData.totalBars}`;
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.__app = new ConcertinaApp();
});
