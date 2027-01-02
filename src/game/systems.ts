import { TimeSlot, WeatherId } from "./data";

export type ConsumableId = "potion" | "tonic" | "overdrive";
export type ChipId = "chip-vamp" | "chip-turbo" | "chip-crit" | "chip-aegis";
export type ConfidantId = "nox" | "strategia" | "ally";
export type TalentBranch = "lame" | "bastion" | "tech";
export type QuestEventKind =
  | "pr"
  | "train"
  | "dodge"
  | "sandbox"
  | "confidant"
  | "boss";

export interface TalentDef {
  id: string;
  branch: TalentBranch;
  icon: string;
  name: string;
  desc: string;
  cost: number;
  requires?: string;
}

export interface AuraPreset {
  id: string;
  name: string;
  hex: number;
  cssHex: string;
}

export interface DailyQuestDef {
  id: string;
  kind: QuestEventKind;
  icon: string;
  title: string;
  target: number;
  rewardXp: number;
  rewardCredits: number;
}

export interface DailyQuestProgress {
  id: string;
  progress: number;
  claimed: boolean;
}

export interface ShopConsumable {
  id: ConsumableId;
  name: string;
  shortName: string;
  icon: string;
  price: number;
  desc: string;
  keyLabel: string;
}

export interface ShopChip {
  id: ChipId;
  name: string;
  icon: string;
  price: number;
  desc: string;
  bonusAtk: number;
  bonusHp: number;
  damageReduce: number;
  atbRateMult: number;
  staggerBonusMult: number;
  lifestealOnFinisher: number;
}

export interface ConfidantChoice {
  label: string;
  reply: string;
  bonusCredits: number;
  bonusUlt: number;
}

export interface ConfidantScene {
  rank: number;
  title: string;
  prompt: string;
  choices: [ConfidantChoice, ConfidantChoice];
  passiveName: string;
  passiveDesc: string;
}

export interface ConfidantConfig {
  id: ConfidantId;
  name: string;
  arcana: string;
  zoneLabel: string;
  portrait: string;
  accentHex: string;
  scenes: ConfidantScene[];
}

export interface TrophyDef {
  id: string;
  icon: string;
  name: string;
  desc: string;
  rewardCredits: number;
}

export interface ChronoQuestion {
  tag: string;
  question: string;
  choices: [string, string, string];
  correctIdx: number;
  why: string;
}

export type WeaponId =
  | "katana-cyber"
  | "katana-plasma"
  | "blade-quantum"
  | "saber-solar"
  | "scythe-void"
  | "twin-prism";

export type WeaponShape = "katana" | "plasma" | "quantum" | "solar" | "scythe" | "prism";

export interface WeaponDef {
  id: WeaponId;
  name: string;
  icon: string;
  shape: WeaponShape;
  price: number;
  colorHex: number;
  cssHex: string;
  desc: string;
  bonusAtk: number;
  critBonus: number;
  atbRateMult: number;
  burnDps: number;
  lifestealOnCrit: number;
  staggerBonusMult: number;
}

export type CardRarity = "COMMUN" | "RARE" | "ÉPIQUE" | "LÉGENDAIRE";

export type PersonaCardId =
  | "spirit-ts"
  | "spirit-rust"
  | "spirit-async"
  | "spirit-docker"
  | "spirit-git"
  | "spirit-sql"
  | "spirit-wasm"
  | "spirit-k8s"
  | "spirit-regex"
  | "spirit-singularity";

export interface PersonaCardDef {
  id: PersonaCardId;
  name: string;
  arcana: string;
  icon: string;
  rarity: CardRarity;
  cssHex: string;
  desc: string;
  fusionOnly?: boolean;
  bonusAtk?: number;
  bonusHp?: number;
  damageReduce?: number;
  critBonus?: number;
  atbRateMult?: number;
  dodgeWindowMult?: number;
  allOutDamageMult?: number;
  creditMult?: number;
  ultGainMult?: number;
  ultDamageMult?: number;
  staggerBonusMult?: number;
  companionPowerMult?: number;
  styleRegenPerSec?: number;
  burnDps?: number;
}

export type DroneStyleId = "cyber-cat" | "holo-owl" | "cubo-bot";

export interface DroneDef {
  id: DroneStyleId;
  name: string;
  icon: string;
  colorHex: number;
  cssHex: string;
  desc: string;
}

export interface CampusEventChoice {
  label: string;
  outcome: string;
  deltaXp: number;
  deltaCredits: number;
  deltaAtk: number;
  deltaHp: number;
  grantPotion?: boolean;
  grantCardPack?: boolean;
}

export interface CampusEventDef {
  id: string;
  tag: string;
  speaker: string;
  portrait: string;
  title: string;
  prompt: string;
  choices: [CampusEventChoice, CampusEventChoice, CampusEventChoice];
}

export interface DebugRushBug {
  id: string;
  tag: string;
  title: string;
  snippet: string;
  choices: [string, string, string];
  correctIdx: number;
  why: string;
}

export interface TowerRunRecord {
  floor: number;
  hero: string;
  weapon: string;
  date: string;
}

export interface DevRankInfo {
  title: string;
  tier: string;
  icon: string;
  cssHex: string;
  points: number;
  nextPoints: number;
  nextTitle: string;
}

export interface CombatPassives {
  atbCost: number;
  atbRateMult: number;
  staggerBonusMult: number;
  assistCooldownMult: number;
  assistDamageMult: number;
  assistHeal: number;
  allOutDamageMult: number;
  endureOnce: boolean;
  weakHealBonus: number;
  lifestealOnFinisher: number;
  chipBonusAtk: number;
  chipBonusHp: number;
  chipDamageReduce: number;
  critChance: number;
  ultDamageMult: number;
  dodgeWindowMult: number;
  styleRegenPerSec: number;
  ultGainMult: number;
  companionPowerMult: number;
  creditMult: number;
  burnDps: number;
  weaponLifesteal: number;
}

export interface SaveDataV1 {
  version: 1;
  heroIndex: number;
  chapterIndex: number;
  dayNumber: number;
  weekdayIdx: number;
  timeSlot: TimeSlot;
  weather: WeatherId;
  daysLeft: number;
  level: number;
  xp: number;
  talentPoints: number;
  unlockedTalents: string[];
  auraPresetId: string;
  droneStyle: DroneStyleId;
  ownedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  ownedCards: PersonaCardId[];
  cardRanks: Partial<Record<PersonaCardId, number>>;
  equippedCards: PersonaCardId[];
  campusEventDay: number;
  bonusAtk: number;
  bonusMaxHp: number;
  bugsFixedTotal: number;
  initialUltime: number;
  credits: number;
  nextMissionIdx: number;
  completedMissions: number[];
  completedSandboxes: string[];
  completedIncidents: string[];
  dailyQuests: DailyQuestProgress[];
  dailyQuestDay: number;
  confidants: Record<ConfidantId, number>;
  inventory: Record<ConsumableId, number>;
  ownedChips: ChipId[];
  equippedChip: ChipId | null;
  unlockedTrophies: string[];
  towerLeaderboard: TowerRunRecord[];
  stats: {
    bossesDefeated: number;
    perfectDodges: number;
    allOutAttacks: number;
    bestTrainingRank: string;
    bossRushBestWave: number;
    chronoBestScore: number;
    debugRushBestScore: number;
    towerBestFloor: number;
    orbsCollected: number;
  };
}

export const SAVE_STORAGE_KEY = "devona_3d_save_v1";

export const MAX_LEVEL = 20;

export function xpNeededForLevel(level: number): number {
  return 100 + (level - 1) * 65;
}

export const TALENTS: TalentDef[] = [
  {
    id: "lame-1",
    branch: "lame",
    icon: "⚔️",
    name: "Tranchant Cyber",
    desc: "+12 ATQ permanente sur toutes tes attaques.",
    cost: 1,
  },
  {
    id: "lame-2",
    branch: "lame",
    icon: "💥",
    name: "Frappe Critique",
    desc: "22% de chance d'infliger un Coup Critique (x1.5 dégâts) !",
    cost: 1,
    requires: "lame-1",
  },
  {
    id: "lame-3",
    branch: "lame",
    icon: "🔥",
    name: "Fureur de Rupture",
    desc: "+30% dégâts sur l'Attaque Ultime et l'Assaut Général !",
    cost: 1,
    requires: "lame-2",
  },
  {
    id: "bastion-1",
    branch: "bastion",
    icon: "🛡️",
    name: "Armure Titane",
    desc: "+45 PV Max et -3 dégâts subis en combat.",
    cost: 1,
  },
  {
    id: "bastion-2",
    branch: "bastion",
    icon: "💨",
    name: "Réflexes Félins",
    desc: "Fenêtre d'Esquive Parfaite +40% plus tolérante.",
    cost: 1,
    requires: "bastion-1",
  },
  {
    id: "bastion-3",
    branch: "bastion",
    icon: "💚",
    name: "Flux Vital",
    desc: "Régénère +3 PV/sec tant que ton Rang de Style est A, S ou SSS !",
    cost: 1,
    requires: "bastion-2",
  },
  {
    id: "tech-1",
    branch: "tech",
    icon: "⚡",
    name: "Overclock ATB",
    desc: "Jauges ATB et Ultime chargent +25% plus vite.",
    cost: 1,
  },
  {
    id: "tech-2",
    branch: "tech",
    icon: "🤖",
    name: "IA Compagnon+",
    desc: "Ton allié 3D IA attaque +40% plus fort et plus souvent !",
    cost: 1,
    requires: "tech-1",
  },
  {
    id: "tech-3",
    branch: "tech",
    icon: "💰",
    name: "Mineur de Crédits",
    desc: "+25% Crédits ¥ sur toutes tes récompenses !",
    cost: 1,
    requires: "tech-2",
  },
];

