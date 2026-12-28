export type ZoneId = "plaza" | "school" | "hideout";

export type TimeSlot = 0 | 1 | 2; // 0 = MATIN, 1 = APRÈS-MIDI, 2 = SOIR

export const TIME_SLOTS = [
  { label: "MATIN", icon: "☀️", skyTint: 0x38bdf8, lightIntensity: 2.0 },
  { label: "APRÈS-MIDI", icon: "🌤️", skyTint: 0xfb923c, lightIntensity: 1.75 },
  { label: "SOIR", icon: "🌆", skyTint: 0x4c1d95, lightIntensity: 1.15 },
] as const;

export const WEEKDAYS = [
  "LUNDI",
  "MARDI",
  "MERCREDI",
  "JEUDI",
  "VENDREDI",
  "SAMEDI",
  "DIMANCHE",
] as const;

export interface HeroConfig {
  id: number;
  name: string;
  role: string;
  hp: number;
  perk: string;
  accentColor: number;
  accentHex: string;
  secondaryColor: number;
  portrait: string;
  bonusDmg: number;
  damageReduce: number;
  healOnWeak: number;
}

export interface SimpleMove {
  id: 0 | 1 | 2;
  name: string;
  icon: string;
  counterLabel: string;
  color: number;
  colorHex: string;
  keyLabel: string;
}

export interface BossChapter {
  id: number;
  palaceName: string;
  bossName: string;
  bossMaxHp: number;
  deadlineDays: number;
  forms: {
    name: string;
    shortCue: string;
    color: number;
    colorHex: string;
    elevation: number;
  }[];
  victoryLine: string;
}

export const SIMPLE_MOVES: SimpleMove[] = [
  {
    id: 0,
    name: "ÉPÉE",
    icon: "🗡️",
    counterLabel: "Au sol",
    color: 0x00f5d4,
    colorHex: "#00f5d4",
    keyLabel: "1",
  },
  {
    id: 1,
    name: "ARC",
    icon: "🏹",
    counterLabel: "En vol",
    color: 0xffc300,
    colorHex: "#ffc300",
    keyLabel: "2",
  },
  {
    id: 2,
    name: "CHOC",
    icon: "💥",
    counterLabel: "Bouclier",
    color: 0xff2a6d,
    colorHex: "#ff2a6d",
    keyLabel: "3",
  },
];

export const HEROES: HeroConfig[] = [
  {
    id: 0,
    name: "Kaï",
    role: "Attaquant",
    hp: 120,
    perk: "Attaques plus puissantes",
    accentColor: 0x00f5d4,
    accentHex: "#00f5d4",
    secondaryColor: 0x16243d,
    portrait: "assets/art/p0.webp",
    bonusDmg: 14,
    damageReduce: 0,
    healOnWeak: 0,
  },
  {
    id: 1,
    name: "Soren",
    role: "Défenseur",
    hp: 155,
    perk: "Encaisse mieux les coups",
    accentColor: 0xffb703,
    accentHex: "#ffb703",
    secondaryColor: 0x262135,
    portrait: "assets/art/p1.webp",
    bonusDmg: 4,
    damageReduce: 6,
    healOnWeak: 0,
  },
  {
    id: 2,
    name: "Mina",
    role: "Soigneuse",
    hp: 135,
    perk: "Se soigne sur les Faiblesses",
    accentColor: 0xff3b7f,
    accentHex: "#ff3b7f",
    secondaryColor: 0x2a1833,
    portrait: "assets/art/p2.webp",
    bonusDmg: 6,
    damageReduce: 2,
    healOnWeak: 14,
  },
];

export const CHAPTERS: BossChapter[] = [
  {
    id: 0,
    palaceName: "DONJON 1 · PALAIS DE L'HYDRE",
    bossName: "HYDRE POLYMORPHE",
    bossMaxHp: 240,
    deadlineDays: 5,
    forms: [
      {
        name: "AU SOL",
        shortCue: "Utilise 🗡️ ÉPÉE !",
        color: 0x00f5d4,
        colorHex: "#00f5d4",
        elevation: 0,
      },
      {
        name: "EN VOL",
        shortCue: "Utilise 🏹 ARC !",
        color: 0xffc300,
        colorHex: "#ffc300",
        elevation: 3.4,
      },
      {
        name: "BOUCLIER",
        shortCue: "Utilise 💥 CHOC !",
        color: 0xff2a6d,
        colorHex: "#ff2a6d",
        elevation: 1.2,
      },
    ],
    victoryLine:
      "Palais sécurisé ! L'Hydre est vaincue. Un nouveau Donjon s'ouvre sur le planning !",
  },
  {
    id: 1,
    palaceName: "DONJON 2 · PALAIS DU NÉANT",
    bossName: "HYDRE DU NÉANT",
    bossMaxHp: 320,
    deadlineDays: 6,
    forms: [
      {
        name: "AU SOL",
        shortCue: "Utilise 🗡️ ÉPÉE !",
        color: 0x00f5d4,
        colorHex: "#00f5d4",
        elevation: 0.2,
      },
      {
        name: "EN VOL",
        shortCue: "Utilise 🏹 ARC !",
        color: 0xffc300,
        colorHex: "#ffc300",
        elevation: 3.3,
      },
      {
        name: "BOUCLIER",
        shortCue: "Utilise 💥 CHOC !",
        color: 0xd946ef,
        colorHex: "#ff4dff",
        elevation: 1.5,
      },
    ],
    victoryLine:
      "Incroyable ! Tu as purifié le Palais du Néant et sauvé l'Académie Devona !",
  },
];
