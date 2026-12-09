import { BUTTONS, HAND_COLORS, formatNoteName, noteInfo } from "./concertina.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs, parent, text) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

// Rendu SVG interactif des deux claviers hexagonaux 30 boutons (Jack Baryton)
export class HandsView {
  constructor(leftContainer, rightContainer, { onPress, onRelease } = {}) {
    this.leftContainer = leftContainer;
    this.rightContainer = rightContainer;
    this.onPress = onPress;
    this.onRelease = onRelease;
    this.notation = "solfege";
    this.showFingers = true;
    this.btnEls = new Map(); // id -> { group, circle, label, ring, fingerBadge, fingerText, btn }

    this._buildSide("L", leftContainer);
    this._buildSide("R", rightContainer);
  }

  _buildSide(hand, container) {
    container.innerHTML = "";
    const W = 280;
    const H = 310;
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "hex-svg" }, container);

    // Corps hexagonal fidèle à la concertina English
    const hexPts = "140,12 266,82 266,228 140,298 14,228 14,82";
    svgEl("polygon", {
      points: hexPts,
      class: `hex-body hex-${hand}`
    }, svg);
    svgEl("polygon", {
      points: "140,20 258,86 258,224 140,290 22,224 22,86",
      class: "hex-inner"
    }, svg);

    // Repères ergonomiques (Sangle de pouce & Repose-doigt)
    if (hand === "L") {
      // Repose-doigt à gauche, Sangle pouce à droite
      svgEl("rect", { x: 24, y: 158, width: 16, height: 64, rx: 5, class: "ergo-rest" }, svg);
      svgEl("text", {
        x: 32, y: 190, class: "ergo-txt",
        transform: "rotate(-90 32 190)"
      }, svg, "Auriculaire");

      svgEl("rect", { x: 218, y: 156, width: 38, height: 48, rx: 6, class: "ergo-strap" }, svg);
      svgEl("text", { x: 237, y: 183, class: "ergo-txt" }, svg, "Pouce");
    } else {
      // Sangle pouce à gauche, Repose-doigt à droite
      svgEl("rect", { x: 24, y: 156, width: 38, height: 48, rx: 6, class: "ergo-strap" }, svg);
      svgEl("text", { x: 43, y: 183, class: "ergo-txt" }, svg, "Pouce");

      svgEl("rect", { x: 240, y: 158, width: 16, height: 64, rx: 5, class: "ergo-rest" }, svg);
      svgEl("text", {
        x: 248, y: 190, class: "ergo-txt",
        transform: "rotate(90 248 190)"
      }, svg, "Auriculaire");
    }

    // Lignes subtiles de zones de doigts (1: Index, 2: Majeur, 3: Annulaire)
    const zones = [
      { y: 74, txt: "1" },
      { y: 148, txt: "2" },
      { y: 222, txt: "3" }
    ];
    for (const z of zones) {
      svgEl("text", {
        x: hand === "L" ? 140 : 140,
        y: z.y,
        class: "zone-hint"
      }, svg, "");
    }

    // Placement des 15 boutons de ce côté
    // Colonnes 1..4 centrées dans l'hexagone
    const colXs = hand === "L" ? [68, 108, 152, 192] : [88, 128, 172, 212];
    const rowY0 = 56;
    const rowStep = 24.5;

    const sideButtons = BUTTONS.filter((b) => b.hand === hand);
    for (const btn of sideButtons) {
      const cx = colXs[btn.col - 1];
      const cy = rowY0 + btn.row * rowStep;
      const g = svgEl("g", { class: `c-btn ${btn.acc ? "c-acc" : "c-nat"} hand-${hand}` }, svg);

      // Anneau d'approche (Approach Ring)
      const ring = svgEl("circle", {
        cx, cy, r: 16,
        class: "approach-ring",
        opacity: "0"
      }, g);

      // Halo de prévisualisation (prochaine note)
      const halo = svgEl("circle", {
        cx, cy, r: 19,
        class: "next-halo",
        opacity: "0"
      }, g);

      // Bouton physique
      const circle = svgEl("circle", {
        cx, cy, r: 14.5,
        class: "btn-disc"
      }, g);

      // Nom de la note
      const label = svgEl("text", {
        x: cx, y: cy + 4,
        class: "btn-label"
      }, g, formatNoteName(btn.note, this.notation, false));

      // Badge de doigt (affiché quand actif ou prochain)
      const fingerBadge = svgEl("circle", {
        cx: cx + 11, cy: cy - 11, r: 7.5,
        class: "finger-badge",
        opacity: "0"
      }, g);
      const fingerText = svgEl("text", {
        x: cx + 11, y: cy - 7.5,
        class: "finger-text",
        opacity: "0"
      }, g, String(btn.finger));

      // Interaction clic / tactile pour jouer la note librement
      const info = noteInfo(btn.note);
      const start = (ev) => {
        ev.preventDefault();
        g.classList.add("manual-press");
        if (this.onPress) this.onPress(btn, info);
      };
      const end = () => {
        if (!g.classList.contains("manual-press")) return;
        g.classList.remove("manual-press");
        if (this.onRelease) this.onRelease(btn, info);
      };
      g.addEventListener("pointerdown", start);
      g.addEventListener("pointerup", end);
      g.addEventListener("pointerleave", end);
      g.addEventListener("pointercancel", end);

      this.btnEls.set(btn.id, {
        group: g,
        circle,
        label,
        ring,
        halo,
        fingerBadge,
        fingerText,
        btn
      });
    }
  }

  setNotation(notation) {
    this.notation = notation;
    for (const item of this.btnEls.values()) {
      item.label.textContent = formatNoteName(item.btn.note, notation, false);
    }
  }

  setShowFingers(show) {
    this.showFingers = show;
  }

  // Met à jour les états visuels à 60 FPS
  update(songData, currentBeat, { waitingNote = null, micHeardPc = null } = {}) {
    const approachWindow = 2.5; // temps d'approche pour l'anneau rétrécissant

    // 1. Réinitialiser tous les boutons
    for (const item of this.btnEls.values()) {
      item.group.classList.remove("is-active", "is-waiting", "is-heard");
      item.ring.setAttribute("opacity", "0");
      item.halo.setAttribute("opacity", "0");
      item.fingerBadge.setAttribute("opacity", "0");
      item.fingerText.setAttribute("opacity", "0");
    }

    // Surlignage léger de la note entendue au micro
    if (micHeardPc !== null) {
      for (const item of this.btnEls.values()) {
        if (noteInfo(item.btn.note).pc === micHeardPc) {
          item.group.classList.add("is-heard");
        }
      }
    }

    if (!songData) return;

    let nextUpcoming = null;
    const approachMinDist = new Map(); // btn.id -> plus petite distance positive en temps

    for (const note of songData.notes) {
      const btn = note.info.btn;
      if (!btn) continue;

      // Note active en ce moment
      if (currentBeat >= note.startBeat && currentBeat <= note.endBeat) {
        const item = this.btnEls.get(btn.id);
        if (item) {
          item.group.classList.add("is-active");
          if (this.showFingers) {
            item.fingerBadge.setAttribute("opacity", "1");
            item.fingerText.setAttribute("opacity", "1");
          }
        }
      }

      // Notes à venir dans la fenêtre d'approche
      const dist = note.startBeat - currentBeat;
      if (dist > 0) {
        if (!nextUpcoming) nextUpcoming = note;
        if (dist <= approachWindow) {
          const prev = approachMinDist.get(btn.id);
          if (prev === undefined || dist < prev) {
            approachMinDist.set(btn.id, dist);
          }
        }
      }
    }

    // Dessiner les anneaux d'approche (Approach Rings)
    for (const [id, dist] of approachMinDist.entries()) {
      const item = this.btnEls.get(id);
      if (!item) continue;
      const ratio = dist / approachWindow; // 1 = loin, 0 = maintenant
      const r = 15 + ratio * 22;           // rétrécit de 37px -> 15px
      const opacity = Math.min(1, 0.25 + (1 - ratio) * 0.75);
      const color = HAND_COLORS[item.btn.hand].main;
      item.ring.setAttribute("r", r.toFixed(1));
      item.ring.setAttribute("stroke", color);
      item.ring.setAttribute("opacity", opacity.toFixed(2));
    }

    // Halo de prévisualisation sur la toute prochaine note
    if (nextUpcoming && nextUpcoming.info.btn) {
      const item = this.btnEls.get(nextUpcoming.info.btn.id);
      if (item && !item.group.classList.contains("is-active")) {
        item.halo.setAttribute("opacity", "0.95");
        if (this.showFingers) {
          item.fingerBadge.setAttribute("opacity", "0.85");
          item.fingerText.setAttribute("opacity", "0.85");
        }
      }
    }

    // Cible en Mode Attente
    if (waitingNote && waitingNote.info.btn) {
      const item = this.btnEls.get(waitingNote.info.btn.id);
      if (item) {
        item.group.classList.add("is-waiting");
        if (this.showFingers) {
          item.fingerBadge.setAttribute("opacity", "1");
          item.fingerText.setAttribute("opacity", "1");
        }
      }
    }
  }
}