export const AURA_PRESETS: AuraPreset[] = [
  { id: "cyan", name: "Cyan Néon", hex: 0x00f5d4, cssHex: "#00f5d4" },
  { id: "gold", name: "Or Solaire", hex: 0xffc300, cssHex: "#ffc300" },
  { id: "crimson", name: "Cramoisi Phantom", hex: 0xff2a6d, cssHex: "#ff2a6d" },
  { id: "violet", name: "Violet Quantique", hex: 0xc084fc, cssHex: "#c084fc" },
  { id: "emerald", name: "Matrix Vert", hex: 0x22c55e, cssHex: "#22c55e" },
  { id: "sakura", name: "Rose Sakura", hex: 0xf472b6, cssHex: "#f472b6" },
];

export const DAILY_QUEST_POOL: DailyQuestDef[] = [
  {
    id: "q-pr",
    kind: "pr",
    icon: "🐛",
    title: "Merger 1 Pull Request à l'École",
    target: 1,
    rewardXp: 80,
    rewardCredits: 160,
  },
  {
    id: "q-train",
    kind: "train",
    icon: "⚡",
    title: "Terminer 1 Défi au Cristal 3D",
    target: 1,
    rewardXp: 75,
    rewardCredits: 150,
  },
  {
    id: "q-sandbox",
    kind: "sandbox",
    icon: "💻",
    title: "Réussir 1 Défi Code Sandbox Live",
    target: 1,
    rewardXp: 95,
    rewardCredits: 200,
  },
  {
    id: "q-confidant",
    kind: "confidant",
    icon: "🤝",
    title: "Passer un moment avec un Confidant",
    target: 1,
    rewardXp: 70,
    rewardCredits: 140,
  },
  {
    id: "q-dodge",
    kind: "dodge",
    icon: "💨",
    title: "Réussir 2 Esquives Parfaites en Donjon",
    target: 2,
    rewardXp: 90,
    rewardCredits: 180,
  },
  {
    id: "q-boss",
    kind: "boss",
    icon: "🔥",
    title: "Vaincre 1 Boss (Campagne ou Rush)",
    target: 1,
    rewardXp: 120,
    rewardCredits: 240,
  },
];

export function generateDailyQuests(dayNumber: number): DailyQuestProgress[] {
  const start = (dayNumber * 2) % DAILY_QUEST_POOL.length;
  const picked: DailyQuestProgress[] = [];
  for (let i = 0; i < 3; i++) {
    const def = DAILY_QUEST_POOL[(start + i) % DAILY_QUEST_POOL.length];
    picked.push({ id: def.id, progress: 0, claimed: false });
  }
  return picked;
}

export const SHOP_CONSUMABLES: ShopConsumable[] = [
  {
    id: "potion",
    name: "Sérum Nano +65 PV",
    shortName: "SOIN",
    icon: "🧪",
    price: 150,
    desc: "Restaure 65 PV instantanément pendant un combat de Boss.",
    keyLabel: "H",
  },
  {
    id: "tonic",
    name: "Expresso ATB 100%",
    shortName: "ATB",
    icon: "⚡",
    price: 180,
    desc: "Remplit immédiatement ta jauge ATB à 100% pour briser le Boss.",
    keyLabel: "T",
  },
  {
    id: "overdrive",
    name: "Cellule Overdrive",
    shortName: "BOOST",
    icon: "🔋",
    price: 260,
    desc: "+50% jauge Ultime et +20% dégâts pendant 12 secondes.",
    keyLabel: "U",
  },
];

export const SHOP_CHIPS: ShopChip[] = [
  {
    id: "chip-vamp",
    name: "Puce Vampire v2",
    icon: "🩸",
    price: 320,
    desc: "Soigne +8 PV à chaque 3e coup (Finisher) de combo.",
    bonusAtk: 4,
    bonusHp: 0,
    damageReduce: 0,
    atbRateMult: 1,
    staggerBonusMult: 1,
    lifestealOnFinisher: 8,
  },
  {
    id: "chip-turbo",
    name: "Puce Turbo ATB",
    icon: "⚙️",
    price: 380,
    desc: "Recharge la jauge ATB +35% plus vite sur chaque action.",
    bonusAtk: 6,
    bonusHp: 0,
    damageReduce: 0,
    atbRateMult: 1.35,
    staggerBonusMult: 1,
    lifestealOnFinisher: 0,
  },
  {
    id: "chip-aegis",
    name: "Puce Égide Titane",
    icon: "🛡️",
    price: 360,
    desc: "+45 PV Max et -4 dégâts subis sur chaque attaque de Boss.",
    bonusAtk: 0,
    bonusHp: 45,
    damageReduce: 4,
    atbRateMult: 1,
    staggerBonusMult: 1,
    lifestealOnFinisher: 0,
  },
  {
    id: "chip-crit",
    name: "Puce Overclock",
    icon: "💎",
    price: 450,
    desc: "+18 ATQ permanente et +20% dégâts sur les Boss en Choc.",
    bonusAtk: 18,
    bonusHp: 0,
    damageReduce: 0,
    atbRateMult: 1,
    staggerBonusMult: 1.2,
    lifestealOnFinisher: 0,
  },
];

