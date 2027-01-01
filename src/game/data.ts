export type ZoneId = "plaza" | "school" | "hideout" | "rooftop";

export type WeatherId = "clear" | "sakura" | "rain";

export const WEATHER_CONFIGS: Record<
  WeatherId,
  {
    id: WeatherId;
    label: string;
    icon: string;
    bonusDesc: string;
    creditMult: number;
    trainAtkBonus: number;
  }
> = {
  clear: {
    id: "clear",
    label: "CIEL CLAIR",
    icon: "☀️",
    bonusDesc: "Visibilité parfaite sur tout le Campus.",
    creditMult: 1,
    trainAtkBonus: 0,
  },
  sakura: {
    id: "sakura",
    label: "SAKURA",
    icon: "🌸",
    bonusDesc: "Vent de cerisiers : +25% ATQ à l'entraînement !",
    creditMult: 1.1,
    trainAtkBonus: 4,
  },
  rain: {
    id: "rain",
    label: "PLUIE NÉON",
    icon: "🌧️",
    bonusDesc: "Pluie cyber : +30% Crédits ¥ sur toutes tes activités !",
    creditMult: 1.3,
    trainAtkBonus: 0,
  },
};

export type TimeSlot = 0 | 1 | 2; // 0 = MATIN, 1 = APRÈS-MIDI, 2 = SOIR

export const TIME_SLOTS = [
  { label: "MATIN", icon: "☀️", skyTint: 0x38bdf8, lightIntensity: 1.15 },
  { label: "APRÈS-MIDI", icon: "🌤️", skyTint: 0xfb923c, lightIntensity: 1.05 },
  { label: "SOIR", icon: "🌆", skyTint: 0x4c1d95, lightIntensity: 0.78 },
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

export type CharacterPresetId = "kai" | "soren" | "mina" | "strategia" | "nox";

export interface HeroConfig {
  id: number;
  preset: CharacterPresetId;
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
  hasRotatingLasers?: boolean;
  hasSingularityMeteors?: boolean;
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
    preset: "kai",
    name: "Kaï",
    role: "Attaquant",
    hp: 120,
    perk: "Attaques plus puissantes",
    accentColor: 0x00f5d4,
    accentHex: "#00f5d4",
    secondaryColor: 0x1d2c54,
    portrait: "assets/art/p0.webp",
    bonusDmg: 14,
    damageReduce: 0,
    healOnWeak: 0,
  },
  {
    id: 1,
    preset: "soren",
    name: "Soren",
    role: "Défenseur",
    hp: 155,
    perk: "Encaisse mieux les coups",
    accentColor: 0x38bdf8,
    accentHex: "#38bdf8",
    secondaryColor: 0x1b243b,
    portrait: "assets/art/p1.webp",
    bonusDmg: 4,
    damageReduce: 6,
    healOnWeak: 0,
  },
  {
    id: 2,
    preset: "mina",
    name: "Mina",
    role: "Soigneuse",
    hp: 135,
    perk: "Se soigne sur les Faiblesses",
    accentColor: 0xff6b9d,
    accentHex: "#ff6b9d",
    secondaryColor: 0xf5f2ea,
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
      "Incroyable ! Tu as purifié le Palais du Néant — la Citadelle du Monolithe s'ouvre !",
  },
  {
    id: 2,
    palaceName: "DONJON 3 · CITADELLE DU MONOLITHE",
    bossName: "ARCHITECTE CORROMPU",
    bossMaxHp: 410,
    deadlineDays: 6,
    forms: [
      {
        name: "AU SOL",
        shortCue: "Utilise 🗡️ ÉPÉE !",
        color: 0x00f5d4,
        colorHex: "#00f5d4",
        elevation: 0.3,
      },
      {
        name: "EN VOL",
        shortCue: "Utilise 🏹 ARC !",
        color: 0xffc300,
        colorHex: "#ffc300",
        elevation: 3.6,
      },
      {
        name: "BOUCLIER",
        shortCue: "Utilise 💥 CHOC !",
        color: 0xf43f5e,
        colorHex: "#fb7185",
        elevation: 1.7,
      },
    ],
    victoryLine:
      "Légendaire ! Tu as brisé l'Architecte Corrompu — le Noyau Quantique du Dragon Cyber s'ouvre !",
  },
  {
    id: 3,
    palaceName: "DONJON 4 · NOYAU QUANTIQUE",
    bossName: "DRAGON CYBER · OMEGA",
    bossMaxHp: 520,
    deadlineDays: 7,
    hasRotatingLasers: true,
    forms: [
      {
        name: "AU SOL",
        shortCue: "Utilise 🗡️ ÉPÉE !",
        color: 0x00f5d4,
        colorHex: "#00f5d4",
        elevation: 0.4,
      },
      {
        name: "EN VOL",
        shortCue: "Utilise 🏹 ARC !",
        color: 0xffc300,
        colorHex: "#ffc300",
        elevation: 3.8,
      },
      {
        name: "BOUCLIER",
        shortCue: "Utilise 💥 CHOC !",
        color: 0xc084fc,
        colorHex: "#c084fc",
        elevation: 1.9,
      },
    ],
    victoryLine:
      "EXPLOIT ABSOLU ! Tu as vaincu le Dragon Cyber Oméga — le Sanctuaire de l'Architecte Zéro s'ouvre !",
  },
  {
    id: 4,
    palaceName: "DONJON 5 · CŒUR DE LA SINGULARITÉ",
    bossName: "ARCHITECTE ZÉRO · SINGULARITÉ",
    bossMaxHp: 680,
    deadlineDays: 7,
    hasRotatingLasers: true,
    hasSingularityMeteors: true,
    forms: [
      {
        name: "AU SOL",
        shortCue: "Utilise 🗡️ ÉPÉE !",
        color: 0x00f5d4,
        colorHex: "#00f5d4",
        elevation: 0.4,
      },
      {
        name: "EN VOL",
        shortCue: "Utilise 🏹 ARC !",
        color: 0xffc300,
        colorHex: "#ffc300",
        elevation: 3.9,
      },
      {
        name: "BOUCLIER",
        shortCue: "Utilise 💥 CHOC !",
        color: 0xf43f5e,
        colorHex: "#f43f5e",
        elevation: 2.0,
      },
    ],
    victoryLine:
      "LÉGENDE ABSOLUE ! Tu as terrassé l'Architecte Zéro et maîtrisé la Singularité de DEVONA !",
  },
];

