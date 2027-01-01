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
  bonusAtk: number;
  bonusMaxHp: number;
  bugsFixedTotal: number;
  initialUltime: number;
  credits: number;
  nextMissionIdx: number;
  completedMissions: number[];
  completedSandboxes: string[];
  dailyQuests: DailyQuestProgress[];
  dailyQuestDay: number;
  confidants: Record<ConfidantId, number>;
  inventory: Record<ConsumableId, number>;
  ownedChips: ChipId[];
  equippedChip: ChipId | null;
  unlockedTrophies: string[];
  stats: {
    bossesDefeated: number;
    perfectDodges: number;
    allOutAttacks: number;
    bestTrainingRank: string;
    bossRushBestWave: number;
    chronoBestScore: number;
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
];

export const CHRONO_QUESTIONS: ChronoQuestion[] = [
  {
    tag: "ASYNC / JS",
    question:
      "Comment lancer 3 requêtes fetch indépendantes en parallèle et attendre toutes leurs réponses ?",
    choices: [
      "await Promise.all([f1(), f2(), f3()])",
      "await f1(); await f2(); await f3();",
      "Promise.race([f1(), f2(), f3()])",
    ],
    correctIdx: 0,
    why: "Promise.all() exécute toutes les promesses en parallèle, alors que des await successifs les sérialisent.",
  },
  {
    tag: "SÉCURITÉ SQL",
    question:
      "Quelle pratique empêche efficacement une attaque par Injection SQL ?",
    choices: [
      "Supprimer les espaces avec .trim()",
      "Utiliser des requêtes paramétrées (prepared statements)",
      "Encoder la requête en Base64",
    ],
    correctIdx: 1,
    why: "Les requêtes paramétrées séparent strictement le code SQL des données utilisateur.",
  },
  {
    tag: "PATTERN STRATEGY",
    question:
      "Quel est le principal avantage du pattern Strategy par rapport à un gros switch/if ?",
    choices: [
      "Il supprime le besoin d'interfaces",
      "Ajouter un nouveau comportement ne modifie pas la classe appelante (Open/Closed)",
      "Il rend le code toujours 10x plus rapide en RAM",
    ],
    correctIdx: 1,
    why: "Strategy respecte le principe Open/Closed : on ajoute une nouvelle classe implémentant l'interface sans casser l'existant.",
  },
  {
    tag: "HEXAGONALE",
    question:
      "En Architecture Hexagonale, qui dépend de qui ?",
    choices: [
      "Le Domaine importe directement PostgreSQL et Express",
      "Les Adapters (SQL, HTTP) dépendent des Ports définis par le Domaine",
      "Le Domaine hérite de la classe Database",
    ],
    correctIdx: 1,
    why: "C'est l'inversion de dépendance : le cœur métier ignore la base de données et définit des Ports.",
  },
  {
    tag: "TESTS UNITAIRES",
    question:
      "Pourquoi un test qui appelle directement new Date() est-il souvent 'flaky' (instable) ?",
    choices: [
      "Parce que Date n'existe pas en TypeScript",
      "Son résultat change selon l'heure/fuseau : il faut injecter une horloge (Clock)",
      "Parce que les tests ne peuvent pas lire la mémoire",
    ],
    correctIdx: 1,
    why: "Injecter une horloge contrôlable rend le test 100% déterministe, même à minuit le 31 décembre.",
  },
  {
    tag: "HTTP & REST",
    question:
      "Quel code HTTP indique qu'un client n'est pas authentifié (token manquant ou expiré) ?",
    choices: ["401 Unauthorized", "404 Not Found", "502 Bad Gateway"],
    correctIdx: 0,
    why: "401 signifie non authentifié (identité inconnue), tandis que 403 signifie authentifié mais sans droits.",
  },
  {
    tag: "GIT",
    question:
      "Tu veux annuler proprement un commit déjà poussé sur main sans réécrire l'historique partagé. Quelle commande ?",
    choices: ["git reset --hard HEAD~1 && git push -f", "git revert <sha>", "git clean -fd"],
    correctIdx: 1,
    why: "git revert crée un nouveau commit inverse sans casser l'historique de l'équipe.",
  },
  {
    tag: "TYPESCRIPT",
    question:
      "Quelle est la différence clé entre 'unknown' et 'any' en TypeScript ?",
    choices: [
      "unknown force à vérifier le type (narrowing) avant utilisation, contrairement à any",
      "any est plus strict que unknown",
      "Aucune différence à la compilation",
    ],
    correctIdx: 0,
    why: "unknown est type-safe : TypeScript t'oblige à valider la forme de la donnée avant d'y accéder.",
  },
  {
    tag: "PERFORMANCE WEB",
    question:
      "Que risque-t-on si on ajoute window.addEventListener(...) dans un composant sans removeEventListener au démontage ?",
    choices: [
      "Une fuite mémoire et des callbacks dupliqués",
      "Le navigateur bloque CSS automatiquement",
      "Rien, le DOM supprime tous les listeners de window",
    ],
    correctIdx: 0,
    why: "Les références gardées sur window empêchent le Garbage Collector de libérer le composant.",
  },
  {
    tag: "SÉCURITÉ AUTH",
    question:
      "Comment doit-on stocker les mots de passe utilisateurs en base de données ?",
    choices: [
      "En clair dans une colonne chiffrée en Base64",
      "Hachés avec un algorithme lent et salé (Argon2 ou bcrypt)",
      "Avec un simple MD5 sans sel",
    ],
    correctIdx: 1,
    why: "Argon2 et bcrypt incluent un sel unique et un coût calculatoire résistant aux attaques par force brute.",
  },
  {
    tag: "JAVA / COLLECTIONS",
    question:
      "Pourquoi supprimer un élément dans une ArrayList pendant une boucle for-each lance ConcurrentModificationException ?",
    choices: [
      "L'itérateur détecte que la structure a changé sans passer par iterator.remove() ou removeIf()",
      "Les ArrayList sont immuables en Java",
      "Le CPU manque de threads",
    ],
    correctIdx: 0,
    why: "L'itérateur fail-fast vérifie modCount : utilise list.removeIf(...) ou iterator.remove().",
  },
  {
    tag: "SOLID · SRP",
    question:
      "Que recommande le principe de Responsabilité Unique (Single Responsibility Principle) ?",
    choices: [
      "Mettre tout le programme dans un seul fichier main",
      "Une classe ou un module ne doit avoir qu'une seule raison métier de changer",
      "Une fonction ne doit contenir qu'une seule ligne",
    ],
    correctIdx: 1,
    why: "Séparer calcul métier, persistance et envoi d'e-mail rend chaque module testable et maintenable.",
  },
];