export const CONFIDANTS: Record<ConfidantId, ConfidantConfig> = {
  nox: {
    id: "nox",
    name: "Nox",
    arcana: "★ L'ÉTOILE",
    zoneLabel: "☕ Repaire Café",
    portrait: "assets/art/p4.webp",
    accentHex: "#ffb703",
    scenes: [
      {
        rank: 1,
        title: "Café de Minuit & Plan d'Infiltration",
        prompt:
          "« L'Hydre du Palais réécrit ses propres règles dès qu'on la pousse. T'es plutôt du genre à foncer ou à lire ses patterns ? »",
        choices: [
          {
            label: "« Je lis ses faiblesses et j'esquive au pixel près. »",
            reply:
              "« Exactement ce que je voulais entendre ! Prends cet expresso maison, tu pars avec plus d'Ultime. »",
            bonusCredits: 120,
            bonusUlt: 15,
          },
          {
            label: "« Je fonce en combo et je brise sa garde ! »",
            reply:
              "« Haha, j'adore cette énergie ! Garde un œil sur les ondes rouges quand même. »",
            bonusCredits: 90,
            bonusUlt: 10,
          },
        ],
        passiveName: "Café Corsé",
        passiveDesc: "+20 PV Max & +15% Ultime au début de chaque Donjon.",
      },
      {
        rank: 2,
        title: "Protocole Baton Pass",
        prompt:
          "« J'ai synchronisé vos oreillettes tactiques avec le réseau du Café. Si tu te coordonnes avec l'équipe en combat, personne ne pourra vous arrêter. »",
        choices: [
          {
            label: "« Parfait, on va enchaîner les relais d'équipe ! »",
            reply:
              "« C'est ça l'esprit des Phantom Devs ! Tes appels de Soutien se rechargent 35% plus vite. »",
            bonusCredits: 150,
            bonusUlt: 10,
          },
          {
            label: "« Tu assures toujours nos arrières, Nox. »",
            reply:
              "« Toujours. Et j'ai glissé quelques Crédits dans ta caisse pour la Boutique Tech. »",
            bonusCredits: 180,
            bonusUlt: 5,
          },
        ],
        passiveName: "Relais Baton Pass",
        passiveDesc: "Recharge du Soutien d'équipe 35% plus rapide en combat.",
      },
      {
        rank: 3,
        title: "Pacte de l'Étoile (Rang MAX)",
        prompt:
          "« Quoi qu'il arrive dans la Faille, promets-moi de ne jamais lâcher ton clavier ni tes potes. On réécrit le destin de Devona ensemble. »",
        choices: [
          {
            label: "« Promis. On ne tombera pas avant la victoire ! »",
            reply:
              "« Lien MAX atteint ! Si un coup fatal te touche en Donjon, ta volonté te maintiendra à 1 PV ! »",
            bonusCredits: 220,
            bonusUlt: 20,
          },
          {
            label: "« On va libérer tous les Palais, un par un. »",
            reply:
              "« À la tienne, chef ! Le pacte de l'Étoile te protège désormais d'un K.O. par combat. »",
            bonusCredits: 200,
            bonusUlt: 20,
          },
        ],
        passiveName: "Esprit Rebelle (Endure)",
        passiveDesc: "Survis à 1 coup fatal avec 1 PV une fois par combat !",
      },
    ],
  },
  strategia: {
    id: "strategia",
    name: "Prof. Strategia",
    arcana: "✦ LA HIÉROPHANTE",
    zoneLabel: "🏫 L'École",
    portrait: "assets/art/p3.webp",
    accentHex: "#38bdf8",
    scenes: [
      {
        rank: 1,
        title: "Clean Code sous Pression",
        prompt:
          "« Un bon développeur ne panique pas devant une stacktrace rouge. Face à un bug critique en prod, quel est ton premier réflexe ? »",
        choices: [
          {
            label: "« Reproduire le bug avec un test avant de patcher. »",
            reply:
              "« Brillant ! Sans test de non-régression, un patch est juste un pari. Voici +10 ATQ tactique ! »",
            bonusCredits: 130,
            bonusUlt: 5,
          },
          {
            label: "« Isoler la cause racine dans les logs serveur. »",
            reply:
              "« Très juste ! Lire les logs évite 90% des fausses pistes. Ton sens tactique progresse. »",
            bonusCredits: 110,
            bonusUlt: 5,
          },
        ],
        passiveName: "Analyse Tactique",
        passiveDesc: "+10 ATQ & +20% dégâts de Choc contre les Boss.",
      },
      {
        rank: 2,
        title: "Optimisation de l'ATB",
        prompt:
          "« J'ai étudié ton style de combat : tu gaspilles encore trop d'énergie entre tes attaques. En appliquant le principe DRY à tes gestes... »",
        choices: [
          {
            label: "« Moins de latence, compétences prêtes plus tôt ! »",
            reply:
              "« Exactement ! Tes compétences 1·2·3 s'activent désormais dès 85% d'ATB au lieu de 100%. »",
            bonusCredits: 160,
            bonusUlt: 10,
          },
          {
            label: "« On factorise le combo pour frapper plus fort ! »",
            reply:
              "« Excellent raisonnement ! Tu déclenches désormais tes compétences dès 85% d'ATB ! »",
            bonusCredits: 140,
            bonusUlt: 10,
          },
        ],
        passiveName: "Code Optimisé",
        passiveDesc: "Tes compétences ATB (Épée/Arc/Choc) ne coûtent que 85 ATB !",
      },
      {
        rank: 3,
        title: "Architecte de Devona (Rang MAX)",
        prompt:
          "« Tu as dépassé le stade d'étudiant. Aujourd'hui, tu conçois des systèmes résilients… et tu combats avec la même précision. »",
        choices: [
          {
            label: "« Merci Prof ! Je vais mettre tout ça en pratique. »",
            reply:
              "« Lien MAX atteint ! Chaque faiblesse exploitée régénère désormais +10 PV et ton ATQ grimpe de +20 ! »",
            bonusCredits: 220,
            bonusUlt: 15,
          },
          {
            label: "« C'est grâce à vos Code Reviews sans pitié ! »",
            reply:
              "« Haha, c'est pour ton bien ! Profite de ta maîtrise : +20 ATQ et +10 PV sur chaque faiblesse. »",
            bonusCredits: 200,
            bonusUlt: 15,
          },
        ],
        passiveName: "Maître Architecte",
        passiveDesc: "+20 ATQ & soigne +10 PV à chaque Faiblesse brisée !",
      },
    ],
  },
  ally: {
    id: "ally",
    name: "Escouade Devona",
    arcana: "⚡ LE CHARIOT",
    zoneLabel: "🏛️ Place Centrale",
    portrait: "assets/art/p2.webp",
    accentHex: "#00f5d4",
    scenes: [
      {
        rank: 1,
        title: "Entraînement en Duo",
        prompt:
          "« Hey ! On a vu ton dernier duel contre l'Hydre. Laisse-nous te couvrir sur les flancs quand tu charges le Boss ! »",
        choices: [
          {
            label: "« Carrément ! À mon signal, vous attaquez ! »",
            reply:
              "« Compris chef ! Notre attaque de Soutien inflige désormais +25% de dégâts et plus de Choc. »",
            bonusCredits: 120,
            bonusUlt: 10,
          },
          {
            label: "« Faisons d'abord un échauffement sur la Place ! »",
            reply:
              "« Trop bien ! On est chauds bouillants — +25% puissance sur nos appels de Soutien ! »",
            bonusCredits: 100,
            bonusUlt: 10,
          },
        ],
        passiveName: "Combo Synchronisé",
        passiveDesc: "+25% dégâts & jauge Choc lors du Soutien d'équipe.",
      },
      {
        rank: 2,
        title: "Couverture Médicale",
        prompt:
          "« Mina a préparé des balises de soin rapides. Dès que l'un de nous intervient en Soutien, on peut te remonter tes PV en plein vol ! »",
        choices: [
          {
            label: "« Génial, ça va me sauver contre les Boss ! »",
            reply:
              "« Toujours là pour toi ! Chaque appel de Soutien restaure maintenant +20 PV. »",
            bonusCredits: 150,
            bonusUlt: 10,
          },
          {
            label: "« On forme vraiment la meilleure équipe ! »",
            reply:
              "« Évidemment ! +20 PV offerts à chaque intervention de Soutien en combat ! »",
            bonusCredits: 150,
            bonusUlt: 10,
          },
        ],
        passiveName: "Soin de Terrain",
        passiveDesc: "Chaque appel de Soutien restaure aussi +20 PV !",
      },
      {
        rank: 3,
        title: "Assaut Général Ultime (Rang MAX)",
        prompt:
          "« Quand le Boss plie le genou en état de CHOC, on se jette tous dessus ensemble ! Prêt pour notre signature finale ? »",
        choices: [
          {
            label: "« C'est l'heure du show — ASSAUT GÉNÉRAL ! »",
            reply:
              "« Lien MAX atteint ! Votre Assaut Général inflige désormais +40% de dégâts dévastateurs ! »",
            bonusCredits: 220,
            bonusUlt: 20,
          },
          {
            label: "« Personne ne résistera à notre équipe au complet ! »",
            reply:
              "« OUAIS ! Assaut Général boosté à +40% de dégâts — les Palais n'ont qu'à bien se tenir ! »",
            bonusCredits: 220,
            bonusUlt: 20,
          },
        ],
        passiveName: "Assaut Général MAX",
        passiveDesc: "+40% de dégâts sur l'Assaut Général (Boss en Choc) !",
      },
    ],
  },
};

export const TROPHIES: TrophyDef[] = [
  {
    id: "first_pr",
    icon: "🔀",
    name: "Premier Merge",
    desc: "Corriger et merger ta première Pull Request à l'École.",
    rewardCredits: 100,
  },
  {
    id: "bug_hunter",
    icon: "🐛",
    name: "Chasseur de Bugs",
    desc: "Patcher au moins 6 bugs dans le terminal Code Review.",
    rewardCredits: 120,
  },
  {
    id: "clean_coder",
    icon: "🏛️",
    name: "Architecte Senior",
    desc: "Valider 6 missions de Code Review différentes.",
    rewardCredits: 200,
  },
  {
    id: "chrono_ace",
    icon: "⏱️",
    name: "Cerveau Éclair",
    desc: "Réussir un Défi Chrono Dev avec au moins 600 points.",
    rewardCredits: 150,
  },
  {
    id: "training_s",
    icon: "🏅",
    name: "Athlète Rang S",
    desc: "Obtenir le Rang S sur un défi 3D du Cristal d'Entraînement.",
    rewardCredits: 150,
  },
  {
    id: "shop_chip",
    icon: "💎",
    name: "Cyber-Upgrade",
    desc: "Acheter et équiper une Puce à la Boutique Tech.",
    rewardCredits: 100,
  },
  {
    id: "confidant_max",
    icon: "🤝",
    name: "Lien Indestructible",
    desc: "Atteindre le Rang MAX (3) avec un Confidant.",
    rewardCredits: 180,
  },
  {
    id: "boss_slayer",
    icon: "🔥",
    name: "Briseur de Palais",
    desc: "Vaincre un Boss dans la Faille.",
    rewardCredits: 150,
  },
  {
    id: "all_out",
    icon: "💥",
    name: "C'est l'heure du Show !",
    desc: "Déclencher un Assaut Général sur un Boss en état de Choc.",
    rewardCredits: 140,
  },
  {
    id: "style_s",
    icon: "⚡",
    name: "Combattant Rang S",
    desc: "Atteindre le rang de Style S ou SSS en combat.",
    rewardCredits: 160,
  },
  {
    id: "boss_rush",
    icon: "👑",
    name: "Survivant du Boss Rush",
    desc: "Vaincre au moins 2 Boss d'affilée en mode Boss Rush.",
    rewardCredits: 240,
  },
  {
    id: "sandbox_coder",
    icon: "💻",
    name: "Hacker Sandbox",
    desc: "Valider un défi de code JavaScript en direct dans le Mini-IDE.",
    rewardCredits: 180,
  },
  {
    id: "dragon_slayer",
    icon: "🐉",
    name: "Tueur de Dragon Cyber",
    desc: "Vaincre le Dragon Cyber Oméga dans le Donjon 4.",
    rewardCredits: 320,
  },
  {
    id: "photo_artist",
    icon: "📸",
    name: "Photographe 3D",
    desc: "Capturer une photo souvenir depuis le Mode Photo 3D.",
    rewardCredits: 100,
  },
  {
    id: "neon_armorer",
    icon: "⚔️",
    name: "Armurier Néon",
    desc: "Forger et équiper une arme 3D à l'Armurerie.",
    rewardCredits: 160,
  },
  {
    id: "persona_summoner",
    icon: "🃏",
    name: "Invocateur d'Esprits",
    desc: "Ouvrir un Booster ou fusionner une Carte Esprit Dev.",
    rewardCredits: 180,
  },
  {
    id: "tower_climber",
    icon: "🗼",
    name: "Conquérant de la Tour",
    desc: "Atteindre au moins l'Étage 3 dans la Tour Infinie de la Faille.",
    rewardCredits: 280,
  },
  {
    id: "architect_s_plus",
    icon: "🌌",
    name: "Maître de la Singularité",
    desc: "Vaincre l'Architecte Zéro (Donjon 5) ou atteindre le rang Staff Dev.",
    rewardCredits: 350,
  },
];