export function createBossRushChapter(wave: number): BossChapter {
  const base = CHAPTERS[(wave - 1) % CHAPTERS.length];
  const tier = Math.floor((wave - 1) / CHAPTERS.length);
  const scaledHp = Math.round(base.bossMaxHp * (1 + (wave - 1) * 0.22));
  return {
    ...base,
    id: Math.min(5, base.id + tier),
    hasRotatingLasers: base.hasRotatingLasers || wave >= 3,
    hasSingularityMeteors: base.hasSingularityMeteors || wave >= 5,
    palaceName: `BOSS RUSH · VAGUE ${wave}`,
    bossName: tier > 0 ? `${base.bossName} MK-${tier + 1}` : `${base.bossName} (V${wave})`,
    bossMaxHp: scaledHp,
    victoryLine: `Vague ${wave} sécurisée ! Prépare-toi pour la vague ${wave + 1} !`,
  };
}

export function createTowerFloorChapter(floor: number): BossChapter {
  const base = CHAPTERS[(floor - 1) % CHAPTERS.length];
  const tier = Math.floor((floor - 1) / CHAPTERS.length);
  const scaledHp = Math.round(base.bossMaxHp * (1 + (floor - 1) * 0.28));
  return {
    ...base,
    id: Math.min(5, base.id + tier),
    hasRotatingLasers: base.hasRotatingLasers || floor >= 3,
    hasSingularityMeteors: base.hasSingularityMeteors || floor >= 5,
    palaceName: `🗼 TOUR DE LA FAILLE · ÉTAGE ${floor}`,
    bossName:
      tier > 0
        ? `${base.bossName} ★${tier + 1}`
        : `${base.bossName} · ÉT.${floor}`,
    bossMaxHp: scaledHp,
    victoryLine: `Étage ${floor} conquis ! Ascension vers l'étage ${floor + 1} !`,
  };
}

