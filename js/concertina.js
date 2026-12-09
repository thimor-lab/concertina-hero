// Modèle complet de la Concertina Connection « Jack » English Baritone 30 boutons (G2–C5)
// Hauteur ÉCRITE : G3–C6 (sonne une octave plus bas : G2–C5)

export const SOUND_FACTOR = 0.5; // Baryton : une octave sous la hauteur écrite

const LETTER_IDX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const SEMITONE_OFF = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SOLFEGE = { C: "Do", D: "Ré", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };

// Liste canonique des 30 boutons physiques d'après les schémas Liberty Bellows (Jack & Jackie)
// hand: 'L' | 'R', col: 1..4 (gauche->droite sur le dessin), row: 0..8 (haut->bas)
// finger: 1 = Index (haut), 2 = Majeur (milieu), 3 = Annulaire (bas)
export const BUTTONS = [
  // --- MAIN GAUCHE (15 boutons) ---
  // Col 1 (extérieure gauche, côté repose-doigt - altérations)
  { id: "L1-2", note: "F#5", aliases: ["Gb5"], hand: "L", col: 1, row: 2, acc: true, finger: 1 },
  { id: "L1-4", note: "Bb4", aliases: ["A#4"], hand: "L", col: 1, row: 4, acc: true, finger: 2 },
  { id: "L1-6", note: "Eb4", aliases: ["D#4"], hand: "L", col: 1, row: 6, acc: true, finger: 3 },
  // Col 2 (naturelles)
  { id: "L2-0", note: "C6",  aliases: [],      hand: "L", col: 2, row: 0, acc: false, finger: 1 },
  { id: "L2-2", note: "F5",  aliases: [],      hand: "L", col: 2, row: 2, acc: false, finger: 1 },
  { id: "L2-4", note: "B4",  aliases: [],      hand: "L", col: 2, row: 4, acc: false, finger: 2 },
  { id: "L2-6", note: "E4",  aliases: [],      hand: "L", col: 2, row: 6, acc: false, finger: 3 },
  { id: "L2-8", note: "A3",  aliases: [],      hand: "L", col: 2, row: 8, acc: false, finger: 3 },
  // Col 3 (naturelles)
  { id: "L3-1", note: "A5",  aliases: [],      hand: "L", col: 3, row: 1, acc: false, finger: 1 },
  { id: "L3-3", note: "D5",  aliases: [],      hand: "L", col: 3, row: 3, acc: false, finger: 2 },
  { id: "L3-5", note: "G4",  aliases: [],      hand: "L", col: 3, row: 5, acc: false, finger: 2 },
  { id: "L3-7", note: "C4",  aliases: [],      hand: "L", col: 3, row: 7, acc: false, finger: 3 },
  // Col 4 (intérieure droite, côté sangle pouce - altérations)
  { id: "L4-1", note: "Ab5", aliases: ["G#5"], hand: "L", col: 4, row: 1, acc: true, finger: 1 },
  { id: "L4-5", note: "Ab4", aliases: ["G#4"], hand: "L", col: 4, row: 5, acc: true, finger: 2 },
  { id: "L4-7", note: "C#4", aliases: ["Db4"], hand: "L", col: 4, row: 7, acc: true, finger: 3 },

  // --- MAIN DROITE (15 boutons) ---
  // Col 1 (intérieure gauche, côté sangle pouce - altérations)
  { id: "R1-0", note: "Bb5", aliases: ["A#5"], hand: "R", col: 1, row: 0, acc: true, finger: 1 },
  { id: "R1-2", note: "Eb5", aliases: ["D#5"], hand: "R", col: 1, row: 2, acc: true, finger: 1 },
  { id: "R1-8", note: "G#3", aliases: ["Ab3"], hand: "R", col: 1, row: 8, acc: true, finger: 3 },
  // Col 2 (naturelles)
  { id: "R2-0", note: "B5",  aliases: [],      hand: "R", col: 2, row: 0, acc: false, finger: 1 },
  { id: "R2-2", note: "E5",  aliases: [],      hand: "R", col: 2, row: 2, acc: false, finger: 1 },
  { id: "R2-4", note: "A4",  aliases: [],      hand: "R", col: 2, row: 4, acc: false, finger: 2 },
  { id: "R2-6", note: "D4",  aliases: [],      hand: "R", col: 2, row: 6, acc: false, finger: 3 },
  { id: "R2-8", note: "G3",  aliases: [],      hand: "R", col: 2, row: 8, acc: false, finger: 3 },
  // Col 3 (naturelles)
  { id: "R3-1", note: "G5",  aliases: [],      hand: "R", col: 3, row: 1, acc: false, finger: 1 },
  { id: "R3-3", note: "C5",  aliases: [],      hand: "R", col: 3, row: 3, acc: false, finger: 2 },
  { id: "R3-5", note: "F4",  aliases: [],      hand: "R", col: 3, row: 5, acc: false, finger: 2 },
  { id: "R3-7", note: "B3",  aliases: [],      hand: "R", col: 3, row: 7, acc: false, finger: 3 },
  // Col 4 (extérieure droite, côté repose-doigt - altérations)
  { id: "R4-3", note: "C#5", aliases: ["Db5"], hand: "R", col: 4, row: 3, acc: true, finger: 2 },
  { id: "R4-5", note: "F#4", aliases: ["Gb4"], hand: "R", col: 4, row: 5, acc: true, finger: 2 },
  { id: "R4-7", note: "Bb3", aliases: ["A#3"], hand: "R", col: 4, row: 7, acc: true, finger: 3 }
];