export const WEAPONS: WeaponDef[] = [
  {
    id: "katana-cyber",
    name: "Katana Cyber-01",
    icon: "🗡️",
    shape: "katana",
    price: 0,
    colorHex: 0x00f5d4,
    cssHex: "#00f5d4",
    desc: "Lame standard équilibrée de l'Académie DEVONA.",
    bonusAtk: 0,
    critBonus: 0,
    atbRateMult: 1,
    burnDps: 0,
    lifestealOnCrit: 0,
    staggerBonusMult: 1,
  },
  {
    id: "katana-plasma",
    name: "Katana Plasma Rouge",
    icon: "🔥",
    shape: "plasma",
    price: 350,
    colorHex: 0xff2a6d,
    cssHex: "#ff2a6d",
    desc: "+14 ATQ · Inflige Brûlure Plasma (8 dégâts/sec sur le Boss).",
    bonusAtk: 14,
    critBonus: 0.05,
    atbRateMult: 1,
    burnDps: 8,
    lifestealOnCrit: 0,
    staggerBonusMult: 1,
  },
  {
    id: "blade-quantum",
    name: "Lame Quantique",
    icon: "⚡",
    shape: "quantum",
    price: 480,
    colorHex: 0xc084fc,
    cssHex: "#c084fc",
    desc: "+18 ATQ · +25% vitesse de charge ATB & +12% Critique.",
    bonusAtk: 18,
    critBonus: 0.12,
    atbRateMult: 1.25,
    burnDps: 0,
    lifestealOnCrit: 0,
    staggerBonusMult: 1,
  },
  {
    id: "saber-solar",
    name: "Sabre Solaire",
    icon: "☀️",
    shape: "solar",
    price: 560,
    colorHex: 0xffc300,
    cssHex: "#ffc300",
    desc: "+22 ATQ · Siphon Solaire (+6 PV à chaque Critique ou Finisher).",
    bonusAtk: 22,
    critBonus: 0.1,
    atbRateMult: 1,
    burnDps: 0,
    lifestealOnCrit: 6,
    staggerBonusMult: 1.1,
  },
  {
    id: "scythe-void",
    name: "Faux du Néant",
    icon: "🌙",
    shape: "scythe",
    price: 680,
    colorHex: 0xa855f7,
    cssHex: "#a855f7",
    desc: "+28 ATQ · +25% dégâts sur Boss en Choc & +15% Critique.",
    bonusAtk: 28,
    critBonus: 0.15,
    atbRateMult: 1.05,
    burnDps: 0,
    lifestealOnCrit: 0,
    staggerBonusMult: 1.25,
  },
  {
    id: "twin-prism",
    name: "Lame Prisme Oméga",
    icon: "🌈",
    shape: "prism",
    price: 850,
    colorHex: 0x22c55e,
    cssHex: "#22c55e",
    desc: "+35 ATQ · +20% Crit, Brûlure +10/s et +6 PV par Finisher !",
    bonusAtk: 35,
    critBonus: 0.2,
    atbRateMult: 1.18,
    burnDps: 10,
    lifestealOnCrit: 6,
    staggerBonusMult: 1.2,
  },
];

export const CARD_PACK_PRICE = 220;
export const FUSION_PRICE = 300;

export const PERSONA_CARDS: PersonaCardDef[] = [
  {
    id: "spirit-ts",
    name: "Architecte TypeScript",
    arcana: "I · LE MAGE",
    icon: "📘",
    rarity: "RARE",
    cssHex: "#38bdf8",
    desc: "+10 ATQ & +8% Critique sur toutes les attaques.",
    bonusAtk: 10,
    critBonus: 0.08,
  },
  {
    id: "spirit-docker",
    name: "Titan Docker",
    arcana: "IV · L'EMPEREUR",
    icon: "🐳",
    rarity: "COMMUN",
    cssHex: "#60a5fa",
    desc: "+35 PV Max & +15% dégâts sur l'Assaut Général.",
    bonusHp: 35,
    allOutDamageMult: 1.15,
  },
  {
    id: "spirit-git",
    name: "Chronomancien Git",
    arcana: "X · LA ROUE",
    icon: "🌿",
    rarity: "COMMUN",
    cssHex: "#f43f5e",
    desc: "+15% Crédits ¥ & +20% Gain d'Ultime en combat.",
    creditMult: 1.15,
    ultGainMult: 1.2,
  },
  {
    id: "spirit-async",
    name: "Spectre Async",
    arcana: "VII · LE CHARIOT",
    icon: "⚡",
    rarity: "RARE",
    cssHex: "#00f5d4",
    desc: "+22% vitesse ATB & fenêtre d'Esquive Parfaite +15%.",
    atbRateMult: 1.22,
    dodgeWindowMult: 1.15,
  },
  {
    id: "spirit-sql",
    name: "Oracle SQL",
    arcana: "II · LA PAPESSE",
    icon: "🔮",
    rarity: "RARE",
    cssHex: "#a855f7",
    desc: "+8 ATQ & +20% dégâts de Choc contre les Boss.",
    bonusAtk: 8,
    staggerBonusMult: 1.2,
  },
  {
    id: "spirit-rust",
    name: "Gardien Rust",
    arcana: "XI · LA FORCE",
    icon: "🦀",
    rarity: "ÉPIQUE",
    cssHex: "#f97316",
    desc: "+45 PV Max & -4 dégâts subis (mémoire inviolable).",
    bonusHp: 45,
    damageReduce: 4,
  },
  {
    id: "spirit-wasm",
    name: "Foudre WebAssembly",
    arcana: "XIX · LE SOLEIL",
    icon: "⚙️",
    rarity: "ÉPIQUE",
    cssHex: "#ffc300",
    desc: "+18 ATQ & +14% Critique natif ultra-rapide.",
    bonusAtk: 18,
    critBonus: 0.14,
  },
  {
    id: "spirit-regex",
    name: "Mage Regex",
    arcana: "XVIII · LA LUNE",
    icon: "✨",
    rarity: "ÉPIQUE",
    cssHex: "#ec4899",
    desc: "Brûlure +7/sec & +20% dégâts sur l'Attaque Ultime.",
    burnDps: 7,
    ultDamageMult: 1.2,
  },
  {
    id: "spirit-k8s",
    name: "Souverain Kubernetes",
    arcana: "XVII · L'ÉTOILE",
    icon: "☸️",
    rarity: "LÉGENDAIRE",
    cssHex: "#22c55e",
    desc: "Compagnon IA +45% puissance & +2 PV/sec en Style A+.",
    companionPowerMult: 1.45,
    styleRegenPerSec: 2,
  },
  {
    id: "spirit-singularity",
    name: "Esprit Singularité",
    arcana: "XXI · LE MONDE",
    icon: "🌌",
    rarity: "LÉGENDAIRE",
    cssHex: "#c084fc",
    desc: "FUSION EXCLUSIVE · +30 ATQ, +50 PV, +15% Crit & +25% Ultime !",
    fusionOnly: true,
    bonusAtk: 30,
    bonusHp: 50,
    critBonus: 0.15,
    ultDamageMult: 1.25,
  },
];