export function computeCombatPassives(
  confidants: Record<ConfidantId, number>,
  equippedChip: ChipId | null,
  unlockedTalents: Set<string> = new Set(),
): CombatPassives {
  const chip = SHOP_CHIPS.find((c) => c.id === equippedChip) ?? null;
  const has = (id: string) => unlockedTalents.has(id);
  return {
    atbCost: confidants.strategia >= 2 ? 85 : 100,
    atbRateMult: (chip ? chip.atbRateMult : 1) * (has("tech-1") ? 1.25 : 1),
    staggerBonusMult:
      (confidants.strategia >= 1 ? 1.2 : 1) *
      (chip ? chip.staggerBonusMult : 1),
    assistCooldownMult: confidants.nox >= 2 ? 0.65 : 1,
    assistDamageMult: confidants.ally >= 1 ? 1.25 : 1,
    assistHeal: confidants.ally >= 2 ? 20 : 0,
    allOutDamageMult:
      (confidants.ally >= 3 ? 1.4 : 1) * (has("lame-3") ? 1.3 : 1),
    endureOnce: confidants.nox >= 3,
    weakHealBonus: confidants.strategia >= 3 ? 10 : 0,
    lifestealOnFinisher: chip ? chip.lifestealOnFinisher : 0,
    chipBonusAtk: (chip ? chip.bonusAtk : 0) + (has("lame-1") ? 12 : 0),
    chipBonusHp: (chip ? chip.bonusHp : 0) + (has("bastion-1") ? 45 : 0),
    chipDamageReduce:
      (chip ? chip.damageReduce : 0) + (has("bastion-1") ? 3 : 0),
    critChance: has("lame-2") ? 0.22 : 0,
    ultDamageMult: has("lame-3") ? 1.3 : 1,
    dodgeWindowMult: has("bastion-2") ? 1.4 : 1,
    styleRegenPerSec: has("bastion-3") ? 3 : 0,
    ultGainMult: has("tech-1") ? 1.25 : 1,
    companionPowerMult: has("tech-2") ? 1.4 : 1,
    creditMult: has("tech-3") ? 1.25 : 1,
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
      stats: {
        bossesDefeated: parsed.stats?.bossesDefeated ?? 0,
        perfectDodges: parsed.stats?.perfectDodges ?? 0,
        allOutAttacks: parsed.stats?.allOutAttacks ?? 0,
        bestTrainingRank: parsed.stats?.bestTrainingRank ?? "-",
        bossRushBestWave: parsed.stats?.bossRushBestWave ?? 0,
        chronoBestScore: parsed.stats?.chronoBestScore ?? 0,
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
