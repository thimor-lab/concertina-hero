import { noteInfo } from "./concertina.js";

// Bibliothèque des exercices d'initiation + morceaux
// Syntaxe : "Note:durée(en temps)[+silence]" ; "|" = barre de mesure

export const SONGS = {
  // === EXERCICES D'APPRENTISSAGE ===
  ex_cmaj: {
    title: "Exercice 1 — Gamme de Do majeur (Alternance G/D)",
    category: "Exercices",
    difficulty: "Débutant",
    tempo: 90,
    key: [],
    ts: [4, 4],
    description: "L'exercice fondamental de la concertina English : chaque note alterne entre la main gauche et la main droite.",
    systems: [
      { label: "Montée — Do à Do'", bars: "C4:1 D4:1 E4:1 F4:1 | G4:1 A4:1 B4:1 C5:1" },
      { label: "Descente — Do' à Do", bars: "C5:1 B4:1 A4:1 G4:1 | F4:1 E4:1 D4:1 C4:2+2" }
    ]
  },
  ex_gmaj: {
    title: "Exercice 2 — Gamme de Sol majeur (avec Fa♯)",
    category: "Exercices",
    difficulty: "Débutant+",
    tempo: 95,
    key: ["F#"],
    ts: [4, 4],
    description: "Travaillez le passage vers la colonne extérieure d'altérations pour le Fa♯.",
    systems: [
      { label: "Montée — Sol à Sol'", bars: "G4:1 A4:1 B4:1 C5:1 | D5:1 E5:1 F#5:1 G5:1" },
      { label: "Descente — Sol' à Sol", bars: "G5:1 F#5:1 E5:1 D5:1 | C5:1 B4:1 A4:1 G4:2+2" }
    ]
  },
  ex_arpeggio: {
    title: "Exercice 3 — Arpèges & coordination des mains",
    category: "Exercices",
    difficulty: "Intermédiaire",
    tempo: 100,
    key: [],
    ts: [3, 4],
    description: "Enchaînement d'arpèges en Do, Fa et Sol pour mémoriser les sauts verticaux.",
    systems: [
      { label: "Arpèges Do & Fa", bars: "C4:1 E4:1 G4:1 | C5:2 G4:1 | F4:1 A4:1 C5:1 | F5:2 C5:1" },
      { label: "Arpège Sol & résolution", bars: "G4:1 B4:1 D5:1 | G5:2 D5:1 | E5:1 D5:1 B4:1 | C5:3" }
    ]
  },

  // === MORCEAUX ===
  bluey: {
    title: "Bluey — Générique",
    category: "Morceaux",
    difficulty: "Débutant",
    tempo: 120,
    key: [],
    ts: [4, 4],
    description: "Motif principal transposé en Do majeur (Maman ! Papa ! Bingo ! Bluey !).",
    systems: [
      { label: "Phrase 1 – Maman !", shout: "MAMAN !", bars: "E5:.5 D5:.5 C5:.5 B4:.5 G4:.5 A4:.5 | C5:.5 A4:.5 C5:.5 G4:1.5" },
      { label: "Phrase 2 – Papa !",  shout: "PAPA !",  bars: "E5:.5 D5:.5 C5:.5 B4:.5 G4:.5 A4:.5 | C5:.5 A4:.5 C5:.5 G4:1.5" },
      { label: "Phrase 3 – Bingo !", shout: "BINGO !", bars: "E5:.5 D5:.5 C5:.5 B4:.5 G4:.5 A4:.5 | C5:.5 A4:.5 C5:.5 G4:1.5" },
      { label: "Phrase 4 – Bluey !", shout: "BLUEY !", bars: "E5:.5 D5:.5 C5:.5 B4:.5 G4:.5 A4:.5 | C5:.5 C5:1.5" }
    ]
  },
  lullaby: {
    title: "Zelda's Lullaby (Ocarina of Time)",
    category: "Zelda",
    difficulty: "Débutant+",
    tempo: 110,
    key: [],
    ts: [3, 4],
    description: "La berceuse en 3/4, abaissée d'une octave pour tenir entièrement sur votre baryton. Idéale avec le suivi au micro.",
    systems: [
      { label: "Berceuse – mesures 1-5",   bars: "B3:2 D4:1 | A3:2 G3:0.5 A3:0.5 | B3:2 D4:1 | A3:3 | B3:2 D4:1" },
      { label: "Berceuse – mesures 6-10",  bars: "A4:2 G4:1 | D4:2 C4:0.5 B3:0.5 | A3:3 | B3:2 D4:1 | A3:2 G3:0.5 A3:0.5" },
      { label: "Berceuse – mesures 11-16", bars: "B3:2 D4:1 | A3:3 | B3:2 D4:1 | A4:2 G4:1 | D5:6" },
      { label: "Berceuse – mesures 17-20", bars: "D5:2 C5:0.5 B4:0.5 | C5:0.5 B4:0.5 G4:2 | C5:2 B4:0.5 A4:0.5 | B4:0.5 A4:0.5 E4:2" },
      { label: "Berceuse – mesures 21-23", bars: "D5:2 C5:0.5 B4:0.5 | C5:0.5 B4:0.5 G4:1 C5:1 | G5:6+2" }
    ]
  },
  song_of_time: {
    title: "Song of Time — Temple du Temps (OoT)",
    category: "Zelda",
    difficulty: "Débutant",
    tempo: 92,
    key: [],
    ts: [4, 4],
    description: "Chant du Temps (Ocarina of Time). Tempo calme et aucune altération : parfait pour travailler les deux mains.",
    systems: [
      { label: "Thème – mesures 1-4",   bars: "A4:1 D4:2 F4:1 | A4:1 D4:2 F4:1 | A4:0.5 C5:0.5 B4:1 G4:1 F4:0.5 G4:0.5 | A4:1 D4:1 C4:0.5 E4:0.5 D4:4" },
      { label: "Suite – mesures 5-8",   bars: "D4:0.5 C4:0.5 E4:1 C4:1 E4:0.5 F4:0.5 | D4:4 | D4:0.5 C4:0.5 E4:1 C4:1 F4:0.5 G4:0.5 | D4:4" },
      { label: "Pont – mesures 9-11",   bars: "A4:0.5 C5:0.5 B4:1 C5:1 A4:1 | C5:1 G4:1 A4:1 D4:0.5 C4:0.5 | E4:1 D4:3" },
      { label: "Finale – mesures 12-13", bars: "F4:0.5 G4:0.5 F4:1 G4:1 E4:0.5 C4:0.5 | F4:1 E4:1 D4:4" }
    ]
  },
  song_of_storms: {
    title: "Song of Storms — Moulin (OoT)",
    category: "Zelda",
    difficulty: "Débutant+",
    tempo: 150,
    key: [],
    ts: [3, 4],
    description: "Le Chant des Tempêtes en valse 3/4 (Ocarina of Time). Aucune altération et super entraînante à la concertina !",
    systems: [
      { label: "Phrase A – mesures 1-4",  bars: "D4:0.5 F4:0.5 D5:2 | D4:0.5 F4:0.5 D5:2 | E5:1.5 F5:0.5 E5:0.5 F5:0.5 | E5:0.5 C5:0.5 A4:1.5+0.5" },
      { label: "Phrase B – mesures 5-8",  bars: "A4:1 D4:1 F4:0.5 G4:0.5 | A4:2.5+0.5 | A4:1 D4:1 F4:0.5 G4:0.5 | E4:3" },
      { label: "Phrase A' – mesures 9-12", bars: "D4:0.5 F4:0.5 D5:2 | D4:0.5 F4:0.5 D5:1.5+0.5 | E5:1.5 F5:0.5 E5:0.5 F5:0.5 | E5:0.5 C5:0.5 A4:1.5+0.5" },
      { label: "Finale – mesures 13-15",  bars: "A4:1 D4:1 F4:0.5 G4:0.5 | A4:1.5+0.5 A4:1 | D4:3" }
    ]
  },
  saria: {
    title: "Saria's Song — Bois Perdus (OoT)",
    category: "Zelda",
    difficulty: "Intermédiaire",
    tempo: 140,
    key: [],
    ts: [4, 4],
    description: "Le thème entraînant des Bois Perdus (Ocarina of Time), 100% sur les touches naturelles.",
    systems: [
      { label: "Partie A – mesures 1-4", bars: "F4:1 A4:1 B4:2 | F4:1 A4:1 B4:2 | F4:1 A4:1 B4:1 E5:1 | D5:2 B4:1 C5:1" },
      { label: "Partie A – mesures 5-7", bars: "B4:1 G4:1 E4:4 | D4:1 E4:1 G4:1 E4:4" },
      { label: "Partie B – mesures 8-11", bars: "F4:1 A4:1 B4:2 | F4:1 A4:1 B4:2 | F4:1 A4:1 B4:1 E5:1 | D5:2 B4:1 C5:1" },
      { label: "Finale – mesures 12-14", bars: "E5:1 B4:1 G4:4 | B4:1 G4:1 D4:1 E4:4" }
    ]
  },
  epona: {
    title: "Epona's Song — Ranch Lon Lon (OoT)",
    category: "Zelda",
    difficulty: "Intermédiaire",
    tempo: 100,
    key: ["F#"],
    ts: [3, 4],
    description: "Ballade en 3/4 du Ranch Lon Lon suivie du célèbre chant d'Epona (Ré - Si - La).",
    systems: [
      { label: "Ranch – mesures 1-4",   bars: "F#4:0.5 G4:0.5 A4:2 | B4:0.5 G4:0.5 D4:2 | F#4:0.5 G4:0.5 A4:1 D5:1 | B4:3" },
      { label: "Ranch – mesures 5-8",   bars: "B4:1 A4:1 G4:1 | A4:0.5 F#4:0.5 D4:2 | E4:1 E4:1 B4:1 | A4:0.5 B4:0.5 C#5:2" },
      { label: "Ranch – mesures 9-12",  bars: "F#4:0.5 G4:0.5 A4:2 | B4:0.5 G4:0.5 D4:2 | F#4:0.5 G4:0.5 A4:1 D5:1 | B4:3" },
      { label: "Ranch – mesures 13-16", bars: "B4:1 A4:1 G4:1 | A4:0.5 C#5:0.5 D5:2 | E4:1 F#4:1 Ab4:1 | A4:3" },
      { label: "Chant d'Epona – 17-20", bars: "D5:0.5 B4:0.5 A4:2 | D5:0.5 B4:0.5 A4:2 | D5:0.5 B4:0.5 A4:1 B4:1 | A4:3" },
      { label: "Pont – mesures 21-24",  bars: "F#4:1 F4:1 F#4:1 | C#5:0.5 D5:0.5 B4:2 | D5:1 D5:1 D5:1 | C#5:0.5 B4:0.5 A4:2" },
      { label: "Finale – mesures 25-28", bars: "D5:0.5 B4:0.5 A4:2 | D5:0.5 B4:0.5 A4:2 | D5:0.5 B4:0.5 A4:1 B4:1 | A4:3" }
    ]
  },
  song_of_healing: {
    title: "Song of Healing (Majora's Mask)",
    category: "Zelda",
    difficulty: "Débutant+",
    tempo: 100,
    key: [],
    ts: [3, 4],
    description: "Le Chant de l'Apaisement en 3/4 (Majora's Mask). Très mélodique et expressif sur concertina baryton.",
    systems: [
      { label: "Thème – mesures 1-4",   bars: "B4:1 A4:1 F4:1 | B4:1 A4:1 F4:1 | B4:1 A4:1 E4:0.5 D4:0.5 | E4:2.5+0.5" },
      { label: "Thème – mesures 5-8",   bars: "B4:1 A4:1 F4:1 | B4:1 A4:1 F4:1 | B4:1 A4:1 E4:0.5 D4:0.5 | E4:2.5+0.5" },
      { label: "Suite – mesures 9-12",  bars: "F4:1 C4:1 B3:1 | F4:1 C4:1 B3:1 | F4:1 E4:1 B3:0.5 A3:0.5 | B3:2.5+0.5" },
      { label: "Suite – mesures 13-16", bars: "F4:1 C4:1 B3:1 | F4:1 C4:1 B3:1 | F4:1 E4:1 B4:1 | G4:2.5+0.5" },
      { label: "Pont – mesures 17-20",  bars: "A4:1 A4:1 A4:1 | D5:1 D5:1 D5:1 | G4:1 G4:1 G4:1 | C5:1 G4:2" },
      { label: "Finale – mesures 21-24", bars: "F4:1 F4:1 F4:1 | Bb4:1 Bb4:1 Bb4:1 | E4:1 D4:1 A4:1 | E4:2.5+0.5" }
    ]
  },
  weller: {
    title: "Wellerman (votre PDF — Do mineur)",
    category: "Morceaux",
    difficulty: "Intermédiaire",
    tempo: 160,
    key: ["Bb", "Eb", "Ab"],
    ts: [4, 4],
    description: "Arrangement Schnotzer (do mineur, 3 bémols). Utilise les boutons d'altérations Si♭, Mi♭ et La♭.",
    systems: [
      { label: "COUPLET – levée + mesures 1-2", bars: "G4:1 | C4:1 C4:.5 C4:.5 C4:1 Eb4:1 | G4:1 G4:1 G4:1 G4:.5 G4:.5" },
      { label: "COUPLET – mesures 3-4",         bars: "Ab4:1 F4:1 F4:1 Ab4:.5 Bb4:.5 | C5:1 G4:1 G4:2" },
      { label: "COUPLET – mesures 5-6",         bars: "C4:1 C4:1 C4:1 C4:.5 Eb4:.5 | G4:1 G4:1 G4:1 G4:.5 G4:.5" },
      { label: "COUPLET – mesures 7-8",         bars: "G4:1 F4:1 Eb4:1 D4:1 | C4:3+1" },
      { label: "REFRAIN – mesures 9-10",        bars: "C5:2 C5:1.5 Ab4:.5 | Bb4:.5 Bb4:.5 G4:1 G4:1.5 G4:.5" },
      { label: "REFRAIN – mesures 11-12",       bars: "Ab4:1 F4:1 F4:.5 G4:.5 Ab4:1 | G4:1 Eb4:1 C4:2" },
      { label: "REFRAIN – mesures 13-14",       bars: "C5:2 C5:1.5 Ab4:.5 | Bb4:.5 Bb4:.5 G4:1 G4:1.5 G4:.5" },
      { label: "REFRAIN – mesures 15-16",       bars: "G4:1 F4:1 Eb4:1 D4:1 | C4:2+2" }
    ]
  },
  zelda: {
    title: "Zelda — Thème principal (NES)",
    category: "Zelda",
    difficulty: "Avancé",
    tempo: 140,
    key: [],
    ts: [4, 4],
    description: "Thème complet sur 24 mesures. Astuce : commencez à 60% de vitesse ou en mode Attente.",
    systems: [
      { label: "Thème – mesures 1-2",   bars: "Bb4:2+0.667 Bb4:0.333 Bb4:0.333 Bb4:0.333 Bb4:0.333 | Bb4:0.667 Ab4:0.333 Bb4:1.5 Bb4:0.333 Bb4:0.333 Bb4:0.333 Bb4:0.333" },
      { label: "Thème – mesure 3",      bars: "Bb4:0.667 Ab4:0.333 Bb4:1.5 Bb4:0.333 Bb4:0.333 Bb4:0.333 Bb4:0.333" },
      { label: "Thème – mesure 4",      bars: "Bb4:0.5 F4:0.25 F4:0.25 F4:0.5 F4:0.25 F4:0.25 F4:0.5 F4:0.25 F4:0.25 F4:0.5 F4:0.5" },
      { label: "Thème – mesures 5-6",   bars: "Bb4:1 F4:1.5 Bb4:0.25 Bb4:0.25 C5:0.25 D5:0.25 Eb5:0.25 | F5:2.5 F5:0.5 F5:0.333 F#5:0.333 Ab5:0.333" },
      { label: "Thème – mesures 7-8",   bars: "Bb5:2.5 Bb5:0.333 Bb5:0.333 Bb5:0.333 Ab5:0.333 F#5:0.333 | Ab5:0.667 F#5:0.333 F5:2 F5:1" },
      { label: "Thème – mesures 9-10",  bars: "Eb5:0.5 Eb5:0.25 F5:0.25 F#5:2 F5:0.5 Eb5:0.5 | C#5:0.5 C#5:0.25 Eb5:0.25 F5:2 Eb5:0.5 C#5:0.5" },
      { label: "Thème – mesure 11",     bars: "C5:0.5 C5:0.25 D5:0.25 E5:2 G5:1" },
      { label: "Thème – mesure 12",     bars: "F5:0.5 F4:0.25 F4:0.25 F4:0.5 F4:0.25 F4:0.25 F4:0.5 F4:0.25 F4:0.25 F4:0.5 F4:0.5" },
      { label: "Thème – mesures 13-15", bars: "Bb4:1 F4:1.5 Bb4:0.25 Bb4:0.25 C5:0.25 D5:0.25 Eb5:0.25 | F5:2.5 F5:0.5 F5:0.333 F#5:0.333 Ab5:0.333 | Bb5:3 C#5:1" },
      { label: "Thème – mesures 16-18", bars: "C6:1 A5:2 F5:1 | F#5:2+0.75 Bb5:1 | A5:1 F5:2 F5:1" },
      { label: "Thème – mesures 19-21", bars: "F#5:2+1 Bb5:1 | A5:1 F5:2 D5:1 | Eb5:2+1 F#5:1" },
      { label: "Thème – mesures 22-23", bars: "F5:1 C#5:2 Bb4:1 | C5:0.5 C5:0.25 D5:0.25 E5:2 G5:1" },
      { label: "Thème – mesure 24",     bars: "F5:0.5 F4:0.25 F4:0.25 F4:0.5 F4:0.25 F4:0.25 F4:0.5 F4:0.25 F4:0.25 F4:0.5 F4:0.333" }
    ]
  }
};