export function rollCardPack(owned: PersonaCardId[]): PersonaCardDef {
  const pool = PERSONA_CARDS.filter((c) => !c.fusionOnly);
  const r = Math.random();
  let targetRarity: CardRarity = "COMMUN";
  if (r > 0.88) targetRarity = "LÉGENDAIRE";
  else if (r > 0.6) targetRarity = "ÉPIQUE";
  else if (r > 0.28) targetRarity = "RARE";
  const bucket = pool.filter((c) => c.rarity === targetRarity);
  const preferUnowned = bucket.filter((c) => !owned.includes(c.id));
  const pickFrom = preferUnowned.length > 0 ? preferUnowned : bucket;
  return pickFrom[Math.floor(Math.random() * pickFrom.length)] ?? pool[0];
}

export const DRONE_STYLES: DroneDef[] = [
  {
    id: "cyber-cat",
    name: "Cyber-Chat",
    icon: "🐱",
    colorHex: 0x00f5d4,
    cssHex: "#00f5d4",
    desc: "Félin holo agile qui bondit sur les orbes d'XP et Crédits.",
  },
  {
    id: "holo-owl",
    name: "Chouette Holo",
    icon: "🦉",
    colorHex: 0xffc300,
    cssHex: "#ffc300",
    desc: "Gardienne dorée aux ailes battantes lumineuses.",
  },
  {
    id: "cubo-bot",
    name: "Cubo-Bot",
    icon: "🤖",
    colorHex: 0xc084fc,
    cssHex: "#c084fc",
    desc: "Drone cubique quantique à œil scanner violet.",
  },
];

export const CAMPUS_EVENTS: CampusEventDef[] = [
  {
    id: "ev-prod-fire",
    tag: "INCIDENT PROD · URGENCE",
    speaker: "Prof. Strategia",
    portrait: "assets/art/p3.webp",
    title: "🔥 Le serveur de l'Académie sature à 99% CPU !",
    prompt:
      "« Une boucle infinie tourne en prod avant la démo du Conseil ! Tu as 30 secondes pour décider comment réagir. »",
    choices: [
      {
        label: "⚡ Hotfix chirurgical + Profiling live (Risqué, gros gain)",
        outcome: "Coup de maître ! Le CPU retombe à 8% sous les applaudissements !",
        deltaXp: 110,
        deltaCredits: 220,
        deltaAtk: 6,
        deltaHp: 0,
      },
      {
        label: "🛡️ Rollback propre vers la release stable + Test",
        outcome: "Service rétabli zéro downtime ! Strategia salue ton calme.",
        deltaXp: 80,
        deltaCredits: 150,
        deltaAtk: 8,
        deltaHp: 15,
      },
      {
        label: "🤝 Appeler Nox & l'Escouade pour répartir la charge",
        outcome: "Travail d'équipe parfait ! Nox t'offre un Sérum Nano en prime.",
        deltaXp: 70,
        deltaCredits: 120,
        deltaAtk: 4,
        deltaHp: 20,
        grantPotion: true,
      },
    ],
  },
  {
    id: "ev-mystery-booster",
    tag: "TOIT-OBSERVATOIRE · MYSTÈRE",
    speaker: "Nox",
    portrait: "assets/art/p4.webp",
    title: "🃏 Un coffret de Cartes Esprits oublié sur le Toit",
    prompt:
      "« Regarde ce que j'ai trouvé près du planétarium : une capsule de données scellée de la Faille. On en fait quoi ? »",
    choices: [
      {
        label: "🔓 Décrypter la capsule (Carte Esprit gratuite !)",
        outcome: "La capsule s'ouvre dans un flash néon : une Carte Esprit rejoint ton deck !",
        deltaXp: 65,
        deltaCredits: 60,
        deltaAtk: 0,
        deltaHp: 0,
        grantCardPack: true,
      },
      {
        label: "💰 Revendre les métadonnées à la Boutique Tech",
        outcome: "Belle négociation ! Ta cagnotte de Crédits grimpe en flèche.",
        deltaXp: 55,
        deltaCredits: 320,
        deltaAtk: 0,
        deltaHp: 0,
      },
      {
        label: "⚔️ Absorber l'énergie dans ton arme 3D",
        outcome: "Ta lame vibre d'une puissance nouvelle : +10 ATQ permanente !",
        deltaXp: 75,
        deltaCredits: 80,
        deltaAtk: 10,
        deltaHp: 0,
      },
    ],
  },
  {
    id: "ev-hackathon",
    tag: "PLACE CENTRALE · HACKATHON",
    speaker: "Mina",
    portrait: "assets/art/p2.webp",
    title: "🏆 Mini-Hackathon Express sur la Place !",
    prompt:
      "« Un jury surprise vient de lancer un sprint de 2 heures pour construire un outil anti-bug. Quel rôle tu prends ? »",
    choices: [
      {
        label: "💻 Lead Backend & Algorithmes",
        outcome: "Ton algo passe tous les benchmarks en 2ms ! Prix technique remporté !",
        deltaXp: 120,
        deltaCredits: 240,
        deltaAtk: 5,
        deltaHp: 0,
      },
      {
        label: "🎨 Design UI & Expérience Joueur",
        outcome: "Le jury adore la fluidité mobile/PC ! Tu repars avec un joli bonus.",
        deltaXp: 90,
        deltaCredits: 210,
        deltaAtk: 4,
        deltaHp: 15,
      },
      {
        label: "🧪 QA, Tests Automatisés & Déploiement CI",
        outcome: "Zéro bug pendant la démo finale ! +25 PV Max et +1 Sérum.",
        deltaXp: 85,
        deltaCredits: 160,
        deltaAtk: 3,
        deltaHp: 25,
        grantPotion: true,
      },
    ],
  },
  {
    id: "ev-cafe-rush",
    tag: "REPAIRE CAFÉ · QUOTIDIEN",
    speaker: "Nox",
    portrait: "assets/art/p4.webp",
    title: "☕ La machine à expresso cyber est déréglée !",
    prompt:
      "« Elle tourne sous un vieux firmware C++ et verse des expressos quantiques... Tu m'aides à la flasher ? »",
    choices: [
      {
        label: "🔧 Réécrire le contrôleur PID proprement",
        outcome: "Le meilleur café de l'Académie ! Nox partage la recette du jour.",
        deltaXp: 95,
        deltaCredits: 190,
        deltaAtk: 6,
        deltaHp: 15,
      },
      {
        label: "⚡ Overclocker la pression à 150%",
        outcome: "Un double shot survolté ! Tu gagnes +11 ATQ et une dose d'énergie folle !",
        deltaXp: 85,
        deltaCredits: 130,
        deltaAtk: 11,
        deltaHp: 0,
      },
      {
        label: "🧪 Mettre en bouteille le sérum caféiné",
        outcome: "Tu récupères un Sérum Nano gratuit et +20 PV Max !",
        deltaXp: 70,
        deltaCredits: 140,
        deltaAtk: 2,
        deltaHp: 20,
        grantPotion: true,
      },
    ],
  },
  {
    id: "ev-anomaly-orb",
    tag: "FAILLE · ANOMALIE",
    speaker: "Soren",
    portrait: "assets/art/p1.webp",
    title: "🌌 Une micro-faille ouvre un coffre de données !",
    prompt:
      "« Mon scanner détecte une brèche instable juste devant le Cristal. On peut l'analyser ou la refermer vite ! »",
    choices: [
      {
        label: "🃏 Extraire un Esprit Dev de la brèche",
        outcome: "Un Esprit Dev se matérialise dans ta collection !",
        deltaXp: 75,
        deltaCredits: 70,
        deltaAtk: 2,
        deltaHp: 0,
        grantCardPack: true,
      },
      {
        label: "🛡️ Absorber l'onde de choc avec Soren",
        outcome: "Entraînement de titan ! +30 PV Max permanente !",
        deltaXp: 90,
        deltaCredits: 150,
        deltaAtk: 4,
        deltaHp: 30,
      },
      {
        label: "⚔️ Trancher la faille d'un seul coup net",
        outcome: "Coup parfait ! +9 ATQ et pluie de Crédits ¥ !",
        deltaXp: 100,
        deltaCredits: 210,
        deltaAtk: 9,
        deltaHp: 0,
      },
    ],
  },
  {
    id: "ev-legacy-code",
    tag: "ÉCOLE · ARCHIVES",
    speaker: "Prof. Strategia",
    portrait: "assets/art/p3.webp",
    title: "📜 Un grimoire de code Legacy de 1999 refait surface",
    prompt:
      "« Ce vieux module gère encore les portes du Campus, sans aucun test et avec des variables nommées x1, x2... »",
    choices: [
      {
        label: "🧪 Écrire des tests de caractérisation puis refactorer",
        outcome: "Refactoring d'orfèvre ! Grosse récompense d'XP et d'ATQ !",
        deltaXp: 130,
        deltaCredits: 200,
        deltaAtk: 7,
        deltaHp: 0,
      },
      {
        label: "📦 L'encapsuler derrière une interface propre (Adapter)",
        outcome: "Architecture Hexagonale exemplaire ! +180 ¥ et +20 PV.",
        deltaXp: 95,
        deltaCredits: 180,
        deltaAtk: 5,
        deltaHp: 20,
      },
      {
        label: "📚 Documenter les secrets du grimoire pour la promo",
        outcome: "Toute l'Académie te remercie : +260 ¥ et +85 XP !",
        deltaXp: 85,
        deltaCredits: 260,
        deltaAtk: 3,
        deltaHp: 10,
      },
    ],
  },
];

