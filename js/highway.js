import { HAND_COLORS, formatNoteName } from "./concertina.js";

// Rendu Canvas 60 FPS de la piste défilante façon Guitar Hero / Synthesia
export class HighwayView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.lookAheadBeats = 6;   // nombre de temps visibles au-dessus de la ligne de frappe
    this.pastBeats = 1.2;      // marge visible sous la ligne de frappe
    this.notation = "solfege";
    this.feedbacks = [];       // { text, color, bornAt }
    this.resize();
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(320, Math.floor(rect.height));
    this.width = w;
    this.height = h;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  addFeedback(text, color = "#4ade80") {
    this.feedbacks.push({ text, color, bornAt: performance.now() });
    if (this.feedbacks.length > 6) this.feedbacks.shift();
  }

  render(state) {
    const {
      songData,
      currentBeat,
      judgements,
      loopA,
      loopB,
      loopEnabled,
      countdownText,
      waitingNote,
      showFingers
    } = state;

    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    const topPad = 36;
    const hitY = Math.floor(H * 0.84);
    const usableH = hitY - topPad;
    const pxPerBeat = usableH / this.lookAheadBeats;

    ctx.clearRect(0, 0, W, H);

    // Fond dégradé sombre
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b1220");
    bg.addColorStop(1, "#111c33");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 8 couloirs : 0..3 Gauche, 4..7 Droite
    const marginX = 12;
    const gapCenter = 12;
    const halfW = (W - marginX * 2 - gapCenter) / 2;
    const laneW = halfW / 4;

    const laneX = (lane) =>
      lane < 4
        ? marginX + lane * laneW
        : marginX + halfW + gapCenter + (lane - 4) * laneW;

    // Dessin des couloirs
    for (let l = 0; l < 8; l++) {
      const x = laneX(l);
      const isLeft = l < 4;
      const col = (l % 4) + 1;
      const isNatural = col === 2 || col === 3;
      ctx.fillStyle = isLeft
        ? isNatural ? "rgba(56, 189, 248, 0.08)" : "rgba(56, 189, 248, 0.03)"
        : isNatural ? "rgba(251, 146, 60, 0.08)" : "rgba(251, 146, 60, 0.03)";
      ctx.fillRect(x + 1, topPad, laneW - 2, H - topPad);

      // Légende de colonne en haut
      ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
      ctx.font = "600 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(isNatural ? `C${col}` : "♯♭", x + laneW / 2, topPad - 6);
    }

    // En-têtes MAIN GAUCHE / MAIN DROITE
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = HAND_COLORS.L.main;
    ctx.fillText("◀ MAIN GAUCHE", marginX + halfW / 2, 16);
    ctx.fillStyle = HAND_COLORS.R.main;
    ctx.fillText("MAIN DROITE ▶", marginX + halfW + gapCenter + halfW / 2, 16);

    // Séparateur central
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2, topPad);
    ctx.lineTo(W / 2, H);
    ctx.stroke();

    // Zone de boucle A-B sur la piste
    if (songData && loopEnabled && loopB > loopA) {
      const yA = hitY - (loopA - currentBeat) * pxPerBeat;
      const yB = hitY - (loopB - currentBeat) * pxPerBeat;
      const topY = Math.max(topPad, Math.min(yA, yB));
      const botY = Math.min(H, Math.max(yA, yB));
      if (botY > topY) {
        ctx.fillStyle = "rgba(250, 204, 21, 0.07)";
        ctx.fillRect(marginX, topY, W - marginX * 2, botY - topY);
      }
    }

    // Lignes horizontales de temps & barres de mesure
    if (songData) {
      const minBeat = Math.floor(currentBeat - this.pastBeats);
      const maxBeat = Math.ceil(currentBeat + this.lookAheadBeats);
      for (let b = Math.max(0, minBeat); b <= maxBeat; b++) {
        const y = hitY - (b - currentBeat) * pxPerBeat;
        if (y < topPad || y > H) continue;
        ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(marginX, y);
        ctx.lineTo(W - marginX, y);
        ctx.stroke();
      }

      for (const bs of songData.barStarts) {
        const y = hitY - (bs.beat - currentBeat) * pxPerBeat;
        if (y < topPad || y > H) continue;
        ctx.strokeStyle = "rgba(226, 232, 240, 0.32)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(marginX, y);
        ctx.lineTo(W - marginX, y);
        ctx.stroke();

        ctx.fillStyle = "rgba(226, 232, 240, 0.55)";
        ctx.font = "600 10px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`M${bs.bar + 1}`, marginX + 4, y - 3);
      }
    }

    // Ligne de frappe (Hit Line)
    const hitGrad = ctx.createLinearGradient(marginX, 0, W - marginX, 0);
    hitGrad.addColorStop(0, HAND_COLORS.L.main);
    hitGrad.addColorStop(0.5, "#facc15");
    hitGrad.addColorStop(1, HAND_COLORS.R.main);
    ctx.strokeStyle = hitGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(marginX, hitY);
    ctx.lineTo(W - marginX, hitY);
    ctx.stroke();

    // Repères de réception sur la ligne de frappe
    for (let l = 0; l < 8; l++) {
      const cx = laneX(l) + laneW / 2;
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = l < 4 ? "rgba(56, 189, 248, 0.4)" : "rgba(251, 146, 60, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, hitY, Math.min(11, laneW * 0.28), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Pilules de notes défilantes
    if (songData) {
      for (const note of songData.notes) {
        if (note.endBeat < currentBeat - this.pastBeats) continue;
        if (note.startBeat > currentBeat + this.lookAheadBeats) break;

        const btn = note.info.btn;
        if (!btn) continue;

        const lane = note.info.lane;
        const x = laneX(lane) + 4;
        const w = laneW - 8;

        const yBottom = hitY - (note.startBeat - currentBeat) * pxPerBeat;
        const rawH = Math.max(24, note.beats * pxPerBeat - 4);
        const yTop = yBottom - rawH;

        const isActive = currentBeat >= note.startBeat && currentBeat <= note.endBeat;
        const isWaiting = waitingNote && waitingNote.idx === note.idx;
        const judge = judgements.get(note.idx);

        const pal = HAND_COLORS[btn.hand];
        let fill = btn.acc ? pal.acc : pal.main;
        if (judge === "hit") fill = "#22c55e";
        else if (judge === "miss") fill = "rgba(239, 68, 68, 0.5)";

        ctx.save();
        if (isActive || isWaiting) {
          ctx.shadowColor = isWaiting ? "#facc15" : fill;
          ctx.shadowBlur = 18;
        }

        // Corps arrondi de la note
        const r = Math.min(10, w / 2, rawH / 2);
        this._roundRect(ctx, x, yTop, w, rawH, r);
        ctx.fillStyle = fill;
        ctx.fill();

        // Bordure lumineuse si active ou en attente
        ctx.lineWidth = isActive || isWaiting ? 2.5 : 1;
        ctx.strokeStyle = isWaiting ? "#fef08a" : isActive ? "#ffffff" : "rgba(255,255,255,0.35)";
        ctx.stroke();

        // Étiquette note + doigt dans le bas de la pilule
        const label = formatNoteName(note.n, this.notation, false);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#0b1220";
        ctx.font = `800 ${Math.min(13, Math.max(10, w * 0.34))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const textY = Math.min(yBottom - 12, Math.max(yTop + 12, yBottom - 12));
        ctx.fillText(label, x + w / 2, textY);

        if (showFingers && rawH >= 38) {
          ctx.fillStyle = "rgba(11, 18, 32, 0.72)";
          ctx.font = "700 10px system-ui, sans-serif";
          ctx.fillText(`D${btn.finger}`, x + w / 2, yTop + 11);
        }

        // Halo d'impact sur la ligne de frappe quand active
        if (isActive) {
          ctx.beginPath();
          ctx.arc(x + w / 2, hitY, Math.min(16, laneW * 0.42), 0, Math.PI * 2);
          ctx.fillStyle = pal.glow;
          ctx.fill();
        }

        // Shout callout (ex. MAMAN !, BLUEY !)
        if (note.shout && yBottom > topPad && yBottom < H) {
          ctx.fillStyle = "#facc15";
          ctx.font = "800 14px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(note.shout, W / 2, yBottom - 18);
        }

        ctx.restore();
      }
    }

    // Retours visuels (Parfait ! / Bien)
    const now = performance.now();
    this.feedbacks = this.feedbacks.filter((f) => now - f.bornAt < 850);
    for (const f of this.feedbacks) {
      const age = (now - f.bornAt) / 850;
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = f.color;
      ctx.font = "800 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(f.text, W / 2, hitY - 28 - age * 36);
      ctx.restore();
    }

    // Bandeau Mode Attente
    if (waitingNote) {
      const btn = waitingNote.info.btn;
      const handTxt = btn.hand === "L" ? "Main Gauche" : "Main Droite";
      const noteTxt = formatNoteName(waitingNote.n, this.notation, false);
      ctx.save();
      ctx.fillStyle = "rgba(250, 204, 21, 0.16)";
      this._roundRect(ctx, W / 2 - 125, hitY + 14, 250, 28, 14);
      ctx.fill();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`Jouez : ${noteTxt} (${handTxt} · Doigt ${btn.finger})`, W / 2, hitY + 28);
      ctx.restore();
    }

    // Décompte 3 - 2 - 1
    if (countdownText) {
      ctx.save();
      ctx.fillStyle = "rgba(11, 18, 32, 0.65)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#facc15";
      ctx.font = "900 72px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(countdownText, W / 2, H / 2);
      ctx.restore();
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