export function parseSong(songKey) {
  const song = SONGS[songKey];
  const notes = [];
  const barStarts = [];
  let beatCursor = 0;
  let barNumber = 0;

  const systems = song.systems.map((sys) => {
    const bars = sys.bars.split("|").map((rawBar) => {
      barStarts.push({ bar: barNumber, beat: beatCursor });
      const tokens = rawBar.trim().split(/\s+/).filter(Boolean);
      const barNotes = tokens.map((tok) => {
        const [n, d] = tok.split(":");
        const [b1, af] = d.split("+");
        const beats = parseFloat(b1);
        const after = af ? parseFloat(af) : 0;
        const info = noteInfo(n);
        const item = {
          idx: notes.length,
          n,
          info,
          beats,
          after,
          startBeat: beatCursor,
          endBeat: beatCursor + beats,
          bar: barNumber,
          shout: ""
        };
        notes.push(item);
        beatCursor += beats + after;
        return item;
      });
      barNumber++;
      return barNotes;
    });
    const allInSys = bars.flat();
    if (sys.shout && allInSys.length) {
      allInSys[allInSys.length - 1].shout = sys.shout;
    }
    return { label: sys.label, bars };
  });

  return {
    key: songKey,
    meta: song,
    notes,
    systems,
    barStarts,
    totalBeats: beatCursor,
    totalBars: barNumber
  };
}