export const DEBUG_RUSH_BUGS: DebugRushBug[] = [
  {
    id: "dr-1",
    tag: "JS · COMPARAISON",
    title: "Score bloqué à '105' au lieu de 15",
    snippet: `const base = "10";\nconst bonus = 5;\nreturn base + bonus; // -> "105" !`,
    choices: [
      "return Number(base) + bonus;",
      "return base == bonus;",
      "return String(base) + bonus;",
    ],
    correctIdx: 0,
    why: "En JS, '+' concatène si un opérande est une string : Number(base) convertit proprement en nombre.",
  },
  {
    id: "dr-2",
    tag: "ASYNC · AWAIT",
    title: "La fonction retourne Promise { <pending> }",
    snippet: `async function getBoss() {\n  const res = fetch("/api/boss");\n  return res.json();\n}`,
    choices: [
      "Ajouter await devant fetch(...) : const res = await fetch(...);",
      "Remplacer async par static",
      "Supprimer return",
    ],
    correctIdx: 0,
    why: "fetch() renvoie une Promise : sans await, res.json n'existe pas sur la Promise.",
  },
  {
    id: "dr-3",
    tag: "SQL · AGRÉGATION",
    title: "Erreur SQL sur le filtre de moyenne",
    snippet: `SELECT team, AVG(score) AS avg_s\nFROM players\nWHERE AVG(score) > 80\nGROUP BY team;`,
    choices: [
      "Remplacer WHERE AVG(score) > 80 par HAVING AVG(score) > 80 après GROUP BY",
      "Mettre ORDER BY avant FROM",
      "Remplacer SELECT par INSERT",
    ],
    correctIdx: 0,
    why: "WHERE filtre les lignes avant groupement ; HAVING filtre le résultat des fonctions d'agrégation (AVG, COUNT...).",
  },
  {
    id: "dr-4",
    tag: "REGEX · ANCRAGE",
    title: "La regex accepte '12345abc' au lieu de 4 chiffres exacts",
    snippet: `const isPin = /\\d{4}/.test(input); // true pour "999999" !`,
    choices: [
      "Ancrer début et fin : /^\\d{4}$/.test(input)",
      "Ajouter le flag /g : /\\d{4}/g",
      "Utiliser /\\w{4}/",
    ],
    correctIdx: 0,
    why: "^ et $ imposent que toute la chaîne corresponde exactement à 4 chiffres.",
  },
  {
    id: "dr-5",
    tag: "JS · TRI NUMÉRIQUE",
    title: "[10, 2, 100] est trié en [10, 100, 2]",
    snippet: `const nums = [10, 2, 100];\nnums.sort(); // Tri lexicographique !`,
    choices: [
      "nums.sort((a, b) => a - b);",
      "nums.reverse();",
      "nums.sort(true);",
    ],
    correctIdx: 0,
    why: "Par défaut Array.sort() convertit en chaînes UTF-16 : il faut passer un comparateur numérique (a, b) => a - b.",
  },
  {
    id: "dr-6",
    tag: "MUTATION · REACT / STATE",
    title: "Le tableau original est muté par erreur",
    snippet: `function addHero(list, h) {\n  list.push(h);\n  return list;\n}`,
    choices: [
      "Retourner une copie immuable : return [...list, h];",
      "Utiliser list.pop(h);",
      "Utiliser delete list[0];",
    ],
    correctIdx: 0,
    why: "Le spread [...list, h] crée une nouvelle référence sans muter le tableau d'entrée.",
  },
  {
    id: "dr-7",
    tag: "TYPESCRIPT · NULLISH",
    title: "Le score 0 est remplacé par 100 par erreur !",
    snippet: `const score = player.score || 100; // Si score === 0 -> 100 !`,
    choices: [
      "Utiliser ?? (nullish coalescing) : player.score ?? 100",
      "Utiliser && : player.score && 100",
      "Utiliser !player.score",
    ],
    correctIdx: 0,
    why: "|| traite 0 et '' comme falsy, alors que ?? ne remplace que null et undefined.",
  },
  {
    id: "dr-8",
    tag: "CSS · OVERFLOW MOBILE",
    title: "Un bloc flex dépasse sur smartphone 390px",
    snippet: `.card { display: flex; }\n.card-text { white-space: nowrap; }`,
    choices: [
      "Ajouter min-width: 0 sur l'enfant flex + flex-wrap / overflow-wrap",
      "Mettre width: 2000px",
      "Mettre position: fixed sur chaque span",
    ],
    correctIdx: 0,
    why: "En Flexbox, les enfants ont min-width: auto par défaut ; min-width: 0 autorise le rétrécissement propre.",
  },
  {
    id: "dr-9",
    tag: "BOUCLE · OFF-BY-ONE",
    title: "Undefined lu à la dernière itération",
    snippet: `for (let i = 0; i <= items.length; i++) {\n  total += items[i].atk;\n}`,
    choices: [
      "Remplacer i <= items.length par i < items.length",
      "Commencer à i = 1",
      "Incrémenter i += 2",
    ],
    correctIdx: 0,
    why: "Les indices vont de 0 à length - 1 : items[items.length] est toujours undefined.",
  },
  {
    id: "dr-10",
    tag: "SÉCURITÉ · XSS",
    title: "Un pseudo utilisateur exécute du HTML arbitraire",
    snippet: `badgeEl.innerHTML = user.nickname; // Danger <img onerror=...> !`,
    choices: [
      "Utiliser badgeEl.textContent = user.nickname;",
      "Utiliser eval(user.nickname);",
      "Envelopper dans innerHTML += ...",
    ],
    correctIdx: 0,
    why: "textContent insère toujours du texte brut échappé, éliminant l'injection XSS.",
  },
  {
    id: "dr-11",
    tag: "JS · PROMISE.ALL",
    title: "Un échec fait perdre toutes les autres réponses",
    snippet: `// On veut garder les requêtes réussies même si 1 échoue :\nawait Promise.all([apiA(), apiB(), apiC()]);`,
    choices: [
      "Utiliser Promise.allSettled([apiA(), apiB(), apiC()])",
      "Utiliser Promise.reject(...)",
      "Appeler setTimeout(..., 0)",
    ],
    correctIdx: 0,
    why: "Promise.allSettled attend toutes les promesses et retourne le statut fulfilled ou rejected de chacune.",
  },
  {
    id: "dr-12",
    tag: "COMPLEXITÉ · SET",
    title: "Recherche lente O(n²) sur 50 000 IDs",
    snippet: `const found = ids.filter((id) => bannedList.includes(id));`,
    choices: [
      "Convertir en Set avant : const banned = new Set(bannedList); ids.filter(id => banned.has(id))",
      "Trier bannedList à chaque itération",
      "Dupliquer bannedList deux fois",
    ],
    correctIdx: 0,
    why: "Set.has() est en O(1) en moyenne contre O(n) pour Array.includes(), faisant passer l'algo de O(n²) à O(n).",
  },
];

export function computeDevRank(
  completedMissionsCount: number,
  completedSandboxesCount: number,
  chronoBest: number,
  debugRushBest: number,
): DevRankInfo {
  const points =
    completedMissionsCount * 20 +
    completedSandboxesCount * 25 +
    Math.floor(chronoBest / 40) +
    Math.floor(debugRushBest / 35);

  const tiers: {
    min: number;
    title: string;
    tier: string;
    icon: string;
    cssHex: string;
  }[] = [
    { min: 0, title: "Apprenti Dev", tier: "JUNIOR", icon: "🌱", cssHex: "#94a3b8" },
    { min: 60, title: "Dev Confirmé", tier: "MID", icon: "💻", cssHex: "#38bdf8" },
    { min: 150, title: "Ingénieur Senior", tier: "SENIOR", icon: "⚡", cssHex: "#00f5d4" },
    { min: 270, title: "Staff Engineer", tier: "STAFF", icon: "🛡️", cssHex: "#ffc300" },
    { min: 410, title: "Principal Tech Lead", tier: "PRINCIPAL", icon: "🔥", cssHex: "#f97316" },
    { min: 560, title: "Architecte S+", tier: "S+ LÉGENDE", icon: "🌌", cssHex: "#c084fc" },
  ];

  let idx = 0;
  for (let i = 0; i < tiers.length; i++) {
    if (points >= tiers[i].min) idx = i;
  }
  const cur = tiers[idx];
  const next = tiers[idx + 1];
  return {
    title: cur.title,
    tier: cur.tier,
    icon: cur.icon,
    cssHex: cur.cssHex,
    points,
    nextPoints: next ? next.min : cur.min,
    nextTitle: next ? next.title : "Rang MAX atteint !",
  };
}

