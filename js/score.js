import { BUTTONS, HAND_COLORS, formatNoteName } from "./concertina.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const FLAT_STEPS = { Bb: 4, Eb: 7, Ab: 3 };
const SHARP_STEPS = { "F#": 8 };

function el(tag, attrs, parent, text) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

// Vue partition SVG classique avec mini-diagrammes des boutons sous chaque note
export class ScoreView {
  constructor(container, { onSeekNote } = {}) {
    this.container = container;
    this.onSeekNote = onSeekNote;
    this.notation = "solfege";
    this.noteGroups = [];
    this.lastActiveIdx = -1;
  }

  render(songData, notation = this.notation) {
    this.notation = notation;
    this.container.innerHTML = "";
    this.noteGroups = [];
    this.lastActiveIdx = -1;

    const key = songData.meta.key || [];
    const ts = songData.meta.ts;

    for (const sys of songData.systems) {
      const top = 40;
      const gap = 12;
      const x0 = 20;
      const sp = 70;
      const H = 295;
      const xs = 110 + key.length * 14 + (ts ? 26 : 0);
      const nNotes = sys.bars.flat().length;
      const W = Math.max(880, xs + nNotes * sp + sys.bars.length * 18 + 50);

      const wrap = document.createElement("div");
      wrap.className = "score-sys";
      const svg = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, wrap);

      el("text", { x: x0, y: 16, "font-size": 13, fill: "#94a3b8" }, svg, sys.label);

      for (let i = 0; i < 5; i++) {
        el("line", { x1: x0, x2: W - 20, y1: top + i * gap, y2: top + i * gap, stroke: "#64748b" }, svg);
      }
      el("text", { x: x0 + 2, y: top + gap * 4 + 8, "font-size": 56, fill: "#e2e8f0" }, svg, "𝄞");
      el("text", { x: x0 + 20, y: top + gap * 4 + 22, "font-size": 13, "font-weight": 700, fill: "#e2e8f0" }, svg, "8");

      key.forEach((k, idx) => {
        const isSharp = k.includes("#");
        const step = isSharp ? SHARP_STEPS[k] : FLAT_STEPS[k];
        if (step !== undefined) {
          el("text", {
            x: x0 + 52 + idx * 13,
            y: top + gap * 4 - (step * gap) / 2 + 5,
            "font-size": 21,
            fill: "#e2e8f0"
          }, svg, isSharp ? "♯" : "♭");
        }
      });

      if (ts) {
        const tx = x0 + 56 + key.length * 13 + 8;
        el("text", { x: tx, y: top + gap * 2 - 1, "font-size": 21, "font-weight": 800, "text-anchor": "middle", fill: "#e2e8f0" }, svg, ts[0]);
        el("text", { x: tx, y: top + gap * 4 - 1, "font-size": 21, "font-weight": 800, "text-anchor": "middle", fill: "#e2e8f0" }, svg, ts[1]);
      }

      el("line", { x1: W - 20, x2: W - 20, y1: top, y2: top + gap * 4, stroke: "#cbd5e1", "stroke-width": 2.5 }, svg);

      let i = 0;
      sys.bars.forEach((bar, bi) => {
        bar.forEach((o) => {
          const inf = o.info;
          const btn = inf.btn;
          const handColor = btn ? HAND_COLORS[btn.hand].main : "#e2e8f0";
          const g = el("g", { class: "score-note", style: "cursor:pointer" }, svg);
          const x = xs + i * sp + bi * 18;
          const y = top + gap * 4 - (inf.step * gap) / 2;

          el("rect", { class: "score-hl", x: x - sp / 2 + 4, y: 4, width: sp - 8, height: H - 8, rx: 8, fill: "none" }, g);

          // Lignes supplémentaires
          for (let st = 10; st <= inf.step; st += 2) {
            const ly = top + gap * 4 - (st * gap) / 2;
            el("line", { x1: x - 12, x2: x + 12, y1: ly, y2: ly, stroke: "#64748b" }, g);
          }
          for (let st = -2; st >= inf.step; st -= 2) {
            const ly = top + gap * 4 - (st * gap) / 2;
            el("line", { x1: x - 12, x2: x + 12, y1: ly, y2: ly, stroke: "#64748b" }, g);
          }

          // Altération accidentelle
          const pcName = inf.letter + inf.accChar;
          if (inf.accChar && !key.includes(pcName)) {
            el("text", {
              x: x - 18, y: y + 6, "font-size": 19, fill: "#f8fafc", "text-anchor": "middle"
            }, g, inf.accChar === "b" ? "♭" : "♯");
          }

          const hollow = o.beats >= 2;
          el("ellipse", {
            class: "head", cx: x, cy: y, rx: 7, ry: 5,
            transform: `rotate(-20 ${x} ${y})`,
            fill: hollow ? "#0f172a" : handColor,
            stroke: handColor, "stroke-width": 2
          }, g);

          const down = inf.step >= 4;
          const sx = down ? x - 6.5 : x + 6.5;
          const ey = down ? y + 28 : y - 28;
          el("line", { class: "stem", x1: sx, x2: sx, y1: y, y2: ey, stroke: handColor, "stroke-width": 1.6 }, g);

          if (o.beats < 1) {
            el("path", {
              class: "stem",
              d: down ? `M${sx} ${ey} q8 -6 4 -14` : `M${sx} ${ey} q8 6 4 14`,
              fill: "none", stroke: handColor, "stroke-width": 1.6
            }, g);
          }
          if (o.beats === 1.5 || o.beats === 3) {
            el("circle", { cx: x + 13, cy: y + 1, r: 1.8, fill: handColor }, g);
          }
          if (o.after) {
            el("text", { x: x + sp * 0.54, y: top + gap * 2 + 6, "font-size": 19, fill: "#94a3b8", "text-anchor": "middle" }, g, o.after >= 2 ? "𝄼" : "𝄽");
          }

          el("text", {
            x, y: top + gap * 4 + 32, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "#f1f5f9"
          }, g, formatNoteName(o.n, this.notation, false));

          if (btn) this._drawMiniButtons(g, x, top + gap * 4 + 44, btn);

          if (o.shout) {
            el("text", { x: x + sp / 2, y: top - 8, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#facc15" }, g, o.shout);
          }

          g.addEventListener("click", () => {
            if (this.onSeekNote) this.onSeekNote(o);
          });

          this.noteGroups.push(g);
          i++;
        });

        if (bi < sys.bars.length - 1) {
          const bx = xs + i * sp + bi * 18 - sp / 2 + 9;
          el("line", { x1: bx, x2: bx, y1: top, y2: top + gap * 4, stroke: "#94a3b8", "stroke-width": 1.4 }, svg);
        }
      });

      this.container.appendChild(wrap);
    }
  }

  _drawMiniButtons(g, cx, y0, targetBtn) {
    const cw = 7;
    const rh = 5.2;
    [["L", -1], ["R", 1]].forEach(([hand, sgn]) => {
      const ox = sgn < 0 ? cx - 4 * cw - 4 : cx + 4;
      el("text", { x: ox + 2 * cw, y: y0 - 3, "text-anchor": "middle", "font-size": 9, fill: "#94a3b8" }, g, hand === "L" ? "G" : "D");
      for (const b of BUTTONS) {
        if (b.hand !== hand) continue;
        const on = b.id === targetBtn.id;
        el("circle", {
          cx: ox + (b.col - 0.5) * cw,
          cy: y0 + (b.row + 0.5) * rh + 2,
          r: on ? 3.5 : 1.7,
          fill: on ? HAND_COLORS[hand].main : "#334155"
        }, g);
      }
    });
    el("text", { x: cx, y: y0 + 9 * rh + 20, "text-anchor": "middle", "font-size": 10.5, fill: HAND_COLORS[targetBtn.hand].main }, g,
      `${targetBtn.hand === "L" ? "Gauche" : "Droite"} · D${targetBtn.finger}`);
    el("text", { x: cx, y: y0 + 9 * rh + 33, "text-anchor": "middle", "font-size": 9.5, fill: "#94a3b8" }, g,
      `col ${targetBtn.col} · rang ${targetBtn.row + 1}`);
  }

  highlight(activeIdx, judgements) {
    if (activeIdx === this.lastActiveIdx && judgements.size === 0) return;
    this.lastActiveIdx = activeIdx;
    this.noteGroups.forEach((g, idx) => {
      g.classList.toggle("is-cur", idx === activeIdx);
      g.classList.toggle("is-hit", judgements.get(idx) === "hit");
    });
    if (activeIdx >= 0 && this.noteGroups[activeIdx]) {
      this.noteGroups[activeIdx].scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    }
  }
}