// Index par nom de note (incluant les enharmoniques)
export const BUTTON_BY_NOTE = {};
for (const b of BUTTONS) {
  BUTTON_BY_NOTE[b.note] = b;
  for (const al of b.aliases) BUTTON_BY_NOTE[al] = b;
}

// Indice de couloir Guitar Hero (0..7) : 0..3 = Main Gauche col 1..4, 4..7 = Main Droite col 1..4
export function buttonLane(btn) {
  return (btn.hand === "L" ? 0 : 4) + (btn.col - 1);
}

export function noteInfo(noteName) {
  const letter = noteName[0];
  const accChar = noteName[1] === "b" || noteName[1] === "#" ? noteName[1] : "";
  const acc = accChar === "b" ? -1 : accChar === "#" ? 1 : 0;
  const oct = parseInt(noteName.slice(-1), 10);
  const midiWritten = 12 * (oct + 1) + SEMITONE_OFF[letter] + acc;
  const midiSounding = midiWritten - 12;
  const freq = 440 * Math.pow(2, (midiWritten - 69) / 12) * SOUND_FACTOR;
  const step = oct * 7 + LETTER_IDX[letter] - (4 * 7 + 2); // 0 = E4 (ligne du bas)
  const btn = BUTTON_BY_NOTE[noteName];
  const pc = ((midiWritten % 12) + 12) % 12;
  return {
    name: noteName,
    letter,
    accChar,
    oct,
    midiWritten,
    midiSounding,
    pc,
    freq,
    step,
    btn,
    lane: btn ? buttonLane(btn) : 0
  };
}

export function formatNoteName(noteName, notation = "solfege", withOctave = false) {
  const letter = noteName[0];
  const accChar = noteName[1] === "b" ? "♭" : noteName[1] === "#" ? "♯" : "";
  const oct = noteName.slice(-1);
  const base = notation === "solfege" ? SOLFEGE[letter] : letter;
  return base + accChar + (withOctave ? oct : "");
}

export const FINGER_NAMES = {
  1: "Index",
  2: "Majeur",
  3: "Annulaire"
};

// Couleurs par main & type de touche
export const HAND_COLORS = {
  L: {
    main: "#38bdf8",    // bleu ciel lumineux
    dark: "#0284c7",
    acc: "#818cf8",     // indigo pour les altérations gauche
    glow: "rgba(56, 189, 248, 0.55)"
  },
  R: {
    main: "#fb923c",    // orange chaud lumineux
    dark: "#ea580c",
    acc: "#f472b6",     // rose-corail pour les altérations droite
    glow: "rgba(251, 146, 60, 0.55)"
  }
};