export const CHRONO_QUESTIONS: ChronoQuestion[] = [
  {
    tag: "SOLID · SRP",
    question:
      "Que recommande le principe S (Responsabilité Unique / SRP) ?",
    choices: [
      "Mettre tout le programme dans une seule grande classe",
      "Une classe ou un module ne doit avoir qu'une seule raison métier de changer",
      "Une fonction ne doit jamais dépasser 1 ligne",
    ],
    correctIdx: 1,
    why: "Séparer calcul métier, sauvegarde SQL et envoi d'e-mail rend chaque module simple, clair et testable.",
  },
  {
    tag: "SOLID · OCP",
    question:
      "En quoi le pattern Strategy respecte-t-il le principe O (Ouvert / Fermé) ?",
    choices: [
      "Il interdit de créer de nouvelles classes",
      "On ajoute un nouveau comportement (classe) sans modifier le code appelant existant",
      "Il remplace toutes les interfaces par des switch",
    ],
    correctIdx: 1,
    why: "Ouvert à l'extension, fermé à la modification : ajouter une nouvelle arme ou remise ne casse pas l'existant.",
  },
  {
    tag: "SOLID · LSP",
    question:
      "Quel cas viole le principe L (Substitution de Liskov) ?",
    choices: [
      "Une sous-classe Pingouin hérite de OiseauVolant et lance 'Error: ne vole pas' dans voler()",
      "Deux classes implémentent la même interface Arme",
      "Une classe utilise un constructeur privé",
    ],
    correctIdx: 0,
    why: "Un sous-type doit toujours honorer le contrat de son parent sans piéger l'appelant avec une erreur inattendue.",
  },
  {
    tag: "SOLID · ISP",
    question:
      "Que préconise le principe I (Ségrégation d'Interfaces) ?",
    choices: [
      "Regrouper 30 méthodes dans une seule interface globale",
      "Préférer plusieurs petites interfaces ciblées pour qu'une classe n'implémente que ce qui lui sert",
      "Supprimer toutes les interfaces du projet",
    ],
    correctIdx: 1,
    why: "Des interfaces fines évitent qu'un Robot soit obligé d'implémenter une méthode manger() inutile.",
  },
  {
    tag: "SOLID · DIP",
    question:
      "Comment appliquer le principe D (Inversion de Dépendance) ?",
    choices: [
      "Instancier new SmtpClient() directement dans le service métier",
      "Faire dépendre le service métier d'une interface (ex: CanalEnvoi) injectée au constructeur",
      "Utiliser uniquement des variables globales",
    ],
    correctIdx: 1,
    why: "Injecter une abstraction découple le métier de la technique et permet de mocker facilement en test.",
  },
  {
    tag: "HEXAGONALE · PORTS",
    question:
      "En Architecture Hexagonale, dans quel sens pointent les dépendances ?",
    choices: [
      "Le Domaine importe directement PostgreSQL et Express",
      "Les Adapters (SQL, HTTP) dépendent des Ports définis par le Domaine au centre",
      "Le Domaine hérite de la classe Controller HTTP",
    ],
    correctIdx: 1,
    why: "C'est le cœur de l'Hexagonale : le Domaine ignore SQL/HTTP et expose ses Ports aux Adapters extérieurs.",
  },
  {
    tag: "HEXAGONALE · MAPPING",
    question:
      "Pourquoi un Adapter SQL ne doit-il pas renvoyer directement une ligne brute de BDD au Domaine ?",
    choices: [
      "Pour éviter de faire fuiter le schéma SQL (ex: password_hash) et garder le Domaine indépendant de l'ORM",
      "Parce que SQL ne supporte pas les objets",
      "Pour rendre les requêtes plus lentes",
    ],
    correctIdx: 0,
    why: "Mapper vers une entité Domaine protège la frontière : changer de BDD n'impacte jamais les règles métier.",
  },
  {
    tag: "ACID · ATOMICITÉ",
    question:
      "Que garantit l'Atomicité (le 'A' de ACID) lors d'un virement bancaire ?",
    choices: [
      "Le débit et le crédit réussissent ensemble, ou un ROLLBACK annule tout en cas d'erreur",
      "Le virement est toujours exécuté en moins de 1ms",
      "Les données sont compressées en ZIP",
    ],
    correctIdx: 0,
    why: "Tout ou rien : impossible de débiter un compte sans créditer l'autre si une panne survient entre les deux.",
  },
  {
    tag: "ACID · COHÉRENCE",
    question:
      "Comment une BDD SQL garantit-elle la Cohérence (le 'C' de ACID) sur un stock ?",
    choices: [
      "En laissant le frontend vérifier le stock",
      "Avec des contraintes en base : CHECK (stock >= 0), NOT NULL, UNIQUE et FOREIGN KEY",
      "En vidant la table chaque soir",
    ],
    correctIdx: 1,
    why: "Les contraintes SQL empêchent toute transaction de laisser la base dans un état invalide ou corrompu.",
  },
  {
    tag: "ACID · ISOLATION",
    question:
      "Deux joueurs achètent le dernier objet (stock=1) au même instant. Quelle technique garantit l'Isolation ('I') ?",
    choices: [
      "Un simple SELECT puis un UPDATE sans verrou",
      "Verrouiller la ligne avec SELECT ... FOR UPDATE ou un UPDATE atomique WHERE stock >= 1",
      "Ajouter un console.log() entre les deux requêtes",
    ],
    correctIdx: 1,
    why: "FOR UPDATE sérialise l'accès sur la ligne concernée et empêche la double vente (Lost Update).",
  },
  {
    tag: "ACID · DURABILITÉ",
    question:
      "Que garantit la Durabilité (le 'D' de ACID) une fois qu'un COMMIT réussit ?",
    choices: [
      "Les données validées survivent même à un crash serveur grâce au journal disque (WAL)",
      "Les données ne sont gardées qu'en RAM temporaire",
      "La table ne peut plus jamais être modifiée",
    ],
    correctIdx: 0,
    why: "Après un COMMIT confirmé, le SGBD a écrit la transaction sur stockage persistant (Write-Ahead Log).",
  },
  {
    tag: "CLEAN CODE",
    question:
      "Quelle pratique Clean Code élimine la 'Pyramide de la mort' (if imbriqués) et les bugs cachés ?",
    choices: [
      "Des garde-clauses (Early Return), des noms explicites et zéro mutation des paramètres",
      "Des variables d'une lettre (a, b, c) et des blocs catch {} vides",
      "Remplacer toutes les constantes par des nombres bruts (86400, 0.85)",
    ],
    correctIdx: 0,
    why: "Early Return aplatit le flux, les noms révèlent l'intention et l'immutabilité évite les effets de bord.",
  },
];

