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

export interface StrategyMove {
  id: number;
  name: string;
  tag: string;
  counterForm: string;
  hint: string;
  color: number;
  colorHex: string;
  keyLabel: string;
  padLabel: string;
}

export interface BossChapter {
  id: number;
  title: string;
  subtitle: string;
  bossName: string;
  bossMaxHp: number;
  patternLabel: string;
  forms: {
    name: string;
    cue: string;
    color: number;
    colorHex: string;
    elevation: number;
  }[];
  moves: StrategyMove[];
  victoryLine: string;
}

export const HEROES: HeroConfig[] = [
  {
    id: 0,
    name: "Kaï",
    role: "Duelliste",
    hp: 120,
    perk: "+14 dégâts sur chaque Faille exploitée",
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
    role: "Architecte",
    hp: 155,
    perk: "Bouclier cinétique : -6 dégâts sur chaque riposte",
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
    role: "Gardienne",
    hp: 135,
    perk: "Régénère +12 PV à chaque Faille exploitée",
    accentColor: 0xff3b7f,
    accentHex: "#ff3b7f",
    secondaryColor: 0x2a1833,
    portrait: "assets/art/p2.webp",
    bonusDmg: 6,
    damageReduce: 2,
    healOnWeak: 12,
  },
];

export const CHAPTERS: BossChapter[] = [
  {
    id: 0,
    title: "CHAPITRE I · L'HYDRE POLYMORPHE",
    subtitle: "Pattern Strategy — Change d'arme en temps réel selon la posture 3D du boss",
    bossName: "HYDRE POLYMORPHE",
    bossMaxHp: 260,
    patternLabel: "STRATEGY",
    forms: [
      {
        name: "POSTURE AU SOL",
        cue: "L'Hydre rase l'arène — Tranchez à la LAME !",
        color: 0x00f5d4,
        colorHex: "#00f5d4",
        elevation: 0,
      },
      {
        name: "POSTURE EN VOL",
        cue: "L'Hydre lévite dans les airs — Abattez-la à l'ARC !",
        color: 0xffc300,
        colorHex: "#ffc300",
        elevation: 3.4,
      },
      {
        name: "POSTURE BLINDÉE",
        cue: "Carapace activée — Brisez-la par IMPULSION !",
        color: 0xff2a6d,
        colorHex: "#ff2a6d",
        elevation: 1.2,
      },
    ],
    moves: [
      {
        id: 0,
        name: "LAME",
        tag: "Stratégie CàC",
        counterForm: "Au sol",
        hint: "Dash éclair et taille plasma contre les cibles au sol.",
        color: 0x00f5d4,
        colorHex: "#00f5d4",
        keyLabel: "1",
        padLabel: "□",
      },
      {
        id: 1,
        name: "ARC",
        tag: "Stratégie Distance",
        counterForm: "En vol",
        hint: "Salve de flèches photoniques contre les cibles en vol.",
        color: 0xffc300,
        colorHex: "#ffc300",
        keyLabel: "2",
        padLabel: "△",
      },
      {
        id: 2,
        name: "IMPULSION",
        tag: "Stratégie Brise-Garde",
        counterForm: "Blindage",
        hint: "Onde de choc sismique qui pulvérise les boucliers.",
        color: 0xff2a6d,
        colorHex: "#ff2a6d",
        keyLabel: "3",
        padLabel: "○",
      },
    ],
    victoryLine:
      "L'Hydre Polymorphe se volatilise en éclats de données ! La Faille du Néant s'ouvre désormais au nord du campus.",
  },
  {
    id: 1,
    title: "CHAPITRE II · L'HYDRE DU NÉANT",
    subtitle: "Architecture Hexagonale — Branche le bon adaptateur selon le port actif du boss",
    bossName: "HYDRE DU NÉANT",
    bossMaxHp: 340,
    patternLabel: "HEXAGONE",
    forms: [
      {
        name: "PORT MÉMOIRE ACTIF",
        cue: "Disque & réseau coupés — Injectez l'adaptateur MÉMOIRE !",
        color: 0x00f5d4,
        colorHex: "#00f5d4",
        elevation: 0.4,
      },
      {
        name: "PORT FICHIER ACTIF",
        cue: "Cache purgé — Synchronisez l'adaptateur FICHIER !",
        color: 0xffc300,
        colorHex: "#ffc300",
        elevation: 3.1,
      },
      {
        name: "PORT SQL ACTIF",
        cue: "Archive verrouillée — Connectez l'adaptateur SQL !",
        color: 0xb5179e,
        colorHex: "#ff4dff",
        elevation: 1.6,
      },
    ],
    moves: [
      {
        id: 0,
        name: "MÉMOIRE",
        tag: "Adaptateur RAM",
        counterForm: "Cache actif",
        hint: "Injection ultra-rapide en mémoire vive.",
        color: 0x00f5d4,
        colorHex: "#00f5d4",
        keyLabel: "1",
        padLabel: "□",
      },
      {
        id: 1,
        name: "FICHIER",
        tag: "Adaptateur Disque",
        counterForm: "Disque actif",
        hint: "Flux de sauvegarde persistant sur le noyau.",
        color: 0xffc300,
        colorHex: "#ffc300",
        keyLabel: "2",
        padLabel: "△",
      },
      {
        id: 2,
        name: "SQL",
        tag: "Adaptateur Base",
        counterForm: "Base active",
        hint: "Requête transactionnelle à haute puissance.",
        color: 0xd946ef,
        colorHex: "#ff4dff",
        keyLabel: "3",
        padLabel: "○",
      },
    ],
    victoryLine:
      "Le noyau de l'Académie est stabilisé ! Une signature inconnue apparaît : « Promotion 00 — Accès autorisé ».",
  },
];

export interface TerminalSpec {
  id: number;
  name: string;
  subtitle: string;
  color: number;
  colorHex: string;
  x: number;
  z: number;
  message: string;
}

export const CAMPUS_TERMINALS: TerminalSpec[] = [
  {
    id: 0,
    name: "MODULE LAME / MÉMOIRE",
    subtitle: "Terminal Tactique 01",
    color: 0x00f5d4,
    colorHex: "#00f5d4",
    x: -11.5,
    z: 4.5,
    message:
      "Module calibré (+20% dégâts). Utilise LAME / MÉMOIRE quand le boss passe en aura CYAN (au sol).",
  },
  {
    id: 1,
    name: "MODULE ARC / FICHIER",
    subtitle: "Terminal Tactique 02",
    color: 0xffc300,
    colorHex: "#ffc300",
    x: 11.5,
    z: 4.5,
    message:
      "Module calibré (+20% dégâts). Utilise ARC / FICHIER quand le boss s'élève en aura OR.",
  },
  {
    id: 2,
    name: "MODULE IMPULSION / SQL",
    subtitle: "Terminal Tactique 03",
    color: 0xff2a6d,
    colorHex: "#ff2a6d",
    x: 0,
    z: 14,
    message:
      "Module calibré (+20% dégâts). Utilise IMPULSION / SQL quand le boss active sa carapace MAGENTA.",
  },
];