export function computeCombatPassives(
  confidants: Record<ConfidantId, number>,
  equippedChip: ChipId | null,
  unlockedTalents: Set<string> = new Set(),
  equippedWeapon: WeaponId = "katana-cyber",
  equippedCards: PersonaCardId[] = [],
  cardRanks: Partial<Record<PersonaCardId, number>> = {},
): CombatPassives {
  const chip = SHOP_CHIPS.find((c) => c.id === equippedChip) ?? null;
  const weapon = WEAPONS.find((w) => w.id === equippedWeapon) ?? WEAPONS[0];
  const has = (id: string) => unlockedTalents.has(id);

  let cardAtk = 0;
  let cardHp = 0;
  let cardDmgRed = 0;
  let cardCrit = 0;
  let cardAtbMult = 1;
  let cardDodgeMult = 1;
  let cardAllOutMult = 1;
  let cardCreditMult = 1;
  let cardUltGainMult = 1;
  let cardUltDmgMult = 1;
  let cardStaggerMult = 1;
  let cardCompMult = 1;
  let cardRegen = 0;
  let cardBurn = 0;

  for (const cid of equippedCards) {
    const def = PERSONA_CARDS.find((c) => c.id === cid);
    if (!def) continue;
    const rank = Math.max(1, cardRanks[cid] ?? 1);
    const scale = 1 + (rank - 1) * 0.25;
    if (def.bonusAtk) cardAtk += Math.round(def.bonusAtk * scale);
    if (def.bonusHp) cardHp += Math.round(def.bonusHp * scale);
    if (def.damageReduce) cardDmgRed += Math.round(def.damageReduce * scale);
    if (def.critBonus) cardCrit += def.critBonus * scale;
    if (def.atbRateMult) cardAtbMult *= 1 + (def.atbRateMult - 1) * scale;
    if (def.dodgeWindowMult) cardDodgeMult *= 1 + (def.dodgeWindowMult - 1) * scale;
    if (def.allOutDamageMult) cardAllOutMult *= 1 + (def.allOutDamageMult - 1) * scale;
    if (def.creditMult) cardCreditMult *= 1 + (def.creditMult - 1) * scale;
    if (def.ultGainMult) cardUltGainMult *= 1 + (def.ultGainMult - 1) * scale;
    if (def.ultDamageMult) cardUltDmgMult *= 1 + (def.ultDamageMult - 1) * scale;
    if (def.staggerBonusMult) cardStaggerMult *= 1 + (def.staggerBonusMult - 1) * scale;
    if (def.companionPowerMult) cardCompMult *= 1 + (def.companionPowerMult - 1) * scale;
    if (def.styleRegenPerSec) cardRegen += Math.round(def.styleRegenPerSec * scale);
    if (def.burnDps) cardBurn += Math.round(def.burnDps * scale);
  }

  return {
    atbCost: confidants.strategia >= 2 ? 85 : 100,
    atbRateMult:
      (chip ? chip.atbRateMult : 1) *
      (has("tech-1") ? 1.25 : 1) *
      weapon.atbRateMult *
      cardAtbMult,
    staggerBonusMult:
      (confidants.strategia >= 1 ? 1.2 : 1) *
      (chip ? chip.staggerBonusMult : 1) *
      weapon.staggerBonusMult *
      cardStaggerMult,
    assistCooldownMult: confidants.nox >= 2 ? 0.65 : 1,
    assistDamageMult: confidants.ally >= 1 ? 1.25 : 1,
    assistHeal: confidants.ally >= 2 ? 20 : 0,
    allOutDamageMult:
      (confidants.ally >= 3 ? 1.4 : 1) *
      (has("lame-3") ? 1.3 : 1) *
      cardAllOutMult,
    endureOnce: confidants.nox >= 3,
    weakHealBonus: confidants.strategia >= 3 ? 10 : 0,
    lifestealOnFinisher:
      (chip ? chip.lifestealOnFinisher : 0) + weapon.lifestealOnCrit,
    chipBonusAtk:
      (chip ? chip.bonusAtk : 0) +
      (has("lame-1") ? 12 : 0) +
      weapon.bonusAtk +
      cardAtk,
    chipBonusHp:
      (chip ? chip.bonusHp : 0) + (has("bastion-1") ? 45 : 0) + cardHp,
    chipDamageReduce:
      (chip ? chip.damageReduce : 0) + (has("bastion-1") ? 3 : 0) + cardDmgRed,
    critChance: Math.min(
      0.75,
      (has("lame-2") ? 0.22 : 0) + weapon.critBonus + cardCrit,
    ),
    ultDamageMult: (has("lame-3") ? 1.3 : 1) * cardUltDmgMult,
    dodgeWindowMult: (has("bastion-2") ? 1.4 : 1) * cardDodgeMult,
    styleRegenPerSec: (has("bastion-3") ? 3 : 0) + cardRegen,
    ultGainMult: (has("tech-1") ? 1.25 : 1) * cardUltGainMult,
    companionPowerMult: (has("tech-2") ? 1.4 : 1) * cardCompMult,
    creditMult: (has("tech-3") ? 1.25 : 1) * cardCreditMult,
    burnDps: weapon.burnDps + cardBurn,
    weaponLifesteal: weapon.lifestealOnCrit,
  };
}

export function loadSaveData(): SaveDataV1 | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;
    if (parsed.version !== 1) return null;
    const dayNum = typeof parsed.dayNumber === "number" ? parsed.dayNumber : 12;
    const weatherValid =
      parsed.weather === "clear" ||
      parsed.weather === "sakura" ||
      parsed.weather === "rain";
    const droneValid =
      parsed.droneStyle === "cyber-cat" ||
      parsed.droneStyle === "holo-owl" ||
      parsed.droneStyle === "cubo-bot";
    return {
      version: 1,
      heroIndex: typeof parsed.heroIndex === "number" ? parsed.heroIndex : 0,
      chapterIndex:
        typeof parsed.chapterIndex === "number" ? parsed.chapterIndex : 0,
      dayNumber: dayNum,
      weekdayIdx: typeof parsed.weekdayIdx === "number" ? parsed.weekdayIdx : 0,
      timeSlot:
        parsed.timeSlot === 0 || parsed.timeSlot === 1 || parsed.timeSlot === 2
          ? parsed.timeSlot
          : 0,
      weather: weatherValid ? parsed.weather! : "sakura",
      daysLeft: typeof parsed.daysLeft === "number" ? parsed.daysLeft : 5,
      level: typeof parsed.level === "number" ? parsed.level : 1,
      xp: typeof parsed.xp === "number" ? parsed.xp : 0,
      talentPoints:
        typeof parsed.talentPoints === "number" ? parsed.talentPoints : 1,
      unlockedTalents: Array.isArray(parsed.unlockedTalents)
        ? parsed.unlockedTalents
        : [],
      auraPresetId:
        typeof parsed.auraPresetId === "string" ? parsed.auraPresetId : "cyan",
      droneStyle: droneValid ? parsed.droneStyle! : "cyber-cat",
      ownedWeapons:
        Array.isArray(parsed.ownedWeapons) && parsed.ownedWeapons.length > 0
          ? parsed.ownedWeapons
          : ["katana-cyber"],
      equippedWeapon:
        typeof parsed.equippedWeapon === "string"
          ? (parsed.equippedWeapon as WeaponId)
          : "katana-cyber",
      ownedCards:
        Array.isArray(parsed.ownedCards) && parsed.ownedCards.length > 0
          ? parsed.ownedCards
          : ["spirit-ts", "spirit-docker"],
      cardRanks:
        parsed.cardRanks && typeof parsed.cardRanks === "object"
          ? parsed.cardRanks
          : { "spirit-ts": 1, "spirit-docker": 1 },
      equippedCards:
        Array.isArray(parsed.equippedCards)
          ? parsed.equippedCards.slice(0, 3)
          : ["spirit-ts", "spirit-docker"],
      campusEventDay:
        typeof parsed.campusEventDay === "number" ? parsed.campusEventDay : 0,
      bonusAtk: typeof parsed.bonusAtk === "number" ? parsed.bonusAtk : 0,
      bonusMaxHp: typeof parsed.bonusMaxHp === "number" ? parsed.bonusMaxHp : 0,
      bugsFixedTotal:
        typeof parsed.bugsFixedTotal === "number" ? parsed.bugsFixedTotal : 0,
      initialUltime:
        typeof parsed.initialUltime === "number" ? parsed.initialUltime : 35,
      credits: typeof parsed.credits === "number" ? parsed.credits : 150,
      nextMissionIdx:
        typeof parsed.nextMissionIdx === "number" ? parsed.nextMissionIdx : 0,
      completedMissions: Array.isArray(parsed.completedMissions)
        ? parsed.completedMissions
        : [],
      completedIncidents: Array.isArray(parsed.completedIncidents) ? parsed.completedIncidents.filter(id => typeof id === "string") : [],
      completedSandboxes: Array.isArray(parsed.completedSandboxes)
        ? parsed.completedSandboxes
        : [],
      dailyQuests:
        Array.isArray(parsed.dailyQuests) && parsed.dailyQuests.length > 0
          ? parsed.dailyQuests
          : generateDailyQuests(dayNum),
      dailyQuestDay:
        typeof parsed.dailyQuestDay === "number"
          ? parsed.dailyQuestDay
          : dayNum,
      confidants: {
        nox: parsed.confidants?.nox ?? 0,
        strategia: parsed.confidants?.strategia ?? 0,
        ally: parsed.confidants?.ally ?? 0,
      },
      inventory: {
        potion: parsed.inventory?.potion ?? 1,
        tonic: parsed.inventory?.tonic ?? 0,
        overdrive: parsed.inventory?.overdrive ?? 0,
      },
      ownedChips: Array.isArray(parsed.ownedChips) ? parsed.ownedChips : [],
      equippedChip: parsed.equippedChip ?? null,
      unlockedTrophies: Array.isArray(parsed.unlockedTrophies)
        ? parsed.unlockedTrophies
        : [],
      towerLeaderboard: Array.isArray(parsed.towerLeaderboard)
        ? parsed.towerLeaderboard.slice(0, 8)
        : [],
      stats: {
        bossesDefeated: parsed.stats?.bossesDefeated ?? 0,
        perfectDodges: parsed.stats?.perfectDodges ?? 0,
        allOutAttacks: parsed.stats?.allOutAttacks ?? 0,
        bestTrainingRank: parsed.stats?.bestTrainingRank ?? "-",
        bossRushBestWave: parsed.stats?.bossRushBestWave ?? 0,
        chronoBestScore: parsed.stats?.chronoBestScore ?? 0,
        debugRushBestScore: parsed.stats?.debugRushBestScore ?? 0,
        towerBestFloor: parsed.stats?.towerBestFloor ?? 0,
        orbsCollected: parsed.stats?.orbsCollected ?? 0,
      },
    };
  } catch {
    return null;
  }
}

export function writeSaveData(data: SaveDataV1): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted/private modes
  }
}

export function clearSaveData(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
