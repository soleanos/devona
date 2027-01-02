import { Story } from "./game/story";
import { INCIDENTS, IncidentDesk } from "./game/incidents";
import { executeSandbox } from "./game/sandbox-runner";
import { high, eco } from "./world/realism";
import { lens } from "./world/lens";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import "./style.css";
import { setupMobileTitle, showHero, coveredTitle } from "./mobile";
import {
  CHAPTERS,
  HEROES,
  SIMPLE_MOVES,
  TIME_SLOTS,
  TimeSlot,
  WEATHER_CONFIGS,
  WEEKDAYS,
  WeatherId,
  ZoneId,
  createBossRushChapter,
  createTowerFloorChapter,
} from "./game/data";
import {
  CODE_REVIEW_MISSIONS,
  COURSE_CATEGORIES,
  CodeLine,
  CodeReviewMission,
  CourseCategory,
} from "./game/lessons";
import {
  SANDBOX_CHALLENGES,
  SandboxChallenge,
} from "./game/sandbox";
import {
  AURA_PRESETS,
  CAMPUS_EVENTS,
  CARD_PACK_PRICE,
  CHRONO_QUESTIONS,
  CONFIDANTS,
  CampusEventChoice,
  CampusEventDef,
  ChipId,
  ChronoQuestion,
  ConfidantChoice,
  ConfidantId,
  ConsumableId,
  DAILY_QUEST_POOL,
  DEBUG_RUSH_BUGS,
  DRONE_STYLES,
  DailyQuestProgress,
  DebugRushBug,
  DroneStyleId,
  FUSION_PRICE,
  MAX_LEVEL,
  PERSONA_CARDS,
  PersonaCardId,
  QuestEventKind,
  SHOP_CHIPS,
  SHOP_CONSUMABLES,
  SaveDataV1,
  TALENTS,
  TROPHIES,
  TowerRunRecord,
  WEAPONS,
  WeaponDef,
  WeaponId,
  clearSaveData,
  computeCombatPassives,
  computeDevRank,
  generateDailyQuests,
  loadSaveData,
  rollCardPack,
  writeSaveData,
  xpNeededForLevel,
} from "./game/systems";
import { JukeboxMode, SoundEngine } from "./audio/sound";
import {
  CampusWorld,
  TrainingMode,
  TrainingState,
  ZoneInteractable,
} from "./world/campus";
import { CombatArena, FloatingPop } from "./combat/arena";

type GameMode = "title" | "campus" | "combat";
type CarnetTab =
  | "courses"
  | "talents"
  | "quests"
  | "shop"
  | "confidants"
  | "trophies";
type BuildSubTab = "tree" | "cards" | "style";

const ZONE_LABELS: Record<ZoneId, string> = {
  plaza: "🏛️ PLACE CENTRALE",
  school: "🏫 L'ÉCOLE (CODE REVIEW)",
  hideout: "☕ REPAIRE CAFÉ",
  rooftop: "🔭 TOIT-OBSERVATOIRE",
};

class DevonaGame {
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private prepareLens?: ReturnType<typeof lens>;
  private studio!: THREE.Texture;
  private bloomPass: UnrealBloomPass;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private sound = new SoundEngine();
  private story: Story;

  private mode: GameMode = "title";
  private heroIndex = 0;
  private chapterIndex = 0;
  private customModelUrl: string | undefined = undefined;

  // Persona 5 Royal Planning, XP/Talents, Armory, Persona Cards, Drone, Weather, Credits & Trophies
  private dayNumber = 12;
  private weekdayIdx = 0;
  private timeSlot: TimeSlot = 0;
  private weather: WeatherId = "sakura";
  private daysLeft = CHAPTERS[0].deadlineDays;
  private level = 1;
  private xp = 0;
  private talentPoints = 1;
  private unlockedTalents = new Set<string>();
  private auraPresetId = "cyan";
  private droneStyle: DroneStyleId = "cyber-cat";
  private ownedWeapons = new Set<WeaponId>(["katana-cyber"]);
  private equippedWeapon: WeaponId = "katana-cyber";
  private ownedCards = new Set<PersonaCardId>(["spirit-ts", "spirit-docker"]);
  private cardRanks: Partial<Record<PersonaCardId, number>> = {
    "spirit-ts": 1,
    "spirit-docker": 1,
  };
  private equippedCards: PersonaCardId[] = ["spirit-ts", "spirit-docker"];
  private campusEventDay = 0;
  private towerLeaderboard: TowerRunRecord[] = [];
  private bonusAtk = 0;
  private bonusMaxHp = 0;
  private bugsFixedTotal = 0;
  private initialUltime = 35;
  private credits = 150;
  private completedSandboxes = new Set<string>();
  private completedIncidents = new Set<string>();
  private incidentDesk = new IncidentDesk((id) => {
    if (this.completedIncidents.has(id)) return;
    this.completedIncidents.add(id);
    this.addCredits(180);
    this.gainXp(120);
    this.persistSave();
    this.refreshCalendarHud();
    this.showToast("🛠️", "Incident résolu !", "+120 XP · crédits de production");
  }, (id) => this.completedIncidents.has(id));
  private dailyQuests: DailyQuestProgress[] = generateDailyQuests(12);
  private dailyQuestDay = 12;
  private confidants: Record<ConfidantId, number> = {
    nox: 0,
    strategia: 0,
    ally: 0,
  };
  private inventory: Record<ConsumableId, number> = {
    potion: 1,
    tonic: 0,
    overdrive: 0,
  };
  private ownedChips = new Set<ChipId>();
  private equippedChip: ChipId | null = null;
  private unlockedTrophies = new Set<string>();
  private stats: SaveDataV1["stats"] = {
    bossesDefeated: 0,
    perfectDodges: 0,
    allOutAttacks: 0,
    bestTrainingRank: "-",
    bossRushBestWave: 0,
    chronoBestScore: 0,
    debugRushBestScore: 0,
    towerBestFloor: 0,
    orbsCollected: 0,
  };
  private hasSavedRun = false;

  // Boss Rush & Infinite Tower Mode state
  private bossRushActive = false;
  private bossRushWave = 1;
  private bossRushCarryHp: number | undefined = undefined;
  private towerActive = false;
  private towerFloor = 1;
  private towerCarryHp: number | undefined = undefined;
  private combatOutcomeProcessed = false;

  // Carnet, Build Sub-Tab, Confidant, Sandbox IDE, Debug Rush, Campus Event & Chrono state
  private activeCarnetTab: CarnetTab = "courses";
  private activeBuildSubTab: BuildSubTab = "tree";
  private activeCourseFilter: CourseCategory | "all" = "all";
  private activeConfidantId: ConfidantId | null = null;
  private pendingConfidantChoice: ConfidantChoice | null = null;
  private activeSandbox: SandboxChallenge = SANDBOX_CHALLENGES[0];
  private sandboxPassed = false;
  private chronoActive = false;
  private chronoTimeLeft = 60;
  private chronoScore = 0;
  private chronoStreak = 1;
  private chronoIdx = 0;
  private chronoDeck: ChronoQuestion[] = [];
  private chronoLocked = false;

  private debugRushActive = false;
  private debugRushTimeLeft = 60;
  private debugRushScore = 0;
  private debugRushCombo = 1;
  private debugRushFixed = 0;
  private debugRushIdx = 0;
  private debugRushDeck: DebugRushBug[] = [];
  private debugRushLocked = false;

  private activeCampusEvent: CampusEventDef | null = null;
  private pendingEventChoice: CampusEventChoice | null = null;

  // Interactive Code Review / Bug Hunt & Training state
  private nextMissionIdx = 0;
  private completedMissions = new Set<number>();
  private activeMission: CodeReviewMission | null = null;
  private activeMissionIsReview = false;
  private patchedLineNums = new Set<number>();
  private inspectingLineNum: number | null = null;
  private pendingTrainingResult: TrainingState | null = null;
  private selectedTrainingMode: TrainingMode = "crystals";

  private campus: CampusWorld;
  private combat: CombatArena | null = null;
  private activeInteractable: ZoneInteractable | null = null;
  private dialogueOpen = false;
  private mapOpen = false;
  private lessonOpen = false;
  private notebookOpen = false;
  private trainingPickerOpen = false;
  private trainingResultOpen = false;

  // Input state
  private keys = new Set<string>();
  private camPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private prevPadButtons: boolean[] = [];

  // Mobile Virtual Analog Joystick & Hold-to-Combo state
  private joyPointerId: number | null = null;
  private joyCenterX = 0;
  private joyCenterY = 0;
  private joyMoveX = 0;
  private joyMoveZ = 0;
  private joySprint = false;
  private strikeHeld = false;
  private strikePointerId: number | null = null;

  // DOM refs
  private elFlash = document.getElementById("transition-flash")!;
  private elTitle = document.getElementById("title-screen")!;
  private elCampusHud = document.getElementById("campus-hud")!;
  private elCombatHud = document.getElementById("combat-hud")!;
  private elBackCampus = document.getElementById("btn-back-campus")!;
  private elMapBtn = document.getElementById("btn-map")!;
  private elNotebookBtn = document.getElementById("btn-notebook")!;
  private elMapModal = document.getElementById("map-modal")!;
  private elLessonModal = document.getElementById("lesson-modal")!;
  private elNotebookModal = document.getElementById("notebook-modal")!;
  private elConfDialog = document.getElementById(
    "confidant-dialog",
  ) as HTMLDialogElement;
  private elChronoDialog = document.getElementById(
    "chrono-dialog",
  ) as HTMLDialogElement;
  private elSandboxDialog = document.getElementById(
    "sandbox-dialog",
  ) as HTMLDialogElement;
  private elDebugRushDialog = document.getElementById(
    "debugrush-dialog",
  ) as HTMLDialogElement;
  private elEventDialog = document.getElementById(
    "event-dialog",
  ) as HTMLDialogElement;
  private elGuideDialog = document.getElementById(
    "guide-dialog",
  ) as HTMLDialogElement;
  private elHelpBtn = document.getElementById("btn-help")!;
  private elPhotoHud = document.getElementById("photo-hud")!;
  private elToastRegion = document.getElementById("toast-region")!;
  private elRadarCanvas = document.getElementById(
    "campus-radar-canvas",
  ) as HTMLCanvasElement;
  private elLessonVideo = document.getElementById(
    "lesson-video",
  ) as HTMLVideoElement;
  private elSoundBtn = document.getElementById("btn-sound")!;
  private elPrompt = document.getElementById("interact-prompt")!;
  private elPromptLabel = document.getElementById("prompt-label")!;
  private elPromptSub = document.getElementById("prompt-sub")!;
  private elTouchInteract = document.getElementById("btn-touch-interact")!;
  private elTouchInteractIco = document.getElementById("touch-interact-ico")!;
  private elTouchInteractLbl = document.getElementById("touch-interact-lbl")!;
  private elTouchStrike = document.getElementById("btn-touch-strike")!;
  private elTrainingPicker = document.getElementById("training-picker")!;
  private elTrainingHud = document.getElementById("training-hud")!;
  private elTrainingResult = document.getElementById("training-result")!;
  private elJoyZone = document.getElementById("touch-joystick-zone")!;
  private elJoyBase = document.getElementById("joystick-base")!;
  private elJoyKnob = document.getElementById("joystick-knob")!;
  private elDialogue = document.getElementById("dialogue-box")!;
  private elTimeFlip = document.getElementById("time-transition")!;
  private elFloating = document.getElementById("floating-layer")!;
  private elCutIn = document.getElementById("cutin-overlay")!;
  private elCutInPortrait = document.getElementById(
    "cutin-portrait",
  ) as HTMLImageElement;
  private elCutInLabel = document.getElementById("cutin-label")!;
  private elResult = document.getElementById("combat-result")!;

  private clock = new THREE.Clock();
  private elapsed = 0;
  private radarLast = -1;
  private frameSample = 0;
  private frameCount = 0;
  private pixelRatio = 1;
  private pixelCeiling = 1;
  private adjustQuality(rawDt: number) {
    if (eco || document.hidden || rawDt > 2 || rawDt <= 0) return;
    this.frameSample += rawDt;
    this.frameCount++;
    if (this.frameSample < 2.5) return;
    const fps = this.frameCount / this.frameSample;
    this.frameSample = 0;
    this.frameCount = 0;
    const target = high ? 50 : 30;
    const next = fps < target * 0.8
      ? Math.max(Math.min(0.65, this.pixelCeiling), this.pixelRatio - 0.15)
      : fps > target + 7 ? Math.min(this.pixelCeiling, this.pixelRatio + 0.1) : this.pixelRatio;
    if (Math.abs(next - this.pixelRatio) < 0.05) return;
    this.pixelRatio = next;
    this.renderer.setPixelRatio(next);
    this.composer.setPixelRatio(next);
  }

  constructor() {
    this.hydrateSaveData();

    const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.pixelCeiling = Math.min(window.devicePixelRatio, high ? 1.75 : eco ? 1 : 1.25);
    this.pixelRatio = this.pixelCeiling;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = !eco;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.78;

    document.body.dataset.mode = "title";

    // Reveal touch controls ONLY on actual touch devices (never on PC desktop!)
    window.addEventListener(
      "touchstart",
      () => document.body.classList.add("touch-device"),
      { once: true, passive: true },
    );

    // Progressive-enhancement fallback for <dialog closedby="any"> on browsers without closedBy
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent, d: HTMLDialogElement) => {
        const r = d.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      document
        .querySelectorAll<HTMLDialogElement>('dialog[closedby="any"]')
        .forEach((d) => {
          let pressedOut = false;
          d.addEventListener("pointerdown", (e) => {
            pressedOut = outside(e, d);
          });
          d.addEventListener("pointerup", (e) => {
            if (pressedOut && outside(e, d)) d.close();
          });
        });
    }

    // Real PBR / HDR Studio Environment Lighting via PMREMGenerator + RoomEnvironment!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.studio = this.scene.environment;
    pmrem.dispose();

    this.scene.background = new THREE.Color(0x5fa8e6);
    this.scene.fog = new THREE.FogExp2(0x8bc2eb, 0.0082);

    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      220,
    );

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.14,
      0.34,
      0.94,
    );
    if (!eco) this.prepareLens = lens(this.composer, this.camera);
    this.bloomPass.enabled = !eco;
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.campus = new CampusWorld(HEROES[this.heroIndex]);
    this.campus.applyWeather(this.weather);
    this.campus.setHeroAura(this.getSelectedAuraHex());
    this.campus.setDroneStyle(this.droneStyle);
    const startWeapon = this.getEquippedWeaponDef();
    this.campus.setHeroWeapon(startWeapon.shape, startWeapon.colorHex);
    this.campus.onOrbCollected = (xpGain, yenGain) => {
      this.stats.orbsCollected++;
      const yen = this.addCredits(yenGain);
      this.gainXp(xpGain);
      this.refreshCalendarHud();
      this.showToast(
        "🐾",
        `Drone : Orbe collecté !`,
        `+${xpGain} XP & +¥${yen} Crédits (Total orbes : ${this.stats.orbsCollected})`,
      );
    };
    this.campus.onTrainingUpdate = (st) => this.updateTrainingHud(st);
    this.campus.onTrainingComplete = (st) => this.showTrainingResult(st);
    this.campus.onTrainingSfx = (kind) => {
      if (kind === "hit") this.sound.slash(true);
      else if (kind === "dash" || kind === "jump") this.sound.uiClick();
      else if (kind === "hurt") this.sound.hitPlayer();
      else this.sound.terminalSync();
    };
    this.scene.add(this.campus.group);

    this.story = new Story(this.sound, () => {
      this.keys.clear();
      this.joyMoveX = this.joyMoveZ = 0;
      this.joySprint = false;
    });
    document.getElementById("btn-story")!.onclick = () => this.story.start(this.campus.player);
    setupMobileTitle();
    this.buildHeroSelector();
    this.refreshTitleSaveUi();
    this.bindEvents();
    this.bindTouchJoystick();
    this.bindCustomModelImport();
    this.refreshCalendarHud();
    this.animate();
  }

  private get anyModalOpen(): boolean {
    return (
      this.dialogueOpen ||
      this.mapOpen ||
      this.lessonOpen ||
      this.notebookOpen ||
      this.trainingPickerOpen ||
      this.trainingResultOpen ||
      this.elConfDialog.open ||
      this.elChronoDialog.open ||
      this.elSandboxDialog.open ||
      this.elDebugRushDialog.open ||
      this.elEventDialog.open ||
      this.elGuideDialog.open || this.incidentDesk.dialog.open
    );
  }

  private hydrateSaveData() {
    const saved = loadSaveData();
    if (!saved) return;
    this.hasSavedRun = true;
    this.heroIndex = Math.max(0, Math.min(HEROES.length - 1, saved.heroIndex));
    this.chapterIndex = Math.max(
      0,
      Math.min(CHAPTERS.length - 1, saved.chapterIndex),
    );
    this.dayNumber = saved.dayNumber;
    this.weekdayIdx = saved.weekdayIdx;
    this.timeSlot = saved.timeSlot;
    this.weather = saved.weather;
    this.daysLeft = saved.daysLeft;
    this.level = saved.level;
    this.xp = saved.xp;
    this.talentPoints = saved.talentPoints;
    this.unlockedTalents = new Set(saved.unlockedTalents);
    this.auraPresetId = saved.auraPresetId;
    this.droneStyle = saved.droneStyle;
    this.ownedWeapons = new Set(saved.ownedWeapons);
    this.equippedWeapon = saved.equippedWeapon;
    this.ownedCards = new Set(saved.ownedCards);
    this.cardRanks = { ...saved.cardRanks };
    this.equippedCards = [...saved.equippedCards].slice(0, 3);
    this.campusEventDay = saved.campusEventDay;
    this.towerLeaderboard = [...saved.towerLeaderboard];
    this.bonusAtk = saved.bonusAtk;
    this.bonusMaxHp = saved.bonusMaxHp;
    this.bugsFixedTotal = saved.bugsFixedTotal;
    this.initialUltime = saved.initialUltime;
    this.credits = saved.credits;
    this.nextMissionIdx = saved.nextMissionIdx;
    this.completedMissions = new Set(saved.completedMissions);
    this.completedSandboxes = new Set(saved.completedSandboxes);
    this.completedIncidents = new Set(saved.completedIncidents);
    this.dailyQuests = saved.dailyQuests;
    this.dailyQuestDay = saved.dailyQuestDay;
    this.confidants = { ...saved.confidants };
    this.inventory = { ...saved.inventory };
    this.ownedChips = new Set(saved.ownedChips);
    this.equippedChip = saved.equippedChip;
    this.unlockedTrophies = new Set(saved.unlockedTrophies);
    this.stats = { ...saved.stats };
  }

  private persistSave() {
    this.hasSavedRun = true;
    writeSaveData({
      version: 1,
      heroIndex: this.heroIndex,
      chapterIndex: this.chapterIndex,
      dayNumber: this.dayNumber,
      weekdayIdx: this.weekdayIdx,
      timeSlot: this.timeSlot,
      weather: this.weather,
      daysLeft: this.daysLeft,
      level: this.level,
      xp: this.xp,
      talentPoints: this.talentPoints,
      unlockedTalents: Array.from(this.unlockedTalents),
      auraPresetId: this.auraPresetId,
      droneStyle: this.droneStyle,
      ownedWeapons: Array.from(this.ownedWeapons),
      equippedWeapon: this.equippedWeapon,
      ownedCards: Array.from(this.ownedCards),
      cardRanks: { ...this.cardRanks },
      equippedCards: [...this.equippedCards],
      campusEventDay: this.campusEventDay,
      towerLeaderboard: [...this.towerLeaderboard],
      bonusAtk: this.bonusAtk,
      bonusMaxHp: this.bonusMaxHp,
      bugsFixedTotal: this.bugsFixedTotal,
      initialUltime: this.initialUltime,
      credits: this.credits,
      nextMissionIdx: this.nextMissionIdx,
      completedMissions: Array.from(this.completedMissions),
      completedSandboxes: Array.from(this.completedSandboxes),
      completedIncidents: Array.from(this.completedIncidents),
      dailyQuests: this.dailyQuests,
      dailyQuestDay: this.dailyQuestDay,
      confidants: { ...this.confidants },
      inventory: { ...this.inventory },
      ownedChips: Array.from(this.ownedChips),
      equippedChip: this.equippedChip,
      unlockedTrophies: Array.from(this.unlockedTrophies),
      stats: { ...this.stats },
    });
    this.refreshTitleSaveUi();
  }

  private resetSave() {
    clearSaveData();
    this.hasSavedRun = false;
    this.chapterIndex = 0;
    this.dayNumber = 12;
    this.weekdayIdx = 0;
    this.timeSlot = 0;
    this.weather = "sakura";
    this.daysLeft = CHAPTERS[0].deadlineDays;
    this.level = 1;
    this.xp = 0;
    this.talentPoints = 1;
    this.unlockedTalents.clear();
    this.auraPresetId = "cyan";
    this.droneStyle = "cyber-cat";
    this.ownedWeapons = new Set<WeaponId>(["katana-cyber"]);
    this.equippedWeapon = "katana-cyber";
    this.ownedCards = new Set<PersonaCardId>(["spirit-ts", "spirit-docker"]);
    this.cardRanks = { "spirit-ts": 1, "spirit-docker": 1 };
    this.equippedCards = ["spirit-ts", "spirit-docker"];
    this.campusEventDay = 0;
    this.towerLeaderboard = [];
    this.bonusAtk = 0;
    this.bonusMaxHp = 0;
    this.bugsFixedTotal = 0;
    this.initialUltime = 35;
    this.credits = 150;
    this.nextMissionIdx = 0;
    this.completedMissions.clear();
    this.completedSandboxes.clear();
    this.completedIncidents.clear();
    this.dailyQuests = generateDailyQuests(12);
    this.dailyQuestDay = 12;
    this.confidants = { nox: 0, strategia: 0, ally: 0 };
    this.inventory = { potion: 1, tonic: 0, overdrive: 0 };
    this.ownedChips.clear();
    this.equippedChip = null;
    this.unlockedTrophies.clear();
    this.stats = {
      bossesDefeated: 0,
      perfectDodges: 0,
      allOutAttacks: 0,
      bestTrainingRank: "-",
      bossRushBestWave: 0,
      chronoBestScore: 0,
      debugRushBestScore: 0,
      towerBestFloor: 0,
      orbsCollected: 0,
    };
    this.campus.applyWeather(this.weather);
    this.campus.setHeroAura(this.getSelectedAuraHex());
    this.campus.setDroneStyle(this.droneStyle);
    const baseW = this.getEquippedWeaponDef();
    this.campus.setHeroWeapon(baseW.shape, baseW.colorHex);
    this.refreshTitleSaveUi();
    this.refreshCalendarHud();
    this.showToast(
      "🔄",
      "Nouvelle partie prête",
      "Ta sauvegarde précédente a été réinitialisée.",
    );
  }

  private getEquippedWeaponDef(): WeaponDef {
    return WEAPONS.find((w) => w.id === this.equippedWeapon) ?? WEAPONS[0];
  }

  private getCurrentPassives() {
    return computeCombatPassives(
      this.confidants,
      this.equippedChip,
      this.unlockedTalents,
      this.equippedWeapon,
      this.equippedCards,
      this.cardRanks,
    );
  }

  private checkDevRankTrophy() {
    const rank = computeDevRank(
      this.completedMissions.size,
      this.completedSandboxes.size,
      this.stats.chronoBestScore,
      this.stats.debugRushBestScore,
    );
    if (rank.points >= 270) {
      this.unlockTrophy("architect_s_plus");
    }
  }

  private getSelectedAuraHex(): number {
    return (
      AURA_PRESETS.find((a) => a.id === this.auraPresetId)?.hex ??
      HEROES[this.heroIndex].accentColor
    );
  }

  private addCredits(baseAmount: number): number {
    const passives = this.getCurrentPassives();
    const weatherMult = WEATHER_CONFIGS[this.weather].creditMult;
    const finalAmt = Math.round(baseAmount * weatherMult * passives.creditMult);
    this.credits += finalAmt;
    return finalAmt;
  }

  private gainXp(amount: number) {
    if (this.level >= MAX_LEVEL) return;
    this.xp += amount;
    let leveled = false;
    while (this.level < MAX_LEVEL && this.xp >= xpNeededForLevel(this.level)) {
      this.xp -= xpNeededForLevel(this.level);
      this.level++;
      this.talentPoints++;
      this.bonusAtk += 4;
      this.bonusMaxHp += 10;
      leveled = true;
    }
    if (leveled) {
      this.sound.levelUpFanfare();
      this.showToast(
        "⬆️",
        `NIVEAU ${this.level} ATTEINT !`,
        `+1 Point de Talent, +4 ATQ & +10 PV Max ! (Ouvre Carnet → Talents)`,
      );
    }
    this.persistSave();
  }

  private recordQuestProgress(kind: QuestEventKind, delta = 1) {
    let changed = false;
    this.dailyQuests.forEach((q) => {
      if (q.claimed) return;
      const def = DAILY_QUEST_POOL.find((d) => d.id === q.id);
      if (!def || def.kind !== kind) return;
      const before = q.progress;
      q.progress = Math.min(def.target, q.progress + delta);
      if (q.progress > before) {
        changed = true;
        if (q.progress >= def.target && before < def.target) {
          this.showToast(
            "📋",
            `QUÊTE TERMINÉE · ${def.title}`,
            `Réclame +${def.rewardXp} XP & +¥${def.rewardCredits} dans Carnet → Quêtes !`,
          );
        }
      }
    });
    if (changed) this.persistSave();
  }

  private refreshTitleSaveUi() {
    const startBtn = document.getElementById("btn-start-campus");
    const resetBtn = document.getElementById("btn-reset-save");
    if (startBtn) {
      startBtn.textContent = this.hasSavedRun
        ? `▶︎ CAMPUS · ${this.dayNumber} AVR`
        : "▶︎ EXPLORER LE CAMPUS";
    }
    if (resetBtn) {
      resetBtn.classList.toggle("hidden", !this.hasSavedRun);
    }
  }

  private notices: [string, string, string][] = [];
  private showToast(icon: string, title: string, subtitle: string) {
    if (this.elToastRegion.childElementCount) {
      this.notices.push([icon, title, subtitle]);
      return;
    }
    this.displayNotice(icon, title, subtitle);
  }

  private displayNotice(icon: string, title: string, subtitle: string): void {
    const docAny = document as unknown as { ariaNotify?: (msg: string) => void };
    docAny.ariaNotify?.(`${title} — ${subtitle}`);

    const toast = document.createElement("div");
    toast.className = "trophy-toast";
    toast.innerHTML = `
      <span class="trophy-toast-ico" aria-hidden="true">${icon}</span>
      <div class="trophy-toast-copy">
        <strong>${this.escapeHtml(title)}</strong>
        <small>${this.escapeHtml(subtitle)}</small>
      </div>
      <button type="button" class="trophy-toast-close" aria-label="Fermer la notification">✕</button>
    `;
    const dismiss = () => {
      if (!toast.isConnected) return;
      toast.remove();
      const next = this.notices.shift();
      if (next) return this.displayNotice(...next);
      if (this.elToastRegion.childElementCount === 0) {
        try {
          (this.elToastRegion as HTMLElement & { hidePopover?: () => void }).hidePopover?.();
        } catch {
          // Ignore when popover is already closed
        }
      }
    };
    toast.querySelector(".trophy-toast-close")!.addEventListener("click", dismiss);
    this.elToastRegion.appendChild(toast);
    try {
      (this.elToastRegion as HTMLElement & { showPopover?: () => void }).showPopover?.();
    } catch {
      // Fallback uses fixed z-index: 80 positioning
    }

    const scheduleAutoDismiss = () => {
      setTimeout(() => {
        if (!toast.isConnected) return;
        if (toast.contains(document.activeElement)) {
          scheduleAutoDismiss();
        } else {
          dismiss();
        }
      }, 2900);
    };
    scheduleAutoDismiss();
  }

  private unlockTrophy(id: string) {
    if (this.unlockedTrophies.has(id)) return;
    const def = TROPHIES.find((t) => t.id === id);
    if (!def) return;
    this.unlockedTrophies.add(id);
    this.credits += def.rewardCredits;
    this.sound.weakChime();
    this.showToast(
      def.icon,
      `SUCCÈS DÉBLOQUÉ · ${def.name}`,
      `${def.desc} (+¥${def.rewardCredits})`,
    );
    this.persistSave();
  }

  private drawCampusRadar() {
    if (this.mode !== "campus" || this.campus.trainingActive) return;
    const ctx = this.elRadarCanvas.getContext("2d");
    if (!ctx) return;
    const w = this.elRadarCanvas.width;
    const h = this.elRadarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = cx - 8;

    const data = this.campus.getRadarData();
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(0, 245, 212, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.stroke();

    const scale = (r - 6) / Math.max(8, data.radius);

    data.points.forEach((pt) => {
      const px = cx + pt.x * scale;
      const py = cy + pt.z * scale;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(px, py, pt.kind === "dungeon" ? 5.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    const plX = cx + data.playerX * scale;
    const plY = cy + data.playerZ * scale;
    ctx.save();
    ctx.translate(plX, plY);
    ctx.rotate(-data.playerYaw + Math.PI);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private bindActionBtn(
    el: HTMLElement,
    fn: () => void,
    holdable = false,
  ) {
    let lastFire = 0;
    el.addEventListener("pointerdown", (e) => {
      if ((el as HTMLButtonElement).disabled) return;
      e.preventDefault();
      e.stopPropagation();
      this.sound.unlock();
      navigator.vibrate?.(10);
      lastFire = performance.now();
      if (holdable) {
        this.strikeHeld = true;
        this.strikePointerId = e.pointerId;
        el.setPointerCapture?.(e.pointerId);
      }
      fn();
    });
    if (holdable) {
      const endHold = (e: PointerEvent) => {
        if (this.strikePointerId === null || e.pointerId === this.strikePointerId) {
          this.strikeHeld = false;
          this.strikePointerId = null;
        }
      };
      el.addEventListener("pointerup", endHold);
      el.addEventListener("pointercancel", endHold);
      el.addEventListener("lostpointercapture", () => {
        this.strikeHeld = false;
        this.strikePointerId = null;
      });
    }
    el.addEventListener("click", (e) => {
      if ((el as HTMLButtonElement).disabled) return;
      if (performance.now() - lastFire < 450) return;
      e.stopPropagation();
      this.sound.unlock();
      fn();
    });
  }

  private bindCustomModelImport() {
    const input = document.getElementById(
      "input-custom-model",
    ) as HTMLInputElement;
    const status = document.getElementById("custom-model-status")!;

    const loadFile = (file: File) => {
      if (!/\.(vrm|glb|gltf)$/i.test(file.name)) return;
      if (this.customModelUrl) URL.revokeObjectURL(this.customModelUrl);
      this.customModelUrl = URL.createObjectURL(file);
      this.campus.setHero(HEROES[this.heroIndex], this.customModelUrl);
      this.elTitle.classList.add("custom-preview");
      status.textContent = `✅ ${file.name}`;
      this.sound.terminalSync();
    };

    input.addEventListener("change", () => {
      const f = input.files?.[0];
      if (f) loadFile(f);
    });

    window.addEventListener("dragover", (e) => e.preventDefault());
    window.addEventListener("drop", (e) => {
      e.preventDefault();
      const f = e.dataTransfer?.files?.[0];
      if (f) loadFile(f);
    });
  }

  private buildHeroSelector() {
    const container = document.getElementById("hero-selector")!;
    container.innerHTML = "";
    const select = () => {
      this.elTitle.classList.remove("custom-preview");
      showHero(HEROES[this.heroIndex]);
      container.querySelectorAll(".hero-opt").forEach((el, i) => {
        el.classList.toggle("selected", i === this.heroIndex);
        el.setAttribute("aria-checked", String(i === this.heroIndex));
      });
    };
    HEROES.forEach((h, idx) => {
      const btn = document.createElement("button");
      btn.setAttribute("role", "radio");
      btn.type = "button";
      btn.className = `hero-opt${idx === this.heroIndex ? " selected" : ""}`;
      btn.innerHTML = `
        <img src="${h.portrait}" alt="${h.name}" />
        <h3>${h.name}</h3>
        <div class="hero-role">${h.role} · ${h.hp} PV</div>
        <p>${h.perk}</p>
      `;
      btn.addEventListener("click", () => {
        this.sound.unlock();
        this.sound.uiClick();
        this.heroIndex = idx;
        if (this.customModelUrl) URL.revokeObjectURL(this.customModelUrl);
        this.customModelUrl = undefined;
        document.getElementById("custom-model-status")!.textContent =
          `Avatar VRoid : ${h.name}.vrm`;
        this.campus.setHero(HEROES[idx]);
        select();
      });
      container.appendChild(btn);
    });
    select();
  }

  private bindTouchJoystick() {
    const maxRadius = 44;

    const updateStick = (clientX: number, clientY: number) => {
      const dx = clientX - this.joyCenterX;
      const dy = clientY - this.joyCenterY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxRadius);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * clamped;
      const ky = Math.sin(ang) * clamped;

      this.elJoyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
      this.joyMoveX = kx / maxRadius;
      this.joyMoveZ = ky / maxRadius;
      this.joySprint = clamped > maxRadius * (this.joySprint ? 0.73 : 0.87);
      this.elJoyKnob.classList.toggle("sprinting", this.joySprint);
    };

    const resetStick = () => {
      this.joyPointerId = null;
      this.joyMoveX = 0;
      this.joyMoveZ = 0;
      this.joySprint = false;
      this.elJoyKnob.style.transform = "translate(0px, 0px)";
      this.elJoyKnob.classList.remove("sprinting");
      this.elJoyBase.classList.remove("active");
      this.elJoyBase.style.left = "";
      this.elJoyBase.style.top = "";
      this.elJoyBase.style.bottom = "";
    };

    this.elJoyZone.addEventListener("pointerdown", (e) => {
      if (
        (!this.story.active && this.mode !== "campus" && this.mode !== "combat") ||
        this.joyPointerId !== null ||
        this.anyModalOpen
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      this.sound.unlock();
      this.joyPointerId = e.pointerId;
      this.elJoyZone.setPointerCapture(e.pointerId);

      // Dynamic Floating Stick: center base right where the player's left thumb lands!
      const zoneRect = this.elJoyZone.getBoundingClientRect();
      const baseSize = this.elJoyBase.offsetWidth || 108;
      const half = baseSize / 2;
      const cx = Math.max(
        zoneRect.left + half + 6,
        Math.min(zoneRect.right - half - 4, e.clientX),
      );
      const cy = Math.max(
        zoneRect.top + half + 4,
        Math.min(zoneRect.bottom - half - 6, e.clientY),
      );

      this.elJoyBase.style.left = `${cx - zoneRect.left - half}px`;
      this.elJoyBase.style.top = `${cy - zoneRect.top - half}px`;
      this.elJoyBase.style.bottom = "auto";
      this.elJoyBase.classList.add("active");

      this.joyCenterX = cx;
      this.joyCenterY = cy;
      updateStick(e.clientX, e.clientY);
    });

    this.elJoyZone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });

    this.elJoyZone.addEventListener("pointerup", (e) => {
      if (e.pointerId === this.joyPointerId) resetStick();
    });
    window.addEventListener("blur", () => { resetStick(); this.keys.clear(); });
    this.elJoyZone.addEventListener("lostpointercapture", (e) => {
      if (e.pointerId === this.joyPointerId) resetStick();
    });
    this.elJoyZone.addEventListener("pointercancel", (e) => {
      if (e.pointerId === this.joyPointerId) resetStick();
    });
  }

  private bindEvents() {
    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
    });

    window.addEventListener("keydown", (e) => {
      const code = e.code;
      this.keys.add(code);
      if (this.story.active) {
        this.story.key(code, e.repeat);
        return;
      }

      if (this.mode === "campus") {
        if (code === "Escape") {
          if (this.campus.photoMode) {
            this.exitPhotoMode();
            return;
          }
          this.closeLessonModal();
          this.toggleNotebook(false);
          this.toggleMap(false);
          this.closeTrainingPicker();
          return;
        }
        if (code === "Space" && !this.anyModalOpen) {
          e.preventDefault();
          this.campus.triggerJump();
          return;
        }
        if (
          (code === "ShiftLeft" || code === "ShiftRight") &&
          !e.repeat &&
          !this.anyModalOpen
        ) {
          this.campus.triggerDash();
          return;
        }
        if (code === "KeyJ" && this.campus.trainingActive) {
          this.campus.triggerPlazaStrike();
          return;
        }
        if (code === "KeyM" || code === "Tab") {
          if (
            !this.lessonOpen &&
            !this.notebookOpen &&
            !this.trainingPickerOpen &&
            !this.campus.trainingActive
          ) {
            e.preventDefault();
            this.toggleMap();
          }
          return;
        }
        if (code === "KeyE" || code === "Enter") {
          if (this.dialogueOpen) this.closeDialogue();
          else if (this.campus.trainingActive) this.campus.triggerPlazaStrike();
          else if (!this.anyModalOpen && this.activeInteractable)
            this.handleInteraction(this.activeInteractable);
        }
      } else if (this.mode === "combat" && this.combat) {
        if (code === "Space") {
          e.preventDefault();
          this.combat.triggerJump();
        }
        if (
          (code === "ShiftLeft" || code === "ShiftRight") &&
          !e.repeat
        ) {
          this.combat.triggerDash();
        }
        if (code === "KeyJ" || code === "KeyF") this.combat.triggerLightAttack();
        if (code === "Digit1" || code === "Numpad1") this.combat.executeMove(0);
        if (code === "Digit2" || code === "Numpad2") this.combat.executeMove(1);
        if (code === "Digit3" || code === "Numpad3") this.combat.executeMove(2);
        if (code === "KeyG" || code === "Digit4") {
          this.combat.triggerGuard();
        }
        if (code === "KeyR") {
          this.combat.executeRupture();
        }
        if (code === "KeyX") {
          this.combat.executeAllOutAttack();
        }
        if (code === "KeyV") {
          this.combat.triggerAllyAssist();
        }
        if (code === "KeyH") {
          this.tryUseCombatItem("potion");
        }
        if (code === "KeyT") {
          this.tryUseCombatItem("tonic");
        }
        if (code === "KeyU") {
          this.tryUseCombatItem("overdrive");
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    // Multi-touch camera orbit on canvas + click-to-attack on desktop mouse!
    const canvas = this.renderer.domElement;
    canvas.addEventListener("pointerdown", (e) => {
      if (this.mode === "combat" && this.combat && e.pointerType === "mouse") {
        this.combat.triggerLightAttack();
        return;
      }
      if (
        this.mode === "campus" &&
        this.campus.trainingActive &&
        e.pointerType === "mouse" &&
        e.button === 0 &&
        !this.anyModalOpen
      ) {
        this.campus.triggerPlazaStrike();
      }
      if (
        this.mode !== "campus" ||
        this.camPointerId !== null ||
        this.anyModalOpen
      )
        return;
      this.camPointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });
    window.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.camPointerId || this.mode !== "campus") return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.campus.cameraYaw -= dx * 0.0065;
      this.campus.cameraPitch = Math.max(
        0.15,
        Math.min(0.85, this.campus.cameraPitch + dy * 0.0045),
      );
    });
    const endCamDrag = (e: PointerEvent) => {
      if (e.pointerId === this.camPointerId) this.camPointerId = null;
    };
    window.addEventListener("pointerup", endCamDrag);
    window.addEventListener("pointercancel", endCamDrag);

    // Zero-latency Campus Radial Thumb Controls (Jump, Dash, Strike, Interact/Camera)
    this.bindActionBtn(document.getElementById("btn-touch-jump")!, () => {
      this.campus.triggerJump();
    });
    this.bindActionBtn(document.getElementById("btn-touch-dash")!, () => {
      this.campus.triggerDash();
    });
    this.bindActionBtn(
      this.elTouchStrike,
      () => {
        this.campus.triggerPlazaStrike();
      },
      true,
    );

    const triggerInteractOrCam = () => {
      if (this.dialogueOpen) {
        this.closeDialogue();
      } else if (!this.anyModalOpen && this.activeInteractable) {
        this.handleInteraction(this.activeInteractable);
      } else if (!this.anyModalOpen) {
        this.campus.recenterCamera();
      }
    };
    this.bindActionBtn(this.elTouchInteract, triggerInteractOrCam);
    this.elPrompt.addEventListener("click", () => {
      if (this.dialogueOpen) this.closeDialogue();
      else if (!this.anyModalOpen && this.activeInteractable)
        this.handleInteraction(this.activeInteractable);
    });

    // Stop active training drill button
    document.getElementById("btn-tr-stop")!.addEventListener("click", () => {
      this.sound.uiClick();
      this.campus.stopTrainingChallenge();
      this.syncTrainingUiState(false);
      this.elTrainingHud.classList.add("hidden");
    });

    // Training Drill Picker Modal Buttons
    document
      .getElementById("btn-tr-picker-close")!
      .addEventListener("click", () => this.closeTrainingPicker());

    document.querySelectorAll(".drill-opt[data-drill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const drill = btn.getAttribute("data-drill") as TrainingMode;
        this.closeTrainingPicker();
        this.startTrainingMode(drill);
      });
    });

    // Training Challenge Result Modal Buttons
    document.getElementById("btn-tr-claim")!.addEventListener("click", () => {
      const res = this.pendingTrainingResult;
      this.trainingResultOpen = false;
      this.elTrainingResult.classList.add("hidden");
      this.elTrainingHud.classList.add("hidden");
      this.syncTrainingUiState(false);
      if (res) {
        const baseCredits =
          res.rank === "S" ? 220 : res.rank === "A" ? 160 : res.rank === "B" ? 110 : 80;
        const sakuraAtk = WEATHER_CONFIGS[this.weather].trainAtkBonus;
        const totalAtk = res.atkReward + sakuraAtk;
        const creditReward = this.addCredits(baseCredits);
        const xpReward = res.rank === "S" ? 110 : res.rank === "A" ? 80 : 55;
        this.bonusAtk += totalAtk;
        this.bonusMaxHp += res.hpReward;
        if (res.rank === "S") {
          this.stats.bestTrainingRank = "S";
          this.unlockTrophy("training_s");
        } else if (this.stats.bestTrainingRank === "-") {
          this.stats.bestTrainingRank = res.rank;
        }
        this.gainXp(xpReward);
        this.recordQuestProgress("train", 1);
        this.persistSave();
        this.advanceTimeSlot(
          `🏆 ENTRAÎNEMENT RANG ${res.rank} · +${totalAtk} ATQ · +${res.hpReward} PV · +${xpReward} XP · +¥${creditReward} !`,
        );
      }
    });

    document.getElementById("btn-tr-retry")!.addEventListener("click", () => {
      this.trainingResultOpen = false;
      this.elTrainingResult.classList.add("hidden");
      this.elTrainingHud.classList.add("hidden");
      this.syncTrainingUiState(false);
      this.openTrainingPicker();
    });

    // Zero-latency Action-JRPG Radial Combat Wheel Controls (with Hold-to-Combo on Strike!)
    this.bindActionBtn(
      document.getElementById("cmd-strike")!,
      () => {
        this.combat?.triggerLightAttack();
      },
      true,
    );
    this.bindActionBtn(document.getElementById("cmd-jump")!, () => {
      this.combat?.triggerJump();
    });
    this.bindActionBtn(document.getElementById("cmd-dodge")!, () => {
      this.combat?.triggerDash();
    });
    this.bindActionBtn(document.getElementById("cmd-allout")!, () => {
      this.combat?.executeAllOutAttack();
    });
    this.bindActionBtn(document.getElementById("cmd-assist")!, () => {
      this.combat?.triggerAllyAssist();
    });
    this.bindActionBtn(document.getElementById("cmd-item-potion")!, () => {
      this.tryUseCombatItem("potion");
    });
    this.bindActionBtn(document.getElementById("cmd-item-tonic")!, () => {
      this.tryUseCombatItem("tonic");
    });
    this.bindActionBtn(document.getElementById("cmd-item-overdrive")!, () => {
      this.tryUseCombatItem("overdrive");
    });

    // Live Radar Minimap click -> Fast-Travel Map
    document
      .getElementById("campus-radar-wrap")!
      .addEventListener("click", () => {
        if (!this.campus.trainingActive && !this.anyModalOpen) {
          this.toggleMap(true);
        }
      });

    // Unified Tabbed Carnet & Map modals
    this.elNotebookBtn.addEventListener("click", () => this.toggleNotebook());
    document
      .getElementById("btn-notebook-close")!
      .addEventListener("click", () => this.toggleNotebook(false));

    document.querySelectorAll(".carnet-tab[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.uiClick();
        const tab = btn.getAttribute("data-tab") as CarnetTab;
        this.selectCarnetTab(tab);
      });
    });

    document.querySelectorAll(".build-subtab[data-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.uiClick();
        this.activeBuildSubTab = btn.getAttribute("data-subtab") as BuildSubTab;
        document
          .querySelectorAll(".build-subtab[data-subtab]")
          .forEach((b) =>
            b.classList.toggle(
              "active",
              b.getAttribute("data-subtab") === this.activeBuildSubTab,
            ),
          );
        this.renderCarnetTab("talents");
      });
    });

    document.getElementById("btn-incident-desk")!.addEventListener("click", () => {
      this.toggleNotebook(false);
      this.incidentDesk.open();
    });
    document
      .getElementById("btn-open-sandbox-from-carnet")!
      .addEventListener("click", () => {
        this.toggleNotebook(false);
        this.openSandboxIde();
      });

    document
      .getElementById("btn-open-debugrush-from-carnet")!
      .addEventListener("click", () => {
        this.toggleNotebook(false);
        this.openDebugRush();
      });

    document
      .getElementById("btn-open-chrono-from-carnet")!
      .addEventListener("click", () => {
        this.toggleNotebook(false);
        this.openChronoQuiz();
      });

    this.elMapBtn.addEventListener("click", () => this.toggleMap());
    document
      .getElementById("btn-map-close")!
      .addEventListener("click", () => this.toggleMap(false));

    document.querySelectorAll(".map-loc[data-zone]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const z = btn.getAttribute("data-zone") as ZoneId;
        this.toggleMap(false);
        this.travelToZone(z);
      });
    });

    document.getElementById("map-go-dungeon")!.addEventListener("click", () => {
      this.toggleMap(false);
      this.enterCombat(this.chapterIndex, false, false);
    });

    document.getElementById("map-go-tower")!.addEventListener("click", () => {
      this.toggleMap(false);
      this.enterInfiniteTower(1);
    });

    document.getElementById("map-open-shop")!.addEventListener("click", () => {
      this.toggleMap(false);
      this.openCarnetTab("shop");
    });

    document.getElementById("map-open-photo")!.addEventListener("click", () => {
      this.toggleMap(false);
      this.enterPhotoMode();
    });

    document.getElementById("map-open-event")!.addEventListener("click", () => {
      this.toggleMap(false);
      this.openCampusEvent();
    });

    document.getElementById("map-go-rush")!.addEventListener("click", () => {
      this.toggleMap(false);
      this.enterBossRush(1);
    });

    // Debug Rush <dialog> events
    document.getElementById("btn-dr-close")!.addEventListener("click", () => {
      this.debugRushActive = false;
      this.elDebugRushDialog.close();
    });
    this.elDebugRushDialog.addEventListener("close", () => {
      this.debugRushActive = false;
    });
    document.getElementById("btn-dr-claim")!.addEventListener("click", () => {
      this.claimDebugRushRewards();
    });
    document.getElementById("btn-dr-retry")!.addEventListener("click", () => {
      this.startDebugRushRound();
    });

    // Persona Campus Event <dialog> events
    document.getElementById("btn-ev-close")!.addEventListener("click", () => {
      this.elEventDialog.close();
    });
    document.getElementById("btn-ev-claim")!.addEventListener("click", () => {
      this.claimCampusEvent();
    });

    // Express 30-second Guide <dialog> events
    this.elHelpBtn.addEventListener("click", () => {
      this.sound.uiClick();
      if (!this.elGuideDialog.open) this.elGuideDialog.showModal();
    });
    document.getElementById("btn-map-help")!.addEventListener("click", () => {
      this.toggleMap(false);
      this.sound.uiClick();
      if (!this.elGuideDialog.open) this.elGuideDialog.showModal();
    });
    document
      .getElementById("btn-guide-close")!
      .addEventListener("click", () => this.elGuideDialog.close());
    document
      .getElementById("btn-guide-ok")!
      .addEventListener("click", () => {
        this.sound.uiClick();
        this.elGuideDialog.close();
      });

    // Live JS Sandbox Mini-IDE <dialog> events
    document.getElementById("btn-sb-close")!.addEventListener("click", () => {
      this.elSandboxDialog.close();
    });
    document.getElementById("sb-editor")!.addEventListener("input", () => {
      this.sandboxToken++;
      this.sandboxPassed = false;
      (document.getElementById("btn-sb-run") as HTMLButtonElement).disabled = false;
      document.getElementById("sb-win-bar")!.classList.add("hidden");
      document.getElementById("sb-results")!.textContent = "Code modifié. Relance les tests.";
    });
    document.getElementById("btn-sb-run")!.addEventListener("click", () => {
      this.runActiveSandboxTests();
    });
    document.getElementById("btn-sb-hint")!.addEventListener("click", () => {
      const hintBar = document.getElementById("sb-hint-bar")!;
      hintBar.textContent = `💡 Indice : ${this.activeSandbox.hint}`;
      hintBar.classList.remove("hidden");
    });
    document
      .getElementById("btn-sb-solution")!
      .addEventListener("click", () => {
        (document.getElementById("sb-editor") as HTMLTextAreaElement).value =
          this.activeSandbox.solutionCode;
        this.runActiveSandboxTests();
      });
    document.getElementById("btn-sb-claim")!.addEventListener("click", () => {
      this.claimSandboxReward();
    });

    // 3D Photo Mode Studio Bar events
    document
      .getElementById("btn-photo-capture")!
      .addEventListener("click", () => this.capturePhotoPng());
    document
      .getElementById("btn-photo-exit")!
      .addEventListener("click", () => this.exitPhotoMode());
    document.querySelectorAll(".photo-chip[data-pose]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pose = btn.getAttribute("data-pose") as
          | "idle"
          | "attack"
          | "guard"
          | "jump";
        this.sound.uiClick();
        this.campus.setPhotoMode(true, pose);
        document
          .querySelectorAll(".photo-chip[data-pose]")
          .forEach((b) => b.classList.toggle("active", b === btn));
      });
    });
    document
      .getElementById("btn-photo-weather")!
      .addEventListener("click", () => {
        const order: WeatherId[] = ["clear", "sakura", "rain"];
        this.weather = order[(order.indexOf(this.weather) + 1) % order.length];
        this.campus.applyWeather(this.weather);
        this.refreshCalendarHud();
        this.sound.uiClick();
      });
    document
      .getElementById("btn-photo-time")!
      .addEventListener("click", () => {
        this.timeSlot = ((this.timeSlot + 1) % 3) as TimeSlot;
        this.refreshCalendarHud();
        this.sound.uiClick();
      });
    document.getElementById("btn-photo-zin")!.addEventListener("click", () => {
      this.campus.adjustPhotoZoom(-0.7);
    });
    document.getElementById("btn-photo-zout")!.addEventListener("click", () => {
      this.campus.adjustPhotoZoom(0.7);
    });

    // Confidant & Chrono native <dialog> buttons
    document.getElementById("btn-conf-close")!.addEventListener("click", () => {
      this.elConfDialog.close();
    });
    document
      .getElementById("btn-conf-confirm")!
      .addEventListener("click", () => this.confirmConfidantRankUp());

    document
      .getElementById("btn-chrono-close")!
      .addEventListener("click", () => {
        this.chronoActive = false;
        this.elChronoDialog.close();
      });
    this.elChronoDialog.addEventListener("close", () => {
      this.chronoActive = false;
    });
    document
      .getElementById("btn-chrono-claim")!
      .addEventListener("click", () => this.claimChronoRewards());
    document
      .getElementById("btn-chrono-retry")!
      .addEventListener("click", () => this.startChronoRound());

    // Code Review Bug Hunt Modal Events
    document
      .getElementById("btn-lesson-close")!
      .addEventListener("click", () => this.closeLessonModal());

    document
      .getElementById("btn-lesson-video")!
      .addEventListener("click", () => {
        const wrap = document.getElementById("lesson-video-wrap")!;
        const showing = !wrap.classList.contains("hidden");
        if (showing) {
          this.elLessonVideo.pause();
          wrap.classList.add("hidden");
        } else if (this.activeMission?.video) {
          this.elLessonVideo.src = this.activeMission.video;
          wrap.classList.remove("hidden");
          this.elLessonVideo.play().catch(() => {});
        }
      });

    document
      .getElementById("btn-lesson-finish")!
      .addEventListener("click", () => {
        if (!this.activeMission) return;
        const m = this.activeMission;
        const firstClear = !this.completedMissions.has(m.id);
        this.completedMissions.add(m.id);
        this.nextMissionIdx = (m.id + 1) % CODE_REVIEW_MISSIONS.length;
        this.closeLessonModal();

        this.unlockTrophy("first_pr");
        if (this.bugsFixedTotal >= 6) this.unlockTrophy("bug_hunter");
        if (this.completedMissions.size >= 6) this.unlockTrophy("clean_coder");
        this.recordQuestProgress("pr", 1);

        if (firstClear && !this.activeMissionIsReview) {
          this.bonusAtk += 15;
          const yen = this.addCredits(200);
          this.gainXp(95);
          this.persistSave();
          this.advanceTimeSlot(
            `🐛 PR MERGÉE (${m.filename}) · +15 ATQ · +95 XP · +¥${yen} !`,
          );
        } else {
          const yen = this.addCredits(60);
          this.gainXp(35);
          this.persistSave();
          this.refreshCalendarHud();
          this.showToast(
            "🐛",
            "Révision validée !",
            `+35 XP & +¥${yen} Crédits Devona.`,
          );
        }
      });

    // Main UI Buttons
    document.getElementById("btn-start-campus")!.addEventListener("click", () => {
      this.sound.unlock();
      this.sound.uiClick();
      this.enterCampus("plaza");
    });

    document.getElementById("btn-start-boss")!.addEventListener("click", () => {
      this.sound.unlock();
      this.enterCombat(this.chapterIndex, false);
    });

    document.getElementById("btn-start-rush")!.addEventListener("click", () => {
      this.sound.unlock();
      this.enterBossRush(1);
    });

    document.getElementById("btn-reset-save")!.addEventListener("click", () => {
      this.sound.uiClick();
      this.resetSave();
    });

    this.elBackCampus.addEventListener("click", () => {
      this.sound.uiClick();
      this.bossRushActive = false;
      this.enterCampus("plaza");
    });

    this.elSoundBtn.addEventListener("click", () => {
      this.sound.unlock();
      const muted = this.sound.toggleMute();
      this.elSoundBtn.textContent = muted ? "🔇" : "🔊";
    });

    document.getElementById("dlg-close")!.addEventListener("click", () => {
      this.closeDialogue();
    });

    [0, 1, 2].forEach((idx) => {
      this.bindActionBtn(document.getElementById(`cmd-${idx}`)!, () => {
        this.combat?.executeMove(idx as 0 | 1 | 2);
      });
    });

    this.bindActionBtn(document.getElementById("cmd-guard")!, () => {
      this.combat?.triggerGuard();
    });

    this.bindActionBtn(document.getElementById("cmd-rupture")!, () => {
      this.combat?.executeRupture();
    });

    document.getElementById("btn-result-campus")!.addEventListener("click", () => {
      this.sound.uiClick();
      const won = this.combat?.getSnapshot().outcome === "victory";
      const wasRush = this.bossRushActive;
      const wasTower = this.towerActive;
      this.bossRushActive = false;
      this.bossRushCarryHp = undefined;
      this.towerActive = false;
      this.towerCarryHp = undefined;
      if (won && !wasRush && !wasTower) {
        this.chapterIndex = (this.chapterIndex + 1) % CHAPTERS.length;
        this.daysLeft = CHAPTERS[this.chapterIndex].deadlineDays;
        this.advanceDayAfterDungeon();
      }
      this.persistSave();
      this.enterCampus("plaza");
    });

    document.getElementById("btn-result-next")!.addEventListener("click", () => {
      this.sound.uiClick();
      const snap = this.combat?.getSnapshot();
      const won = snap?.outcome === "victory";
      if (this.towerActive) {
        if (won && snap) {
          const healCarry = Math.min(
            snap.maxHp,
            snap.hp + Math.round(snap.maxHp * 0.35),
          );
          this.enterInfiniteTower(this.towerFloor + 1, healCarry);
        } else {
          this.enterInfiniteTower(1);
        }
        return;
      }
      if (this.bossRushActive) {
        if (won && snap) {
          const healCarry = Math.min(
            snap.maxHp,
            snap.hp + Math.round(snap.maxHp * 0.4),
          );
          this.enterBossRush(this.bossRushWave + 1, healCarry);
        } else {
          this.enterBossRush(1);
        }
        return;
      }
      if (won) {
        this.chapterIndex = (this.chapterIndex + 1) % CHAPTERS.length;
        this.daysLeft = CHAPTERS[this.chapterIndex].deadlineDays;
        this.persistSave();
      }
      this.enterCombat(this.chapterIndex, false, false);
    });
  }

  private openCodeReviewMission(mission: CodeReviewMission, isReview = false) {
    this.sound.uiClick();
    this.activeMission = mission;
    this.activeMissionIsReview = isReview;
    this.patchedLineNums.clear();
    this.inspectingLineNum = null;
    this.lessonOpen = true;

    document.getElementById("lesson-tag")!.textContent = mission.tag;
    document.getElementById("lesson-title")!.textContent = mission.title;
    document.getElementById("review-filename")!.textContent = mission.filename;
    document.getElementById("lesson-summary")!.textContent = mission.briefing;
    document.getElementById("lesson-takeaway")!.textContent = mission.takeaway;

    const memoTitle = document.getElementById("lesson-memo-title");
    const memoList = document.getElementById("lesson-memo-list");
    const memoBox = document.getElementById(
      "lesson-memo-box",
    ) as HTMLDetailsElement | null;
    if (memoTitle) {
      memoTitle.textContent = `📖 FICHE DE COURS · ${mission.conceptTitle}`;
    }
    if (memoList) {
      memoList.innerHTML = mission.courseMemo
        .map((pt) => `<li>${this.escapeHtml(pt)}</li>`)
        .join("");
    }
    if (memoBox) memoBox.open = true;

    const term = document.getElementById("review-terminal")!;
    term.textContent = mission.crashLog;
    term.classList.remove("fixed");

    document.getElementById("review-feedback-bar")!.classList.add("hidden");
    document.getElementById("review-patch-box")!.classList.add("hidden");
    document.getElementById("review-done-box")!.classList.add("hidden");

    const vidBtn = document.getElementById("btn-lesson-video")!;
    document.getElementById("lesson-video-wrap")!.classList.add("hidden");
    this.elLessonVideo.pause();
    vidBtn.classList.toggle("hidden", !mission.video);

    this.renderCodeReviewLines();
    this.elLessonModal.classList.remove("hidden");
  }

  private renderCodeReviewLines() {
    const m = this.activeMission;
    if (!m) return;

    const totalBugs = m.lines.filter((l) => l.bug).length;
    const fixedCount = this.patchedLineNums.size;
    document.getElementById("review-bug-counter")!.textContent =
      `🐛 BUGS PATCHÉS : ${fixedCount} / ${totalBugs}`;

    const container = document.getElementById("review-code-lines")!;
    container.innerHTML = "";

    m.lines.forEach((line) => {
      const isPatched = this.patchedLineNums.has(line.num);
      const isInspecting = this.inspectingLineNum === line.num;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `code-line${isPatched ? " patched" : ""}${isInspecting ? " inspecting-bug" : ""}`;
      const displayCode =
        isPatched && line.bug ? line.bug.fixedLine : line.text;
      const prefix = isPatched ? "+" : isInspecting ? "-" : " ";
      btn.innerHTML = `<span class="ln">${line.num}</span><span>${prefix} ${this.escapeHtml(displayCode)}</span>`;
      btn.addEventListener("click", () => this.onCodeLineClick(line));
      container.appendChild(btn);
    });

    if (fixedCount >= totalBugs) {
      const term = document.getElementById("review-terminal")!;
      term.textContent = m.successLog;
      term.classList.add("fixed");
      document.getElementById("review-patch-box")!.classList.add("hidden");
      document.getElementById("review-done-box")!.classList.remove("hidden");
    }
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  private onCodeLineClick(line: CodeLine) {
    const hintBar = document.getElementById("review-feedback-bar")!;
    const patchBox = document.getElementById("review-patch-box")!;

    if (this.patchedLineNums.has(line.num)) {
      this.sound.uiClick();
      hintBar.textContent = `✅ Ligne ${line.num} déjà patchée : ${line.bug?.why ?? ""}`;
      hintBar.classList.remove("hidden");
      patchBox.classList.add("hidden");
      return;
    }

    if (!line.bug) {
      this.sound.uiClick();
      this.inspectingLineNum = null;
      hintBar.textContent = `🔎 Ligne ${line.num} saine : ${line.hintIfClicked}`;
      hintBar.classList.remove("hidden");
      patchBox.classList.add("hidden");
      this.renderCodeReviewLines();
      return;
    }

    // Found a real bug line! Show inline Git Diff Patcher!
    this.sound.terminalSync();
    this.inspectingLineNum = line.num;
    hintBar.classList.add("hidden");
    this.renderCodeReviewLines();

    const bug = line.bug;
    document.getElementById("patch-issue-title")!.textContent =
      `🐛 Ligne ${line.num} : ${bug.issueTitle}`;
    document.getElementById("patch-removed-line")!.textContent =
      `- ${line.text.trim()}`;

    const opts = document.getElementById("patch-options")!;
    opts.innerHTML = "";

    // Randomize order deterministically by line number so good patch isn't always first
    const choices =
      line.num % 2 === 0
        ? [
            { text: bug.goodPatch, good: true },
            { text: bug.badPatch, good: false },
          ]
        : [
            { text: bug.badPatch, good: false },
            { text: bug.goodPatch, good: true },
          ];

    choices.forEach((ch) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "patch-btn";
      b.textContent = `+ ${ch.text}`;
      b.addEventListener("click", () => {
        if (ch.good) {
          this.sound.weakChime();
          this.patchedLineNums.add(line.num);
          this.bugsFixedTotal++;
          this.inspectingLineNum = null;
          patchBox.classList.add("hidden");
          hintBar.textContent = `✅ Patch appliqué ligne ${line.num} ! ${bug.why}`;
          hintBar.classList.remove("hidden");
          this.renderCodeReviewLines();
        } else {
          this.sound.hitPlayer();
          b.classList.add("wrong-patch");
          hintBar.textContent = `❌ Ce patch casse la compilation ou ne résout pas le bug ! Essaie l'autre diff.`;
          hintBar.classList.remove("hidden");
        }
      });
      opts.appendChild(b);
    });

    patchBox.classList.remove("hidden");
  }

  private closeLessonModal() {
    this.lessonOpen = false;
    this.elLessonVideo.pause();
    this.elLessonModal.classList.add("hidden");
  }

  private openCarnetTab(tab: CarnetTab) {
    this.activeCarnetTab = tab;
    this.toggleNotebook(true);
  }

  private selectCarnetTab(tab: CarnetTab) {
    this.activeCarnetTab = tab;
    document.querySelectorAll(".carnet-tab[data-tab]").forEach((el) => {
      const active = el.getAttribute("data-tab") === tab;
      el.classList.toggle("active", active);
      el.setAttribute("aria-selected", active ? "true" : "false");
    });
    const panes: CarnetTab[] = [
      "courses",
      "talents",
      "quests",
      "shop",
      "confidants",
      "trophies",
    ];
    panes.forEach((p) => {
      document
        .getElementById(`carnet-pane-${p}`)!
        .classList.toggle("hidden", p !== tab);
    });
    const titles: Record<CarnetTab, string> = {
      courses: "COURS, SANDBOX JS, DEBUG RUSH & RANG DEV",
      talents: "BUILD · TALENTS, ESPRITS DEV & DRONE 3D",
      quests: "CONTRATS, ÉVÉNEMENT & TOUR INFINIE",
      shop: "ARMURERIE 3D, BOUTIQUE & PUCES",
      confidants: "LIENS SOCIAUX (CONFIDANTS)",
      trophies: "SUCCÈS & TROPHÉES",
    };
    document.getElementById("carnet-heading")!.textContent = titles[tab];
    document.getElementById("carnet-credits-pill")!.textContent =
      `¥${this.credits}`;
    document.getElementById("carnet-lvl-pill")!.textContent =
      `Niv. ${this.level}`;
    this.renderCarnetTab(tab);
  }

  private renderCarnetTab(tab: CarnetTab) {
    document.getElementById("carnet-credits-pill")!.textContent =
      `¥${this.credits}`;
    document.getElementById("carnet-lvl-pill")!.textContent =
      `Niv. ${this.level}`;

    if (tab === "courses") {
      const rank = computeDevRank(
        this.completedMissions.size,
        this.completedSandboxes.size,
        this.stats.chronoBestScore,
        this.stats.debugRushBestScore,
      );
      const rankCard = document.getElementById("dev-rank-card");
      if (rankCard) {
        rankCard.innerHTML = `
          <div class="dev-rank-main">
            <span class="dev-rank-ico" aria-hidden="true">${rank.icon}</span>
            <div>
              <span class="dev-rank-badge" style="border-color:${rank.cssHex};color:${rank.cssHex}">CERTIFICAT DEV · ${rank.tier}</span>
              <div style="font-weight:800;font-size:15px;margin-top:2px;">${rank.title}</div>
            </div>
          </div>
          <div style="text-align:right;font-size:12px;color:#cbd5e1;">
            <strong>${rank.points} pts</strong><br/>
            <small>Prochain : ${rank.nextTitle} (${rank.nextPoints} pts)</small>
          </div>
        `;
      }
      document.getElementById("incident-count")!.textContent = `${this.completedIncidents.size} / ${INCIDENTS.length}`;
      document.getElementById("carnet-sandbox-count")!.textContent =
        `${this.completedSandboxes.size} / ${SANDBOX_CHALLENGES.length} défis`;
      const drBest = document.getElementById("carnet-debugrush-best");
      if (drBest) drBest.textContent = `Record : ${this.stats.debugRushBestScore} pts`;
      document.getElementById("carnet-chrono-best")!.textContent =
        `Record : ${this.stats.chronoBestScore} pts`;

      const filterBar = document.getElementById("course-filter-bar");
      if (filterBar) {
        filterBar.innerHTML = "";
        const filters: { id: CourseCategory | "all"; label: string }[] = [
          {
            id: "all",
            label: `📚 Tous (${this.completedMissions.size}/${CODE_REVIEW_MISSIONS.length})`,
          },
          ...COURSE_CATEGORIES.map((c) => {
            const catItems = CODE_REVIEW_MISSIONS.filter(
              (m) => m.category === c.id,
            );
            const catDone = catItems.filter((m) =>
              this.completedMissions.has(m.id),
            ).length;
            return {
              id: c.id as CourseCategory,
              label: `${c.icon} ${c.label} (${catDone}/${catItems.length})`,
            };
          }),
        ];
        filters.forEach((f) => {
          const pill = document.createElement("button");
          pill.type = "button";
          pill.className = `course-filter-pill${this.activeCourseFilter === f.id ? " active" : ""}`;
          pill.setAttribute("data-course-cat", f.id);
          pill.textContent = f.label;
          pill.addEventListener("click", () => {
            this.sound.uiClick();
            this.activeCourseFilter = f.id;
            this.renderCarnetTab("courses");
          });
          filterBar.appendChild(pill);
        });
      }

      const list = document.getElementById("notebook-list")!;
      list.innerHTML = "";
      const visibleMissions =
        this.activeCourseFilter === "all"
          ? CODE_REVIEW_MISSIONS
          : CODE_REVIEW_MISSIONS.filter(
              (m) => m.category === this.activeCourseFilter,
            );
      visibleMissions.forEach((m) => {
        const done = this.completedMissions.has(m.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `nb-item${done ? "" : " locked"}`;
        btn.innerHTML = `
          <strong>${done ? "✅" : "📖"} ${m.title}</strong>
          <small>${m.tag} · ${m.filename} — ${done ? "Cours validé · Réviser (+35 XP · +¥60)" : "Fiche + Exercice · +15 ATQ, +95 XP & +¥200"}</small>
        `;
        btn.addEventListener("click", () => {
          this.toggleNotebook(false);
          this.openCodeReviewMission(m, done);
        });
        list.appendChild(btn);
      });
      return;
    }

    if (tab === "talents") {
      const strip = document.getElementById("build-stats-strip");
      if (strip) {
        const hero = HEROES[this.heroIndex];
        const passives = this.getCurrentPassives();
        const weapon = this.getEquippedWeaponDef();
        const totalAtk = this.bonusAtk + passives.chipBonusAtk;
        const totalHp = hero.hp + this.bonusMaxHp + passives.chipBonusHp;
        const critPct = Math.round(passives.critChance * 100);
        strip.innerHTML = `
          <span>⚔️ ATQ +${totalAtk}</span>
          <span>❤️ PV ${totalHp}</span>
          <span>💥 Crit ${critPct}%</span>
          ${passives.burnDps > 0 ? `<span>🔥 Brûlure ${passives.burnDps}/s</span>` : ""}
          <span>${weapon.icon} ${weapon.name}</span>
        `;
      }
      const wrap = document.getElementById("talents-content")!;
      wrap.innerHTML = "";
      document
        .querySelectorAll(".build-subtab[data-subtab]")
        .forEach((b) =>
          b.classList.toggle(
            "active",
            b.getAttribute("data-subtab") === this.activeBuildSubTab,
          ),
        );

      if (this.activeBuildSubTab === "tree") {
        const needed = xpNeededForLevel(this.level);
        const xpPct =
          this.level >= MAX_LEVEL
            ? 100
            : Math.min(100, Math.round((this.xp / needed) * 100));

        const xpCard = document.createElement("div");
        xpCard.className = "xp-summary-card";
        xpCard.innerHTML = `
          <div class="xp-head">
            <strong>⭐ NIVEAU ${this.level} ${this.level >= MAX_LEVEL ? "(MAX)" : ""}</strong>
            <span class="shop-stock-pill">Points de Talent : ${this.talentPoints}</span>
          </div>
          <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${xpPct}%"></div></div>
          <small style="display:block;margin-top:5px;color:#cbd5e1;font-size:12px;">
            XP : ${this.xp} / ${needed} · Chaque niveau offre +1 Point de Talent, +4 ATQ &amp; +10 PV Max !
          </small>
        `;
        wrap.appendChild(xpCard);

        const branchesEl = document.createElement("div");
        branchesEl.className = "talent-branches";
        const branchMeta = [
          { id: "lame", title: "⚔️ BRANCHE LAME" },
          { id: "bastion", title: "🛡️ BRANCHE BASTION" },
          { id: "tech", title: "⚡ BRANCHE TECH" },
        ] as const;

        branchMeta.forEach((b) => {
          const col = document.createElement("div");
          col.className = "talent-col";
          col.innerHTML = `<div class="talent-col-head">${b.title}</div>`;
          TALENTS.filter((t) => t.branch === b.id).forEach((t) => {
            const unlocked = this.unlockedTalents.has(t.id);
            const reqMet = !t.requires || this.unlockedTalents.has(t.requires);
            const canBuy = !unlocked && reqMet && this.talentPoints >= t.cost;
            const node = document.createElement("button");
            node.type = "button";
            node.className = `talent-node${unlocked ? " unlocked" : ""}`;
            node.setAttribute("data-talent", t.id);
            node.disabled = unlocked || !canBuy;
            node.innerHTML = `
              <strong>${unlocked ? "✅" : reqMet ? t.icon : "🔒"} ${t.name}</strong>
              <small>${t.desc}</small>
              <span class="shop-stock-pill" style="align-self:flex-start">${unlocked ? "ACTIF" : reqMet ? `Débloquer (${t.cost} pt)` : "Prérequis requis"}</span>
            `;
            node.addEventListener("click", () => {
              if (!canBuy) return;
              this.talentPoints -= t.cost;
              this.unlockedTalents.add(t.id);
              this.sound.levelUpFanfare();
              this.persistSave();
              this.refreshCalendarHud();
              this.renderCarnetTab("talents");
              this.showToast(t.icon, `Talent débloqué : ${t.name}`, t.desc);
            });
            col.appendChild(node);
          });
          branchesEl.appendChild(col);
        });
        wrap.appendChild(branchesEl);
        return;
      }

      if (this.activeBuildSubTab === "cards") {
        const deckHead = document.createElement("div");
        deckHead.className = "persona-deck-header";
        deckHead.innerHTML = `
          <div>
            <strong>🃏 DECK ESPRITS DEV (${this.equippedCards.length} / 3 ACTIFS)</strong>
            <div style="font-size:12px;color:#cbd5e1;margin-top:2px;">
              Collection : ${this.ownedCards.size} / ${PERSONA_CARDS.length} · Les doublons montent le Rang ★ (+25% stats/rang) !
            </div>
          </div>
        `;
        const actRow = document.createElement("div");
        actRow.className = "persona-action-row";

        const packBtn = document.createElement("button");
        packBtn.type = "button";
        packBtn.id = "btn-buy-card-pack";
        packBtn.className = "persona-pack-btn";
        packBtn.disabled = this.credits < CARD_PACK_PRICE;
        packBtn.textContent = `🎁 BOOSTER ESPRIT · ¥${CARD_PACK_PRICE}`;
        packBtn.addEventListener("click", () => {
          if (this.credits < CARD_PACK_PRICE) return;
          this.credits -= CARD_PACK_PRICE;
          const card = rollCardPack(Array.from(this.ownedCards));
          const already = this.ownedCards.has(card.id);
          this.ownedCards.add(card.id);
          const nextRank = already
            ? Math.min(3, (this.cardRanks[card.id] ?? 1) + 1)
            : 1;
          this.cardRanks[card.id] = nextRank;
          if (!already && this.equippedCards.length < 3) {
            this.equippedCards.push(card.id);
          }
          this.sound.levelUpFanfare();
          this.unlockTrophy("persona_summoner");
          this.persistSave();
          this.refreshCalendarHud();
          this.renderCarnetTab("talents");
          this.showToast(
            card.icon,
            already
              ? `Doublon ★${nextRank} : ${card.name} !`
              : `Nouvelle Carte (${card.rarity}) : ${card.name} !`,
            card.desc,
          );
        });

        const canFuse =
          this.ownedCards.size >= 2 &&
          this.credits >= FUSION_PRICE &&
          !this.ownedCards.has("spirit-singularity");
        const fuseBtn = document.createElement("button");
        fuseBtn.type = "button";
        fuseBtn.id = "btn-fuse-persona";
        fuseBtn.className = "persona-fuse-btn";
        fuseBtn.disabled = !canFuse;
        fuseBtn.textContent = this.ownedCards.has("spirit-singularity")
          ? "🌌 SINGULARITÉ FORGÉE"
          : `🔮 FUSION LÉGENDAIRE · ¥${FUSION_PRICE}`;
        fuseBtn.addEventListener("click", () => {
          if (!canFuse) return;
          this.credits -= FUSION_PRICE;
          this.ownedCards.add("spirit-singularity");
          this.cardRanks["spirit-singularity"] = 1;
          if (this.equippedCards.length < 3) {
            this.equippedCards.push("spirit-singularity");
          }
          this.sound.ruptureBoom();
          this.unlockTrophy("persona_summoner");
          this.persistSave();
          this.refreshCalendarHud();
          this.renderCarnetTab("talents");
          this.showToast(
            "🌌",
            "FUSION RÉUSSIE : Esprit Singularité !",
            "+30 ATQ, +50 PV, +15% Crit & +25% dégâts Ultime !",
          );
        });

        actRow.append(packBtn, fuseBtn);
        deckHead.appendChild(actRow);
        wrap.appendChild(deckHead);

        const grid = document.createElement("div");
        grid.className = "persona-cards-grid";
        PERSONA_CARDS.forEach((c) => {
          const owned = this.ownedCards.has(c.id);
          const equipped = this.equippedCards.includes(c.id);
          const rank = this.cardRanks[c.id] ?? 1;
          const cardEl = document.createElement("div");
          cardEl.className = `persona-card${equipped ? " equipped" : ""}${owned ? "" : " locked"}`;
          cardEl.style.borderColor = equipped
            ? c.cssHex
            : owned
              ? `${c.cssHex}66`
              : "rgba(255,255,255,0.12)";
          cardEl.innerHTML = `
            <div class="persona-card-top">
              <strong>${c.icon} ${c.name} ${owned ? "★".repeat(rank) : ""}</strong>
              <span class="persona-rarity" style="color:${c.cssHex}">${c.rarity}</span>
            </div>
            <div class="persona-arcana">${c.arcana}</div>
            <div class="persona-desc">${c.desc}</div>
          `;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `shop-buy-btn${equipped ? " equip-btn" : ""}`;
          btn.setAttribute("data-card", c.id);
          if (!owned) {
            btn.disabled = true;
            btn.textContent = c.fusionOnly ? "🔮 Fusion uniquement" : "🔒 Booster Esprit";
          } else if (equipped) {
            btn.textContent = "✅ ÉQUIPÉE (RETIRER)";
            btn.addEventListener("click", () => {
              this.equippedCards = this.equippedCards.filter((id) => id !== c.id);
              this.sound.uiClick();
              this.persistSave();
              this.renderCarnetTab("talents");
            });
          } else {
            btn.disabled = this.equippedCards.length >= 3;
            btn.textContent =
              this.equippedCards.length >= 3
                ? "DECK PLEIN (3/3)"
                : "🃏 ÉQUIPER DANS LE DECK";
            btn.addEventListener("click", () => {
              if (this.equippedCards.length >= 3) return;
              this.equippedCards.push(c.id);
              this.sound.weakChime();
              this.persistSave();
              this.renderCarnetTab("talents");
            });
          }
          cardEl.appendChild(btn);
          grid.appendChild(cardEl);
        });
        wrap.appendChild(grid);
        return;
      }

      // Subtab "style": 3D Drone Pet + 3D Hero Aura + Jukebox
      const droneH = document.createElement("div");
      droneH.className = "shop-section-title";
      droneH.textContent = `🐾 DRONE FAMILIER 3D (AUTO-COLLECTE D'ORBES · ${this.stats.orbsCollected} RAMASSÉS)`;
      wrap.appendChild(droneH);

      const droneGrid = document.createElement("div");
      droneGrid.className = "drone-grid";
      DRONE_STYLES.forEach((d) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `drone-card${this.droneStyle === d.id ? " active" : ""}`;
        b.setAttribute("data-drone", d.id);
        b.innerHTML = `
          <span class="drone-ico">${d.icon}</span>
          <strong>${d.name}</strong>
          <small>${d.desc}</small>
        `;
        b.addEventListener("click", () => {
          this.droneStyle = d.id;
          this.campus.setDroneStyle(d.id);
          this.sound.weakChime();
          this.persistSave();
          this.renderCarnetTab("talents");
          this.showToast(d.icon, `Drone actif : ${d.name}`, d.desc);
        });
        droneGrid.appendChild(b);
      });
      wrap.appendChild(droneGrid);

      // 3D Hero Aura Customization
      const auraH = document.createElement("div");
      auraH.className = "shop-section-title";
      auraH.textContent = "✨ COULEUR D'AURA 3D DU HÉROS (CAMPUS & COMBAT)";
      wrap.appendChild(auraH);

      const auraRow = document.createElement("div");
      auraRow.className = "aura-swatch-row";
      AURA_PRESETS.forEach((a) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `aura-swatch-btn${this.auraPresetId === a.id ? " active" : ""}`;
        b.setAttribute("data-aura", a.id);
        b.innerHTML = `<span class="aura-dot" style="background:${a.cssHex}"></span>${a.name}`;
        b.addEventListener("click", () => {
          this.auraPresetId = a.id;
          this.campus.setHeroAura(a.hex);
          this.sound.uiClick();
          this.persistSave();
          this.renderCarnetTab("talents");
        });
        auraRow.appendChild(b);
      });
      wrap.appendChild(auraRow);

      // Synth Audio Jukebox Selector
      const jbH = document.createElement("div");
      jbH.className = "shop-section-title";
      jbH.textContent = "🎵 JUKEBOX AUDIO & SYNTHÉTISEUR";
      wrap.appendChild(jbH);

      const jbRow = document.createElement("div");
      jbRow.className = "jukebox-row";
      const modes: { id: JukeboxMode; label: string }[] = [
        { id: "auto", label: "🔄 Auto" },
        { id: "campus", label: "🏛️ Académie" },
        { id: "faille", label: "🔥 Boss Faille" },
        { id: "lofi", label: "☕ Chill Lo-Fi" },
        { id: "cyber", label: "⚡ Cyber Synth" },
      ];
      modes.forEach((m) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `aura-swatch-btn${this.sound.jukeboxMode === m.id ? " active" : ""}`;
        b.setAttribute("data-jukebox", m.id);
        b.textContent = m.label;
        b.addEventListener("click", () => {
          this.sound.unlock();
          this.sound.setJukeboxMode(m.id);
          this.sound.uiClick();
          this.renderCarnetTab("talents");
        });
        jbRow.appendChild(b);
      });
      wrap.appendChild(jbRow);
      return;
    }

    if (tab === "quests") {
      const wrap = document.getElementById("quests-content")!;
      wrap.innerHTML = "";
      const weatherInfo = WEATHER_CONFIGS[this.weather];
      const wCard = document.createElement("div");
      wCard.className = "xp-summary-card";
      wCard.innerHTML = `
        <div class="xp-head">
          <strong>${weatherInfo.icon} MÉTÉO DU JOUR : ${weatherInfo.label}</strong>
          <span class="shop-stock-pill">Jour ${this.dayNumber} AVR</span>
        </div>
        <small style="color:#cbd5e1;font-size:12.5px;">${weatherInfo.bonusDesc}</small>
      `;
      wrap.appendChild(wCard);

      // Quick Persona Campus Event trigger card
      const evDoneToday = this.campusEventDay === this.dayNumber;
      const evBtn = document.createElement("button");
      evBtn.type = "button";
      evBtn.id = "btn-carnet-campus-event";
      evBtn.className = "debugrush-banner-btn";
      evBtn.style.marginBottom = "10px";
      evBtn.innerHTML = `
        <span>🎲 <strong>ÉVÉNEMENT CAMPUS DU JOUR</strong> — Dialogue interactif à 3 choix !</span>
        <span class="chrono-best-tag">${evDoneToday ? "✅ Vu aujourd'hui (Rejouer)" : "✨ DISPONIBLE"}</span>
      `;
      evBtn.addEventListener("click", () => {
        this.toggleNotebook(false);
        this.openCampusEvent();
      });
      wrap.appendChild(evBtn);

      this.dailyQuests.forEach((q) => {
        const def = DAILY_QUEST_POOL.find((d) => d.id === q.id);
        if (!def) return;
        const ready = q.progress >= def.target && !q.claimed;
        const card = document.createElement("div");
        card.className = `quest-card${ready ? " ready" : ""}${q.claimed ? " claimed" : ""}`;
        card.innerHTML = `
          <div class="quest-info">
            <strong>${def.icon} ${def.title}</strong>
            <small>Progression : ${q.progress} / ${def.target} · Récompense : +${def.rewardXp} XP &amp; +¥${def.rewardCredits}</small>
          </div>
        `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `shop-buy-btn${ready ? " equip-btn" : ""}`;
        btn.disabled = !ready;
        btn.textContent = q.claimed
          ? "✅ RÉCLAMÉE"
          : ready
            ? "🎁 RÉCLAMER"
            : `${q.progress}/${def.target}`;
        btn.addEventListener("click", () => {
          if (!ready) return;
          q.claimed = true;
          const yen = this.addCredits(def.rewardCredits);
          this.gainXp(def.rewardXp);
          this.sound.weakChime();
          this.persistSave();
          this.refreshCalendarHud();
          this.renderCarnetTab("quests");
          this.showToast(
            "🎁",
            `Contrat validé : ${def.title}`,
            `+${def.rewardXp} XP & +¥${yen} Crédits !`,
          );
        });
        card.appendChild(btn);
        wrap.appendChild(card);
      });

      // Local Infinite Tower Leaderboard
      const board = document.createElement("div");
      board.className = "tower-board";
      const rowsHtml =
        this.towerLeaderboard.length === 0
          ? `<div style="font-size:12px;color:#94a3b8;padding:6px 0;">Aucun record enregistré. Lance la 🗼 Tour de la Faille depuis la Carte !</div>`
          : this.towerLeaderboard
              .slice(0, 5)
              .map(
                (r, i) =>
                  `<div class="tower-row"><span>#${i + 1} · <strong>Étage ${r.floor}</strong> · ${r.hero}</span><small style="color:#cbd5e1">${r.weapon} · ${r.date}</small></div>`,
              )
              .join("");
      board.innerHTML = `
        <div class="xp-head" style="margin-bottom:6px;">
          <strong>🗼 CLASSEMENT LOCAL · TOUR DE LA FAILLE</strong>
          <span class="shop-stock-pill">Record : Étage ${this.stats.towerBestFloor}</span>
        </div>
        ${rowsHtml}
      `;
      wrap.appendChild(board);
      return;
    }

    if (tab === "shop") {
      const wrap = document.getElementById("shop-content")!;
      wrap.innerHTML = "";

      const h0 = document.createElement("div");
      h0.className = "shop-section-title";
      h0.textContent = "⚔️ ARMURERIE 3D — 6 ARMES NÉON VISIBLES EN MAIN";
      wrap.appendChild(h0);

      const g0 = document.createElement("div");
      g0.className = "shop-grid";
      WEAPONS.forEach((w) => {
        const owned = this.ownedWeapons.has(w.id);
        const equipped = this.equippedWeapon === w.id;
        const card = document.createElement("div");
        card.className = `shop-item-card${equipped ? " equipped" : ""}`;
        card.innerHTML = `
          <div class="shop-item-head">
            <strong><span class="weapon-swatch-bar" style="background:${w.cssHex};box-shadow:0 0 8px ${w.cssHex}"></span>${w.icon} ${w.name}</strong>
            <span class="shop-stock-pill">${equipped ? "EN MAIN" : owned ? "FORGÉE" : `¥${w.price}`}</span>
          </div>
          <small>${w.desc}</small>
        `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `shop-buy-btn${owned ? " equip-btn" : ""}`;
        btn.setAttribute("data-weapon", w.id);
        if (equipped) {
          btn.disabled = true;
          btn.textContent = "✅ ÉQUIPÉE EN 3D";
        } else if (owned) {
          btn.textContent = "⚔️ ÉQUIPER CETTE ARME";
          btn.addEventListener("click", () => {
            this.equippedWeapon = w.id;
            this.campus.setHeroWeapon(w.shape, w.colorHex);
            this.sound.weakChime();
            this.persistSave();
            this.renderCarnetTab("shop");
            this.showToast(w.icon, `Arme équipée : ${w.name}`, w.desc);
          });
        } else {
          btn.disabled = this.credits < w.price;
          btn.textContent = `FORGER & ÉQUIPER · ¥${w.price}`;
          btn.addEventListener("click", () => {
            if (this.credits < w.price) return;
            this.credits -= w.price;
            this.ownedWeapons.add(w.id);
            this.equippedWeapon = w.id;
            this.campus.setHeroWeapon(w.shape, w.colorHex);
            this.sound.levelUpFanfare();
            this.unlockTrophy("neon_armorer");
            this.persistSave();
            this.refreshCalendarHud();
            this.renderCarnetTab("shop");
            this.showToast(w.icon, `Arme 3D forgée : ${w.name} !`, w.desc);
          });
        }
        card.appendChild(btn);
        g0.appendChild(card);
      });
      wrap.appendChild(g0);

      const h1 = document.createElement("div");
      h1.className = "shop-section-title";
      h1.textContent = "CONSOMMABLES DE COMBAT (UTILISABLES EN DONJON)";
      wrap.appendChild(h1);

      const g1 = document.createElement("div");
      g1.className = "shop-grid";
      SHOP_CONSUMABLES.forEach((item) => {
        const qty = this.inventory[item.id] ?? 0;
        const card = document.createElement("div");
        card.className = "shop-item-card";
        card.innerHTML = `
          <div class="shop-item-head">
            <strong>${item.icon} ${item.name}</strong>
            <span class="shop-stock-pill">Sac : x${qty}</span>
          </div>
          <small>${item.desc}</small>
        `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "shop-buy-btn";
        btn.disabled = this.credits < item.price;
        btn.textContent = `ACHETER · ¥${item.price}`;
        btn.addEventListener("click", () => {
          if (this.credits < item.price) return;
          this.credits -= item.price;
          this.inventory[item.id] = (this.inventory[item.id] ?? 0) + 1;
          this.sound.terminalSync();
          this.persistSave();
          this.refreshCalendarHud();
          this.renderCarnetTab("shop");
          this.showToast(
            item.icon,
            `Acheté : ${item.name}`,
            `En stock : x${this.inventory[item.id]} · Crédits restants : ¥${this.credits}`,
          );
        });
        card.appendChild(btn);
        g1.appendChild(card);
      });
      wrap.appendChild(g1);

      const h2 = document.createElement("div");
      h2.className = "shop-section-title";
      h2.textContent = "PUCES CYBER (1 ÉQUIPABLE · BONUS PERMANENT)";
      wrap.appendChild(h2);

      const g2 = document.createElement("div");
      g2.className = "shop-grid";
      SHOP_CHIPS.forEach((chip) => {
        const owned = this.ownedChips.has(chip.id);
        const equipped = this.equippedChip === chip.id;
        const card = document.createElement("div");
        card.className = `shop-item-card${equipped ? " equipped" : ""}`;
        card.innerHTML = `
          <div class="shop-item-head">
            <strong>${chip.icon} ${chip.name}</strong>
            <span class="shop-stock-pill">${equipped ? "ÉQUIPÉE" : owned ? "POSSÉDÉE" : `¥${chip.price}`}</span>
          </div>
          <small>${chip.desc}</small>
        `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `shop-buy-btn${owned ? " equip-btn" : ""}`;
        if (equipped) {
          btn.textContent = "✅ ÉQUIPÉE (RETIRER)";
          btn.addEventListener("click", () => {
            this.equippedChip = null;
            this.sound.uiClick();
            this.persistSave();
            this.renderCarnetTab("shop");
          });
        } else if (owned) {
          btn.textContent = "⚡ ÉQUIPER CETTE PUCE";
          btn.addEventListener("click", () => {
            this.equippedChip = chip.id;
            this.sound.weakChime();
            this.unlockTrophy("shop_chip");
            this.persistSave();
            this.renderCarnetTab("shop");
          });
        } else {
          btn.disabled = this.credits < chip.price;
          btn.textContent = `ACHETER & ÉQUIPER · ¥${chip.price}`;
          btn.addEventListener("click", () => {
            if (this.credits < chip.price) return;
            this.credits -= chip.price;
            this.ownedChips.add(chip.id);
            this.equippedChip = chip.id;
            this.sound.weakChime();
            this.unlockTrophy("shop_chip");
            this.persistSave();
            this.refreshCalendarHud();
            this.renderCarnetTab("shop");
            this.showToast(chip.icon, `${chip.name} équipée !`, chip.desc);
          });
        }
        card.appendChild(btn);
        g2.appendChild(card);
      });
      wrap.appendChild(g2);
      return;
    }

    if (tab === "confidants") {
      const list = document.getElementById("confidant-list")!;
      list.innerHTML = "";
      (["nox", "strategia", "ally"] as ConfidantId[]).forEach((cid) => {
        const cfg = CONFIDANTS[cid];
        const rank = this.confidants[cid];
        const stars = "★".repeat(rank) + "☆".repeat(3 - rank);
        const unlockedDesc =
          rank === 0
            ? "Aucun passif débloqué — parle-lui pour monter au Rang 1 !"
            : cfg.scenes
                .slice(0, rank)
                .map((s) => `✅ ${s.passiveName} (${s.passiveDesc})`)
                .join(" · ");
        const card = document.createElement("div");
        card.className = "conf-card";
        card.innerHTML = `
          <img src="${cfg.portrait}" alt="${cfg.name}" />
          <div class="conf-card-body">
            <div class="conf-card-top">
              <strong>${cfg.name}</strong>
              <span class="shop-stock-pill">${cfg.arcana}</span>
              <span class="conf-stars">${stars}</span>
            </div>
            <div class="conf-passives">${cfg.zoneLabel} · ${unlockedDesc}</div>
          </div>
        `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "shop-buy-btn equip-btn";
        btn.textContent = rank >= 3 ? "💬 BONUS" : "💬 PARLER";
        btn.addEventListener("click", () => {
          this.toggleNotebook(false);
          this.openConfidantScene(cid);
        });
        card.appendChild(btn);
        list.appendChild(card);
      });
      return;
    }

    // Trophies tab
    const list = document.getElementById("trophy-list")!;
    list.innerHTML = "";
    TROPHIES.forEach((tr) => {
      const unlocked = this.unlockedTrophies.has(tr.id);
      const row = document.createElement("div");
      row.className = `trophy-card${unlocked ? " unlocked" : ""}`;
      row.innerHTML = `
        <div class="trophy-ico">${unlocked ? tr.icon : "🔒"}</div>
        <div class="trophy-meta">
          <strong>${tr.name} ${unlocked ? "✅" : ""}</strong>
          <small>${tr.desc}</small>
        </div>
        <span class="shop-stock-pill">+¥${tr.rewardCredits}</span>
      `;
      list.appendChild(row);
    });
  }

  private openConfidantScene(cid: ConfidantId) {
    this.sound.uiClick();
    const cfg = CONFIDANTS[cid];
    const currentRank = this.confidants[cid];
    this.activeConfidantId = cid;
    this.pendingConfidantChoice = null;

    (document.getElementById("conf-portrait") as HTMLImageElement).src =
      cfg.portrait;
    document.getElementById("conf-title")!.textContent = cfg.name;
    const outcomeEl = document.getElementById("conf-outcome")!;
    const choicesEl = document.getElementById("conf-choices")!;
    outcomeEl.classList.add("hidden");
    choicesEl.innerHTML = "";

    if (currentRank >= cfg.scenes.length) {
      // Already MAX Rank 3 -> warm repeatable bonus hangout!
      document.getElementById("conf-arcana")!.textContent =
        `${cfg.arcana} · RANG MAX ★★★`;
      document.getElementById("conf-scene-title")!.textContent =
        "Session Tactique Bonus";
      document.getElementById("conf-prompt")!.textContent =
        `« Ton lien avec ${cfg.name} est déjà au Rang MAX ! Tu veux prendre un moment ensemble pour charger +15% d'Ultime et gagner +¥100 ? »`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "conf-choice-btn";
      btn.textContent = "☕ Prendre une pause tactique (+15% Ultime & +¥100)";
      btn.addEventListener("click", () => {
        this.credits += 100;
        this.initialUltime = Math.min(100, this.initialUltime + 15);
        this.elConfDialog.close();
        this.persistSave();
        this.advanceTimeSlot(`★ MOMENT AVEC ${cfg.name.toUpperCase()} · +¥100 & +15% ULT !`);
      });
      choicesEl.appendChild(btn);
      this.elConfDialog.showModal();
      return;
    }

    const scene = cfg.scenes[currentRank];
    document.getElementById("conf-arcana")!.textContent =
      `${cfg.arcana} · RANG ${currentRank} → ${scene.rank}`;
    document.getElementById("conf-scene-title")!.textContent = scene.title;
    document.getElementById("conf-prompt")!.textContent = scene.prompt;

    scene.choices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "conf-choice-btn";
      btn.textContent = choice.label;
      btn.addEventListener("click", () => {
        this.sound.weakChime();
        this.pendingConfidantChoice = choice;
        choicesEl.innerHTML = "";
        document.getElementById("conf-reply")!.textContent = choice.reply;
        document.getElementById("conf-passive-box")!.innerHTML =
          `<strong>⚡ PASSIF DÉBLOQUÉ : ${scene.passiveName}</strong><br>${scene.passiveDesc} (+¥${choice.bonusCredits})`;
        outcomeEl.classList.remove("hidden");
      });
      choicesEl.appendChild(btn);
    });

    this.elConfDialog.showModal();
  }

  private confirmConfidantRankUp() {
    if (!this.activeConfidantId || !this.pendingConfidantChoice) {
      this.elConfDialog.close();
      return;
    }
    const cid = this.activeConfidantId;
    const choice = this.pendingConfidantChoice;
    const cfg = CONFIDANTS[cid];
    const nextRank = Math.min(3, this.confidants[cid] + 1);
    this.confidants[cid] = nextRank;
    const yen = this.addCredits(choice.bonusCredits);
    this.initialUltime = Math.min(100, this.initialUltime + choice.bonusUlt);

    if (cid === "nox" && nextRank === 1) this.bonusMaxHp += 20;
    if (cid === "strategia" && nextRank === 1) this.bonusAtk += 10;
    if (cid === "strategia" && nextRank === 3) this.bonusAtk += 20;

    this.elConfDialog.close();
    if (nextRank >= 3) this.unlockTrophy("confidant_max");
    this.gainXp(85);
    this.recordQuestProgress("confidant", 1);
    this.persistSave();
    this.advanceTimeSlot(
      `🤝 ${cfg.name.toUpperCase()} RANG ${nextRank} · +85 XP · +¥${yen} !`,
    );
  }

  private openChronoQuiz() {
    this.sound.uiClick();
    this.startChronoRound();
    if (!this.elChronoDialog.open) {
      this.elChronoDialog.showModal();
    }
  }

  private startChronoRound() {
    this.chronoDeck = [...CHRONO_QUESTIONS].sort(() => Math.random() - 0.5);
    this.chronoTimeLeft = 60;
    this.chronoScore = 0;
    this.chronoStreak = 1;
    this.chronoIdx = 0;
    this.chronoLocked = false;
    this.chronoActive = true;
    document.getElementById("chrono-play-area")!.classList.remove("hidden");
    document.getElementById("chrono-result-area")!.classList.add("hidden");
    this.renderChronoQuestion();
  }

  private renderChronoQuestion() {
    if (this.chronoIdx >= this.chronoDeck.length) {
      this.finishChronoRound();
      return;
    }
    const q = this.chronoDeck[this.chronoIdx];
    document.getElementById("chrono-tag")!.textContent = q.tag;
    document.getElementById("chrono-question")!.textContent = q.question;
    document.getElementById("chrono-score")!.textContent = String(
      this.chronoScore,
    );
    document.getElementById("chrono-streak")!.textContent =
      `x${this.chronoStreak}`;
    document.getElementById("chrono-count")!.textContent =
      `${this.chronoIdx + 1} / ${this.chronoDeck.length}`;
    const fb = document.getElementById("chrono-feedback")!;
    fb.classList.add("hidden");

    const box = document.getElementById("chrono-choices")!;
    box.innerHTML = "";
    this.chronoLocked = false;

    q.choices.forEach((txt, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chrono-choice-btn";
      btn.textContent = txt;
      btn.addEventListener("click", () => {
        if (this.chronoLocked || !this.chronoActive) return;
        this.chronoLocked = true;
        const ok = idx === q.correctIdx;
        btn.classList.add(ok ? "correct" : "wrong");
        if (ok) {
          this.sound.weakChime();
          const pts = 100 * this.chronoStreak;
          this.chronoScore += pts;
          this.chronoStreak = Math.min(4, this.chronoStreak + 1);
          fb.textContent = `✅ +${pts} pts ! ${q.why}`;
        } else {
          this.sound.hitPlayer();
          this.chronoStreak = 1;
          box.children[q.correctIdx]?.classList.add("correct");
          fb.textContent = `❌ Mauvaise réponse — ${q.why}`;
        }
        fb.classList.remove("hidden");
        document.getElementById("chrono-score")!.textContent = String(
          this.chronoScore,
        );
        document.getElementById("chrono-streak")!.textContent =
          `x${this.chronoStreak}`;
        setTimeout(() => {
          if (!this.chronoActive) return;
          this.chronoIdx++;
          this.renderChronoQuestion();
        }, 1050);
      });
      box.appendChild(btn);
    });
  }

  private finishChronoRound() {
    this.chronoActive = false;
    document.getElementById("chrono-play-area")!.classList.add("hidden");
    const resArea = document.getElementById("chrono-result-area")!;
    resArea.classList.remove("hidden");
    const atkGain = Math.max(4, Math.min(18, Math.round(this.chronoScore / 110)));
    const yenGain = Math.max(60, Math.round(this.chronoScore * 0.25));
    if (this.chronoScore > this.stats.chronoBestScore) {
      this.stats.chronoBestScore = this.chronoScore;
    }
    if (this.chronoScore >= 600) {
      this.unlockTrophy("chrono_ace");
    }
    document.getElementById("chrono-res-title")!.textContent =
      `⏱️ SCORE : ${this.chronoScore} PTS !`;
    document.getElementById("chrono-res-desc")!.textContent =
      `Record : ${this.stats.chronoBestScore} pts. Récompense : +${atkGain} ATQ & +¥${yenGain} Crédits Devona !`;
  }

  private claimChronoRewards() {
    const atkGain = Math.max(4, Math.min(18, Math.round(this.chronoScore / 110)));
    const yenGain = this.addCredits(
      Math.max(60, Math.round(this.chronoScore * 0.25)),
    );
    const xpGain = Math.max(45, Math.round(this.chronoScore * 0.14));
    this.bonusAtk += atkGain;
    this.elChronoDialog.close();
    this.gainXp(xpGain);
    this.persistSave();
    this.advanceTimeSlot(
      `⏱️ DÉFI CHRONO (${this.chronoScore} pts) · +${atkGain} ATQ · +${xpGain} XP · +¥${yenGain} !`,
    );
  }

  private openSandboxIde(challengeIdx?: number) {
    this.sound.uiClick();
    const idx =
      challengeIdx !== undefined
        ? challengeIdx
        : Math.max(
            0,
            SANDBOX_CHALLENGES.findIndex(
              (c) => !this.completedSandboxes.has(c.id),
            ),
          );
    this.loadSandboxChallenge(SANDBOX_CHALLENGES[idx] ?? SANDBOX_CHALLENGES[0]);
    if (!this.elSandboxDialog.open) {
      this.elSandboxDialog.showModal();
    }
  }

  private loadSandboxChallenge(ch: SandboxChallenge) {
    this.sandboxToken++;
    (document.getElementById("btn-sb-run") as HTMLButtonElement).disabled = false;
    this.activeSandbox = ch;
    this.sandboxPassed = false;
    document.getElementById("sb-tag")!.textContent =
      `SANDBOX JS LIVE · ${ch.tag}`;
    document.getElementById("sb-title")!.textContent = ch.title;
    document.getElementById("sb-briefing")!.textContent = ch.briefing;
    (document.getElementById("sb-editor") as HTMLTextAreaElement).value =
      ch.starterCode;
    document.getElementById("sb-hint-bar")!.classList.add("hidden");
    document.getElementById("sb-results")!.innerHTML = "";
    document.getElementById("sb-win-bar")!.classList.add("hidden");

    const pills = document.getElementById("sb-challenge-pills")!;
    pills.innerHTML = "";
    SANDBOX_CHALLENGES.forEach((item, i) => {
      const done = this.completedSandboxes.has(item.id);
      const b = document.createElement("button");
      b.type = "button";
      b.className = `sb-pill${item.id === ch.id ? " active" : ""}${done ? " done" : ""}`;
      b.textContent = `${done ? "✅" : `#${i + 1}`} ${item.fnName}`;
      b.addEventListener("click", () => {
        this.sound.uiClick();
        this.loadSandboxChallenge(item);
      });
      pills.appendChild(b);
    });
  }

  private sandboxToken = 0;
  private async runActiveSandboxTests() {
    const code = (
      document.getElementById("sb-editor") as HTMLTextAreaElement
    ).value;
    const token = ++this.sandboxToken;
    const out = document.getElementById("sb-results")!;
    const btn = document.getElementById("btn-sb-run") as HTMLButtonElement;
    btn.disabled = true;
    this.sandboxPassed = false;
    document.getElementById("sb-win-bar")!.classList.add("hidden");
    out.textContent = "Exécution des tests…";
    const report = await executeSandbox(this.activeSandbox, code);
    if (token !== this.sandboxToken) return;
    btn.disabled = false;
    if (!this.elSandboxDialog.open) return;
    out.innerHTML = "";

    if (report.compileError) {
      this.sound.hitPlayer();
      const row = document.createElement("div");
      row.className = "sb-test-row";
      row.textContent = `❌ Erreur JS : ${report.compileError}`;
      out.appendChild(row);
      document.getElementById("sb-win-bar")!.classList.add("hidden");
      return;
    }

    report.results.forEach((r) => {
      const row = document.createElement("div");
      row.className = `sb-test-row${r.passed ? " pass" : ""}`;
      row.textContent = r.passed
        ? `✅ PASS ${r.label} === ${r.expected}`
        : r.error
          ? `❌ FAIL ${r.label} — Exception : ${r.error}`
          : `❌ FAIL ${r.label} — Reçu : ${r.actual} (Attendu : ${r.expected})`;
      out.appendChild(row);
    });

    const winBar = document.getElementById("sb-win-bar")!;
    if (report.allPassed) {
      this.sandboxPassed = true;
      this.sound.weakChime();
      document.getElementById("sb-win-title")!.textContent =
        `✅ 100% TESTS RÉUSSIS ! (+${this.activeSandbox.rewardAtk} ATQ · +${this.activeSandbox.rewardXp} XP · +¥${this.activeSandbox.rewardCredits})`;
      winBar.classList.remove("hidden");
    } else {
      this.sandboxPassed = false;
      this.sound.hitPlayer();
      winBar.classList.add("hidden");
    }
  }

  private claimSandboxReward() {
    if (!this.sandboxPassed) return;
    const ch = this.activeSandbox;
    const firstClear = !this.completedSandboxes.has(ch.id);
    this.completedSandboxes.add(ch.id);
    this.unlockTrophy("sandbox_coder");
    this.checkDevRankTrophy();
    this.recordQuestProgress("sandbox", 1);
    const yen = this.addCredits(
      firstClear ? ch.rewardCredits : Math.round(ch.rewardCredits * 0.4),
    );
    const xpGain = firstClear ? ch.rewardXp : 35;
    if (firstClear) this.bonusAtk += ch.rewardAtk;
    this.gainXp(xpGain);
    this.elSandboxDialog.close();
    this.persistSave();
    this.refreshCalendarHud();
    this.showToast(
      "💻",
      `Sandbox validé : ${ch.fnName}()`,
      `${firstClear ? `+${ch.rewardAtk} ATQ · ` : ""}+${xpGain} XP & +¥${yen} !`,
    );
  }

  private openDebugRush() {
    this.sound.uiClick();
    if (!this.elDebugRushDialog.open) {
      this.elDebugRushDialog.showModal();
    }
    this.startDebugRushRound();
  }

  private startDebugRushRound() {
    this.debugRushActive = true;
    this.debugRushTimeLeft = 60;
    this.debugRushScore = 0;
    this.debugRushCombo = 1;
    this.debugRushFixed = 0;
    this.debugRushIdx = 0;
    this.debugRushLocked = false;
    this.debugRushDeck = [...DEBUG_RUSH_BUGS].sort(() => Math.random() - 0.5);
    document.getElementById("dr-play-area")!.classList.remove("hidden");
    document.getElementById("dr-result-area")!.classList.add("hidden");
    document.getElementById("dr-feedback")!.classList.add("hidden");
    this.renderDebugRushBug();
  }

  private renderDebugRushBug() {
    if (this.debugRushIdx >= this.debugRushDeck.length) {
      this.finishDebugRushRound();
      return;
    }
    const bug = this.debugRushDeck[this.debugRushIdx];
    document.getElementById("dr-timer")!.textContent =
      `${this.debugRushTimeLeft.toFixed(1)}s`;
    document.getElementById("dr-score")!.textContent = String(this.debugRushScore);
    document.getElementById("dr-combo")!.textContent = `x${this.debugRushCombo}`;
    document.getElementById("dr-count")!.textContent = String(this.debugRushFixed);
    document.getElementById("dr-tag")!.textContent = bug.tag;
    document.getElementById("dr-bug-title")!.textContent = bug.title;
    document.getElementById("dr-snippet")!.textContent = bug.snippet;

    const choicesEl = document.getElementById("dr-choices")!;
    choicesEl.innerHTML = "";
    const indexed = bug.choices.map((text, origIdx) => ({ text, origIdx }));
    indexed.sort(() => Math.random() - 0.5);

    indexed.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chrono-choice-btn";
      btn.textContent = opt.text;
      btn.addEventListener("click", () => {
        if (!this.debugRushActive || this.debugRushLocked) return;
        this.debugRushLocked = true;
        const fb = document.getElementById("dr-feedback")!;
        fb.classList.remove("hidden");
        const isCorrect = opt.origIdx === bug.correctIdx;
        if (isCorrect) {
          this.sound.weakChime();
          const pts = 110 * this.debugRushCombo;
          this.debugRushScore += pts;
          this.debugRushFixed++;
          this.debugRushCombo = Math.min(5, this.debugRushCombo + 1);
          this.debugRushTimeLeft = Math.min(60, this.debugRushTimeLeft + 3);
          btn.classList.add("correct");
          fb.textContent = `✅ PATCHÉ (+${pts} pts · +3s · Combo x${this.debugRushCombo}) ! ${bug.why}`;
        } else {
          this.sound.hitPlayer();
          this.debugRushCombo = 1;
          btn.classList.add("wrong");
          fb.textContent = `❌ Mauvais patch ! ${bug.why}`;
        }
        document.getElementById("dr-score")!.textContent = String(this.debugRushScore);
        document.getElementById("dr-combo")!.textContent = `x${this.debugRushCombo}`;
        document.getElementById("dr-count")!.textContent = String(this.debugRushFixed);
        window.setTimeout(() => {
          this.debugRushIdx++;
          this.debugRushLocked = false;
          fb.classList.add("hidden");
          if (this.debugRushActive) this.renderDebugRushBug();
        }, 900);
      });
      choicesEl.appendChild(btn);
    });
  }

  private finishDebugRushRound() {
    this.debugRushActive = false;
    document.getElementById("dr-play-area")!.classList.add("hidden");
    const resArea = document.getElementById("dr-result-area")!;
    resArea.classList.remove("hidden");
    if (this.debugRushScore > this.stats.debugRushBestScore) {
      this.stats.debugRushBestScore = this.debugRushScore;
    }
    this.checkDevRankTrophy();
    const atkBonus = Math.min(14, Math.max(2, Math.floor(this.debugRushScore / 260)));
    const yenEst = Math.max(80, Math.round(this.debugRushScore * 0.24));
    const xpEst = Math.max(50, Math.round(this.debugRushScore * 0.14));
    document.getElementById("dr-res-title")!.textContent =
      `🐛 SCORE : ${this.debugRushScore} PTS (${this.debugRushFixed} BUGS PATCHÉS)`;
    document.getElementById("dr-res-desc")!.textContent =
      `Record personnel : ${this.stats.debugRushBestScore} pts · Récompenses : +${atkBonus} ATQ, +${xpEst} XP & +¥${yenEst} !`;
    this.persistSave();
  }

  private claimDebugRushRewards() {
    const atkBonus = Math.min(14, Math.max(2, Math.floor(this.debugRushScore / 260)));
    const yenBase = Math.max(80, Math.round(this.debugRushScore * 0.24));
    const xpGain = Math.max(50, Math.round(this.debugRushScore * 0.14));
    this.bonusAtk += atkBonus;
    const yen = this.addCredits(yenBase);
    this.gainXp(xpGain);
    this.recordQuestProgress("pr", 1);
    this.elDebugRushDialog.close();
    this.persistSave();
    this.refreshCalendarHud();
    this.showToast(
      "🐛",
      `Debug Rush validé (${this.debugRushScore} pts)`,
      `+${atkBonus} ATQ · +${xpGain} XP & +¥${yen} Crédits !`,
    );
  }

  private openCampusEvent() {
    this.sound.uiClick();
    const idx = (this.dayNumber + this.timeSlot) % CAMPUS_EVENTS.length;
    const ev = CAMPUS_EVENTS[idx];
    this.activeCampusEvent = ev;
    this.pendingEventChoice = null;

    (document.getElementById("ev-portrait") as HTMLImageElement).src = ev.portrait;
    document.getElementById("ev-tag")!.textContent = ev.tag;
    document.getElementById("ev-title")!.textContent = ev.title;
    document.getElementById("ev-speaker")!.textContent = ev.speaker;
    document.getElementById("ev-prompt")!.textContent = ev.prompt;
    document.getElementById("ev-outcome")!.classList.add("hidden");

    const choicesWrap = document.getElementById("ev-choices")!;
    choicesWrap.innerHTML = "";
    choicesWrap.classList.remove("hidden");

    ev.choices.forEach((ch) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "conf-choice-btn";
      btn.textContent = ch.label;
      btn.addEventListener("click", () => {
        this.sound.weakChime();
        this.pendingEventChoice = ch;
        choicesWrap.classList.add("hidden");
        document.getElementById("ev-outcome-text")!.textContent = ch.outcome;
        const parts: string[] = [];
        if (ch.deltaXp > 0) parts.push(`+${ch.deltaXp} XP`);
        if (ch.deltaCredits > 0) parts.push(`+¥${ch.deltaCredits}`);
        if (ch.deltaAtk > 0) parts.push(`+${ch.deltaAtk} ATQ`);
        if (ch.deltaHp > 0) parts.push(`+${ch.deltaHp} PV Max`);
        if (ch.grantPotion) parts.push(`+1 🧪 Sérum Nano`);
        if (ch.grantCardPack) parts.push(`+1 🃏 Carte Esprit Dev !`);
        document.getElementById("ev-rewards-box")!.textContent =
          `🎁 Récompense : ${parts.join(" · ")}`;
        document.getElementById("ev-outcome")!.classList.remove("hidden");
      });
      choicesWrap.appendChild(btn);
    });

    if (!this.elEventDialog.open) {
      this.elEventDialog.showModal();
    }
  }

  private claimCampusEvent() {
    const ch = this.pendingEventChoice;
    if (!ch || !this.activeCampusEvent) {
      this.elEventDialog.close();
      return;
    }
    const firstToday = this.campusEventDay !== this.dayNumber;
    const mult = firstToday ? 1 : 0.35;
    this.campusEventDay = this.dayNumber;

    const xpGain = Math.round(ch.deltaXp * mult);
    const yen = this.addCredits(Math.round(ch.deltaCredits * mult));
    const atkGain = Math.round(ch.deltaAtk * mult);
    const hpGain = Math.round(ch.deltaHp * mult);
    this.bonusAtk += atkGain;
    this.bonusMaxHp += hpGain;
    if (ch.grantPotion && firstToday) {
      this.inventory.potion = (this.inventory.potion ?? 0) + 1;
    }
    let cardMsg = "";
    if (ch.grantCardPack && firstToday) {
      const card = rollCardPack(Array.from(this.ownedCards));
      const already = this.ownedCards.has(card.id);
      this.ownedCards.add(card.id);
      this.cardRanks[card.id] = already
        ? Math.min(3, (this.cardRanks[card.id] ?? 1) + 1)
        : 1;
      if (!already && this.equippedCards.length < 3) {
        this.equippedCards.push(card.id);
      }
      this.unlockTrophy("persona_summoner");
      cardMsg = ` · Carte ${card.icon} ${card.name} !`;
    }
    this.gainXp(xpGain);
    this.elEventDialog.close();
    this.persistSave();
    this.refreshCalendarHud();
    this.showToast(
      "🎲",
      `Événement résolu : ${this.activeCampusEvent.speaker}`,
      `+${xpGain} XP · +¥${yen}${atkGain > 0 ? ` · +${atkGain} ATQ` : ""}${cardMsg}`,
    );
  }

  private enterPhotoMode() {
    if (this.mode !== "campus") return;
    this.sound.uiClick();
    this.campus.setPhotoMode(true, "idle");
    document.body.classList.add("photo-mode");
    this.elPhotoHud.classList.remove("hidden");
    document
      .querySelectorAll(".photo-chip[data-pose]")
      .forEach((b) =>
        b.classList.toggle("active", b.getAttribute("data-pose") === "idle"),
      );
  }

  private exitPhotoMode() {
    this.campus.setPhotoMode(false);
    document.body.classList.remove("photo-mode");
    this.elPhotoHud.classList.add("hidden");
  }

  private capturePhotoPng() {
    this.sound.cameraShutter();
    this.scene.environment = this.mode === "combat" || eco ? this.studio : this.campus.skyTextures?.[this.timeSlot] ?? this.studio;
    this.prepareLens?.(this.scene, this.mode);
    this.composer.render();
    try {
      const dataUrl = this.renderer.domElement.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `devona-3d-j${this.dayNumber}.png`;
      a.click();
    } catch {
      // Ignore download restrictions in sandboxed iframes
    }
    this.unlockTrophy("photo_artist");
    this.showToast(
      "📸",
      "Photo 3D capturée !",
      "Image PNG téléchargée depuis le Studio Devona.",
    );
  }

  private tryUseCombatItem(id: ConsumableId) {
    if (!this.combat || (this.inventory[id] ?? 0) <= 0) return;
    if (this.combat.useConsumable(id)) {
      this.inventory[id] = Math.max(0, (this.inventory[id] ?? 0) - 1);
      this.persistSave();
    }
  }

  private toggleNotebook(force?: boolean) {
    this.sound.uiClick();
    this.notebookOpen = force !== undefined ? force : !this.notebookOpen;
    if (this.notebookOpen) {
      this.toggleMap(false);
      this.selectCarnetTab(this.activeCarnetTab);
    }
    this.elNotebookModal.classList.toggle("hidden", !this.notebookOpen);
  }

  private toggleMap(force?: boolean) {
    if (force === undefined) this.sound.uiClick();
    this.mapOpen = force !== undefined ? force : !this.mapOpen;
    if (this.mapOpen) {
      this.notebookOpen = false;
      this.elNotebookModal.classList.add("hidden");
    }
    this.elMapModal.classList.toggle("hidden", !this.mapOpen);
    const wCfg = WEATHER_CONFIGS[this.weather];
    const mw = document.getElementById("map-weather-pill");
    if (mw) mw.textContent = `${wCfg.icon} ${wCfg.label}`;
    document.getElementById("map-dungeon-sub")!.textContent =
      `Infiltrer : ${CHAPTERS[this.chapterIndex].palaceName}`;
    const twSub = document.getElementById("map-tower-sub");
    if (twSub) {
      twSub.textContent = `Étages infinis & Classement · Record : Étage ${this.stats.towerBestFloor}`;
    }
    document.getElementById("map-shop-sub")!.textContent =
      `Solde : ¥${this.credits} · 6 Armes 3D, Puces & Sérums`;
    document.getElementById("map-rush-sub")!.textContent =
      `Vagues de Boss infinies · Record : Vague ${this.stats.bossRushBestWave}`;
    const evSub = document.getElementById("map-event-sub");
    if (evSub) {
      evSub.textContent =
        this.campusEventDay === this.dayNumber
          ? "✅ Déjà joué aujourd'hui (Rejouer pour bonus réduit)"
          : "✨ Événement Persona disponible aujourd'hui !";
    }
  }

  private applyCampusAtmosphere() {
    this.campus.applyWeather(this.weather);
    this.campus.applyTimeSlot(this.timeSlot);
    if (this.mode === "campus" || this.mode === "title") {
      const atm = this.campus.getTimeAtmosphere(this.timeSlot);
      this.scene.background = new THREE.Color(atm.bgHex);
      this.scene.fog = new THREE.FogExp2(atm.fogHex, atm.fogDensity);
      this.renderer.toneMappingExposure = atm.exposure;
    }
  }

  private refreshCalendarHud() {
    const slot = TIME_SLOTS[this.timeSlot];
    const wCfg = WEATHER_CONFIGS[this.weather];
    const weekday = WEEKDAYS[this.weekdayIdx % 7].slice(0, 3);
    document.getElementById("cal-date")!.textContent =
      `${this.dayNumber} AVR · ${weekday}`;
    document.getElementById("cal-slot")!.textContent =
      `${slot.icon} ${slot.label}`;
    const wEl = document.getElementById("cal-weather");
    if (wEl) {
      wEl.textContent = wCfg.icon;
      wEl.title = `${wCfg.label} — ${wCfg.bonusDesc}`;
    }
    const lvlEl = document.getElementById("cal-level");
    if (lvlEl) lvlEl.textContent = `Niv.${this.level}`;
    document.getElementById("cal-zone")!.textContent =
      ZONE_LABELS[this.campus.currentZone];
    document.getElementById("cal-deadline")!.textContent =
      this.daysLeft <= 1 ? "🔥 JOUR J" : `⏳ ${this.daysLeft}j`;
    document.getElementById("cal-stats")!.innerHTML = `
      <span>⚔️+${this.bonusAtk}</span>
      <span>❤️+${this.bonusMaxHp}</span>
      <span>¥${this.credits}</span>
    `;

    const hasTalentPt = this.talentPoints > 0;
    const hasClaimableQuest = this.dailyQuests.some((q) => {
      if (q.claimed) return false;
      const def = DAILY_QUEST_POOL.find((d) => d.id === q.id);
      return def ? q.progress >= def.target : false;
    });
    document
      .getElementById("tab-badge-build")
      ?.classList.toggle("hidden", !hasTalentPt);
    document
      .getElementById("tab-badge-quests")
      ?.classList.toggle("hidden", !hasClaimableQuest);
    document
      .getElementById("notebook-badge")
      ?.classList.toggle("hidden", !hasTalentPt && !hasClaimableQuest);

    const objEl = document.getElementById("cal-objective");
    if (objEl) {
      if (this.daysLeft <= 1) {
        objEl.textContent = "🔥 Jour J : Affronte le Boss (Carte → Combattre)";
      } else if (hasClaimableQuest) {
        objEl.textContent = "🎁 Récompense prête ! Ouvre Carnet → Quêtes";
      } else if (this.campus.currentZone === "rooftop") {
        objEl.textContent =
          "🔭 Toit : Code JS Live, Photo 3D ou Jukebox";
      } else if (this.campus.currentZone === "school") {
        objEl.textContent =
          "🏫 École : Corrige un bug (+15 ATQ) ou Quiz Chrono";
      } else if (this.campus.currentZone === "hideout") {
        objEl.textContent =
          "☕ Café : Parle à Nox (Survis à 1 K.O.)";
      } else if (hasTalentPt && this.bugsFixedTotal > 0) {
        objEl.textContent = "⚡ Point de Talent dispo ! (Carnet → Build)";
      } else if (this.bugsFixedTotal === 0) {
        objEl.textContent =
          "🎯 Va à l'École (Carte) pour ton 1er cours (+15 ATQ)";
      } else if (this.campusEventDay !== this.dayNumber) {
        objEl.textContent =
          "🎲 Événement du jour disponible sur la Place !";
      } else {
        objEl.textContent = `🎯 ${wCfg.icon} ${wCfg.bonusDesc}`;
      }
    }

    this.applyCampusAtmosphere();
  }

  private syncTrainingUiState(active: boolean) {
    document.body.classList.toggle("training-active", active);
    this.elTouchInteract.classList.toggle("hidden", active);
    this.elTouchStrike.classList.toggle("hidden", !active);
    if (!active) {
      this.strikeHeld = false;
      this.strikePointerId = null;
    }
  }

  private getCompactInteractBadge(item: ZoneInteractable): {
    ico: string;
    lbl: string;
  } {
    switch (item.id) {
      case "plaza-train":
        return { ico: "⚡", lbl: "DÉFIS" };
      case "plaza-shop":
        return { ico: "⚔️", lbl: "FORGE" };
      case "plaza-event":
        return { ico: "🎲", lbl: "EVENT" };
      case "plaza-ally":
        return { ico: "🤝", lbl: "ALLIÉ" };
      case "door-school":
        return { ico: "🏫", lbl: "ÉCOLE" };
      case "door-hideout":
        return { ico: "☕", lbl: "CAFÉ" };
      case "door-rooftop":
        return { ico: "🔭", lbl: "TOIT" };
      case "plaza-dungeon":
      case "hideout-dungeon":
        return { ico: "🔥", lbl: "BOSS" };
      case "school-class":
        return { ico: "📚", lbl: "COURS" };
      case "school-strategia":
        return { ico: "✦", lbl: "LIEN" };
      case "school-chrono":
        return { ico: "⏱️", lbl: "CHRONO" };
      case "rooftop-sandbox":
        return { ico: "💻", lbl: "CODE" };
      case "rooftop-photo":
        return { ico: "📸", lbl: "PHOTO" };
      case "rooftop-jukebox":
        return { ico: "🎵", lbl: "AUDIO" };
      case "hideout-nox":
        return { ico: "💬", lbl: "NOX" };
      case "school-exit":
      case "hideout-exit":
      case "rooftop-exit":
        return { ico: "🚪", lbl: "SORTIR" };
      default:
        return { ico: "⚡", lbl: "ACTION" };
    }
  }

  private advanceTimeSlot(bonusText: string) {
    this.sound.terminalSync();
    if (this.timeSlot < 2) {
      this.timeSlot = (this.timeSlot + 1) as TimeSlot;
    } else {
      this.timeSlot = 0;
      this.dayNumber++;
      this.weekdayIdx++;
      this.daysLeft = Math.max(0, this.daysLeft - 1);
      // Rotate dynamic 3D weather & refresh daily contracts on each new day!
      const weathers: WeatherId[] = ["clear", "sakura", "rain"];
      this.weather = weathers[this.dayNumber % weathers.length];
      if (this.dailyQuestDay !== this.dayNumber) {
        this.dailyQuestDay = this.dayNumber;
        this.dailyQuests = generateDailyQuests(this.dayNumber);
      }
    }

    const slot = TIME_SLOTS[this.timeSlot];
    const weekday = WEEKDAYS[this.weekdayIdx % 7];
    document.getElementById("flip-date")!.textContent =
      `${this.dayNumber} AVR · ${weekday}`;
    document.getElementById("flip-slot")!.textContent =
      `${slot.icon} ${slot.label}`;
    document.getElementById("flip-bonus")!.textContent = bonusText;

    this.elTimeFlip.classList.remove("hidden");
    this.refreshCalendarHud();
    this.persistSave();

    setTimeout(() => {
      this.elTimeFlip.classList.add("hidden");
      if (this.daysLeft === 0) {
        this.enterCombat(this.chapterIndex, false);
      }
    }, 1350);
  }

  private advanceDayAfterDungeon() {
    this.timeSlot = 0;
    this.dayNumber++;
    this.weekdayIdx++;
    this.refreshCalendarHud();
  }

  private flashTransition(cb: () => void) {
    this.elFlash.classList.add("active");
    setTimeout(() => {
      cb();
      setTimeout(() => this.elFlash.classList.remove("active"), 180);
    }, 200);
  }

  private travelToZone(zone: ZoneId) {
    this.sound.uiClick();
    this.flashTransition(() => {
      this.campus.setZone(zone);
      this.refreshCalendarHud();
    });
  }

  private openTrainingPicker() {
    this.sound.uiClick();
    this.trainingPickerOpen = true;
    this.elTrainingPicker.classList.remove("hidden");
  }

  private closeTrainingPicker() {
    this.trainingPickerOpen = false;
    this.elTrainingPicker.classList.add("hidden");
  }

  private startTrainingMode(mode: TrainingMode = this.selectedTrainingMode) {
    this.selectedTrainingMode = mode;
    this.syncTrainingUiState(true);
    this.elTrainingHud.classList.remove("hidden");
    this.elTrainingResult.classList.add("hidden");
    this.campus.startTrainingChallenge(mode);
  }

  private updateTrainingHud(st: TrainingState) {
    document.getElementById("tr-mode-badge")!.textContent = st.modeLabel;
    document.getElementById("tr-timer")!.textContent =
      `${st.timeLeft.toFixed(1)}s`;
    document.getElementById("tr-score")!.textContent = String(st.score);
    document.getElementById("tr-combo")!.textContent = `x${st.combo}`;
    document.getElementById("tr-rank")!.textContent = st.rank;
    if (st.eventText) {
      document.getElementById("tr-event")!.textContent = st.eventText;
    }
  }

  private showTrainingResult(st: TrainingState) {
    this.syncTrainingUiState(false);
    this.pendingTrainingResult = st;
    this.trainingResultOpen = true;
    const yen =
      st.rank === "S" ? 220 : st.rank === "A" ? 160 : st.rank === "B" ? 110 : 80;
    document.getElementById("tr-res-title")!.textContent = `RANG ${st.rank} !`;
    document.getElementById("tr-res-desc")!.textContent =
      `${st.modeLabel} — Score : ${st.score} pts (Combo max x${st.combo}). Récompense : +${st.atkReward} ATQ, +${st.hpReward} PV Max & +¥${yen} !`;
    this.elTrainingResult.classList.remove("hidden");
  }

  private enterCampus(zone: ZoneId = "plaza") {
    this.flashTransition(() => {
      if (this.combat) {
        this.scene.remove(this.combat.group);
        this.combat = null;
      }
      this.closeTrainingPicker();
      this.campus.stopTrainingChallenge();
      this.syncTrainingUiState(false);
      this.campus.group.visible = true;
      this.campus.setZone(zone);
      this.bloomPass.strength = 0.14;
      this.bloomPass.threshold = 0.94;
      this.mode = "campus";
      document.body.dataset.mode = "campus";

      this.elTitle.classList.add("hidden");
      this.elCombatHud.classList.add("hidden");
      this.elResult.classList.add("hidden");
      this.elTrainingHud.classList.add("hidden");
      this.elTrainingResult.classList.add("hidden");
      this.elBackCampus.classList.add("hidden");
      this.elMapBtn.classList.remove("hidden");
      this.elNotebookBtn.classList.remove("hidden");
      this.elHelpBtn.classList.remove("hidden");
      this.elCampusHud.classList.remove("hidden");
      this.elJoyZone.classList.remove("hidden");

      this.refreshCalendarHud();
      this.sound.playTrack("campus");
    });
  }

  private enterBossRush(wave: number, carryHp?: number) {
    this.bossRushActive = true;
    this.towerActive = false;
    this.bossRushWave = wave;
    this.bossRushCarryHp = carryHp;
    this.enterCombat(this.chapterIndex, true, false);
  }

  private enterInfiniteTower(floor: number, carryHp?: number) {
    this.towerActive = true;
    this.bossRushActive = false;
    this.towerFloor = floor;
    this.towerCarryHp = carryHp;
    this.enterCombat(this.chapterIndex, false, true);
  }

  private enterCombat(
    chapterIdx: number,
    isBossRush = false,
    isTower = false,
  ) {
    this.bossRushActive = isBossRush;
    this.towerActive = isTower;
    this.combatOutcomeProcessed = false;
    this.sound.portalEnter();
    this.flashTransition(() => {
      this.closeDialogue();
      this.closeLessonModal();
      this.closeTrainingPicker();
      this.toggleNotebook(false);
      this.toggleMap(false);
      if (this.elConfDialog.open) this.elConfDialog.close();
      if (this.elChronoDialog.open) this.elChronoDialog.close();
      if (this.elSandboxDialog.open) this.elSandboxDialog.close();
      if (this.elDebugRushDialog.open) this.elDebugRushDialog.close();
      if (this.elEventDialog.open) this.elEventDialog.close();
      if (this.elGuideDialog.open) this.elGuideDialog.close();
      if (this.incidentDesk.dialog.open) this.incidentDesk.dialog.close();
      if (this.campus.photoMode) this.exitPhotoMode();
      this.campus.stopTrainingChallenge();
      this.syncTrainingUiState(false);
      this.campus.group.visible = false;
      if (this.combat) {
        this.scene.remove(this.combat.group);
      }

      const hero = HEROES[this.heroIndex];
      const ch = isTower
        ? createTowerFloorChapter(this.towerFloor)
        : isBossRush
          ? createBossRushChapter(this.bossRushWave)
          : CHAPTERS[chapterIdx];
      const passives = this.getCurrentPassives();
      const weapon = this.getEquippedWeaponDef();
      this.combat = new CombatArena(
        hero,
        ch,
        this.sound,
        this.bonusAtk,
        this.bonusMaxHp,
        this.initialUltime,
        this.customModelUrl,
        passives,
        isTower
          ? this.towerCarryHp
          : isBossRush
            ? this.bossRushCarryHp
            : undefined,
        this.getSelectedAuraHex(),
        { shape: weapon.shape, colorHex: weapon.colorHex },
      );
      this.combat.onFloatingPop = (pop) => this.spawnFloatingPop(pop);
      this.combat.onCutIn = (label, color, portrait) =>
        this.showCutIn(label, color, portrait);
      this.scene.add(this.combat.group);

      this.scene.fog = new THREE.FogExp2(0x160726, 0.015);
      this.scene.background = new THREE.Color(0x0c0416);
      this.renderer.toneMappingExposure = 0.92;
      this.bloomPass.strength = 0.58;
      this.bloomPass.threshold = 0.74;
      this.mode = "combat";
      document.body.dataset.mode = "combat";

      document.getElementById("boss-tag-badge")!.textContent = isTower
        ? `🗼 ÉT.${this.towerFloor}`
        : isBossRush
          ? `VAGUE ${this.bossRushWave}`
          : "BOSS";
      document.getElementById("boss-name")!.textContent = ch.bossName;
      (document.getElementById("hud-hero-portrait") as HTMLImageElement).src =
        hero.portrait;
      document.getElementById("hud-hero-name")!.textContent =
        hero.name.toUpperCase();

      SIMPLE_MOVES.forEach((m, idx) => {
        const icoEl = document.getElementById(`cmd-ico-${idx}`);
        if (icoEl) icoEl.textContent = m.icon;
        document.getElementById(`cmd-name-${idx}`)!.textContent = m.name;
        document.getElementById(`cmd-tag-${idx}`)!.textContent = m.counterLabel;
      });

      this.elTitle.classList.add("hidden");
      this.elCampusHud.classList.add("hidden");
      this.elMapBtn.classList.add("hidden");
      this.elNotebookBtn.classList.add("hidden");
      this.elHelpBtn.classList.add("hidden");
      this.elResult.classList.add("hidden");
      this.elCombatHud.classList.remove("hidden");
      this.elJoyZone.classList.remove("hidden");
      this.elBackCampus.classList.remove("hidden");
      this.sound.playTrack("faille");
    });
  }

  private handleInteraction(item: ZoneInteractable) {
    if (item.kind === "dungeon") {
      this.enterCombat(this.chapterIndex, false, false);
      return;
    }

    if (item.kind === "travel" && item.targetZone) {
      this.travelToZone(item.targetZone);
      return;
    }

    if (item.kind === "activity") {
      if (item.activityId === "class") {
        const mission =
          CODE_REVIEW_MISSIONS[
            this.nextMissionIdx % CODE_REVIEW_MISSIONS.length
          ];
        this.openCodeReviewMission(mission, this.completedMissions.has(mission.id));
      } else if (item.activityId === "hangout") {
        this.openConfidantScene("nox");
      } else if (item.activityId === "confidant-strategia") {
        this.openConfidantScene("strategia");
      } else if (item.activityId === "confidant-ally") {
        this.openConfidantScene("ally");
      } else if (item.activityId === "shop") {
        this.openCarnetTab("shop");
      } else if (item.activityId === "chrono") {
        this.openChronoQuiz();
      } else if (item.activityId === "sandbox") {
        this.openSandboxIde();
      } else if (item.activityId === "photo") {
        this.enterPhotoMode();
      } else if (item.activityId === "jukebox") {
        this.activeBuildSubTab = "style";
        this.openCarnetTab("talents");
      } else if (item.activityId === "campus-event") {
        this.openCampusEvent();
      } else if (item.activityId === "train") {
        this.openTrainingPicker();
      }
    }
  }

  private closeDialogue() {
    this.dialogueOpen = false;
    this.elDialogue.classList.add("hidden");
  }

  private spawnFloatingPop(pop: FloatingPop) {
    const el = document.createElement("div");
    el.className = `dmg-pop${pop.big ? " big" : ""}`;
    const compact = coveredTitle.matches;
    const lane = pop.x < .45 ? "left" : pop.x > .55 ? "right" : "center";
    el.dataset.lane = lane;
    if (compact) this.elFloating.querySelector(`[data-lane="${lane}"]`)?.remove();
    el.style.left = `${compact ? (pop.big ? 50 : Math.max(27, Math.min(73, pop.x * 100))) : pop.x * 100}%`;
    el.style.top = `${compact ? (lane === "center" ? 57 : 47) : pop.y * 100}%`;
    el.style.color = pop.color;
    el.innerHTML = `
      ${pop.subtext ? `<div class="dmg-sub">${pop.subtext}</div>` : ""}
      <div class="dmg-val">${pop.text}</div>
    `;
    this.elFloating.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }

  private showCutIn(label: string, colorHex: string, portraitUrl?: string) {
    this.elCutInPortrait.src = portraitUrl ?? HEROES[this.heroIndex].portrait;
    this.elCutInLabel.textContent = label;
    const band = this.elCutIn.querySelector(".cutin-band") as HTMLElement;
    band.style.background = `linear-gradient(90deg, #070a14, ${colorHex}, #070a14)`;
    this.elCutIn.classList.remove("hidden");
    setTimeout(() => this.elCutIn.classList.add("hidden"), 1180);
  }

  private pollGamepad(): {
    moveX: number;
    moveZ: number;
    camTurn: number;
    sprint: boolean;
  } {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (!pad) return { moveX: 0, moveZ: 0, camTurn: 0, sprint: false };

    const dead = (v: number) => (Math.abs(v) > 0.16 ? v : 0);
    const moveX = dead(pad.axes[0] || 0);
    const moveZ = dead(pad.axes[1] || 0);
    const camTurn = dead(pad.axes[2] || 0);
    const sprint = Boolean(pad.buttons[7]?.pressed || pad.buttons[10]?.pressed);

    const justPressed = (idx: number) =>
      Boolean(pad.buttons[idx]?.pressed) && !this.prevPadButtons[idx];

    if (this.mode === "campus") {
      if (justPressed(0) && !this.anyModalOpen) {
        if (this.activeInteractable) this.handleInteraction(this.activeInteractable);
        else this.campus.triggerJump();
      }
      if (justPressed(1)) this.campus.triggerDash();
      if (justPressed(2)) this.campus.triggerPlazaStrike();
      if (justPressed(5) && !this.lessonOpen) this.toggleMap();
    } else if (this.mode === "combat" && this.combat) {
      if (justPressed(2)) this.combat.triggerLightAttack();
      if (justPressed(0)) this.combat.triggerJump();
      if (justPressed(1)) this.combat.triggerDash();
      if (justPressed(3)) {
        if (!this.combat.executeAllOutAttack()) this.combat.executeMove(1);
      }
      if (justPressed(4) || justPressed(6)) this.combat.triggerGuard();
      if (justPressed(5) || justPressed(7)) this.combat.executeRupture();
    }

    this.prevPadButtons = pad.buttons.map((b) => b.pressed);
    return { moveX, moveZ, camTurn, sprint };
  }

  private updateCombatHud() {
    if (!this.combat) return;
    const snap = this.combat.getSnapshot();
    const ch = this.towerActive
      ? createTowerFloorChapter(this.towerFloor)
      : this.bossRushActive
        ? createBossRushChapter(this.bossRushWave)
        : CHAPTERS[this.chapterIndex];
    const form = ch.forms[snap.bossForm];

    (document.getElementById("boss-hp-fill") as HTMLElement).style.width =
      `${(snap.bossHp / snap.bossMaxHp) * 100}%`;
    document.getElementById("boss-hp-text")!.textContent =
      `${snap.bossHp} / ${snap.bossMaxHp}`;
    (document.getElementById("boss-stagger-fill") as HTMLElement).style.width =
      `${snap.stagger}%`;

    const formPill = document.getElementById("boss-form-pill") as HTMLElement;
    formPill.textContent = snap.staggered ? "🔥 EN CHOC !" : form.name;
    formPill.style.borderColor = snap.staggered ? "#ff2a6d" : form.colorHex;
    formPill.style.color = snap.staggered ? "#ff2a6d" : form.colorHex;

    document.getElementById("boss-cue-text")!.textContent = snap.staggered
      ? "CRITIQUE x1.5 !"
      : form.shortCue;
    document.getElementById("combat-status-text")!.textContent =
      snap.statusText;

    (document.getElementById("hero-hp-fill") as HTMLElement).style.width =
      `${(snap.hp / snap.maxHp) * 100}%`;
    document.getElementById("hero-hp-text")!.textContent =
      `${snap.hp} / ${snap.maxHp}`;
    (document.getElementById("hero-atb-fill") as HTMLElement).style.width =
      `${snap.atb}%`;
    (document.getElementById("hero-rupt-fill") as HTMLElement).style.width =
      `${snap.rupture}%`;

    // Live Style Rank badge (D -> SSS)
    const styleEl = document.getElementById("hud-style-rank");
    if (styleEl) {
      styleEl.textContent = snap.styleRank;
      styleEl.className = `style-rank-badge rank-${snap.styleRank}`;
    }
    if (snap.peakStyleRank === "S" || snap.peakStyleRank === "SSS") {
      this.unlockTrophy("style_s");
    }
    if (snap.allOutCount > 0) {
      this.unlockTrophy("all_out");
    }

    const ultLbl = document.getElementById("ult-pct-label");
    if (ultLbl) {
      ultLbl.textContent = snap.rupture >= 100 ? "MAX!" : `${snap.rupture}%`;
    }

    const comboEl = document.getElementById("hud-combo-badge")!;
    if (snap.combo >= 2) {
      comboEl.textContent = `x${snap.combo}`;
      comboEl.classList.remove("hidden");
    } else {
      comboEl.classList.add("hidden");
    }

    // All-Out Attack Persona banner button!
    const allOutBtn = document.getElementById("cmd-allout")!;
    allOutBtn.classList.toggle("hidden", !snap.allOutAvailable);

    // Ally Assist & Combat Consumables Quick Strip
    const assistBtn = document.getElementById("cmd-assist") as HTMLButtonElement;
    const assistReady =
      snap.assistCharge >= 100 && snap.outcome === "fighting";
    assistBtn.disabled = !assistReady;
    assistBtn.classList.toggle("ready", assistReady);
    document.getElementById("assist-name-lbl")!.textContent =
      snap.nextAllyName.toUpperCase();
    document.getElementById("assist-pct-lbl")!.textContent = assistReady
      ? "PRÊT"
      : `${snap.assistCharge}%`;

    (["potion", "tonic", "overdrive"] as ConsumableId[]).forEach((itemId) => {
      const qty = this.inventory[itemId] ?? 0;
      const btn = document.getElementById(
        `cmd-item-${itemId}`,
      ) as HTMLButtonElement;
      btn.disabled = qty <= 0 || snap.outcome !== "fighting";
      document.getElementById(`item-cnt-${itemId}`)!.textContent = `x${qty}`;
    });

    const ready = snap.atb >= snap.atbCost && snap.outcome === "fighting";
    [0, 1, 2].forEach((idx) => {
      const btn = document.getElementById(`cmd-${idx}`) as HTMLButtonElement;
      const isWeak = idx === snap.bossForm || snap.staggered;
      btn.disabled = !ready;
      btn.classList.toggle("recommended", ready && isWeak);
      document
        .getElementById(`weak-${idx}`)!
        .classList.toggle("hidden", !isWeak);
    });

    const ruptBtn = document.getElementById("cmd-rupture") as HTMLButtonElement;
    ruptBtn.disabled = snap.rupture < 100 || snap.outcome !== "fighting";

    if (snap.outcome !== "fighting" && !this.combatOutcomeProcessed) {
      this.combatOutcomeProcessed = true;
      this.strikeHeld = false;
      const isWin = snap.outcome === "victory";
      const styleBonus =
        snap.peakStyleRank === "SSS"
          ? 120
          : snap.peakStyleRank === "S"
            ? 80
            : snap.peakStyleRank === "A"
              ? 40
              : 0;
      const baseYen = isWin
        ? (this.towerActive
            ? 210 + this.towerFloor * 55
            : this.bossRushActive
              ? 180 + this.bossRushWave * 40
              : 350) + styleBonus
        : 0;
      const yenEarned = isWin ? this.addCredits(baseYen) : 0;
      const xpEarned = isWin
        ? this.towerActive
          ? 135 + this.towerFloor * 15
          : this.bossRushActive
            ? 120
            : 160
        : 0;

      if (snap.perfectDodges > 0) {
        this.recordQuestProgress("dodge", snap.perfectDodges);
      }

      if (isWin) {
        this.stats.bossesDefeated++;
        this.stats.perfectDodges += snap.perfectDodges;
        this.stats.allOutAttacks += snap.allOutCount;
        this.unlockTrophy("boss_slayer");
        if (!this.bossRushActive && !this.towerActive && this.chapterIndex === 3) {
          this.unlockTrophy("dragon_slayer");
        }
        if (!this.bossRushActive && !this.towerActive && this.chapterIndex === 4) {
          this.unlockTrophy("architect_s_plus");
        }
        if (this.towerActive) {
          if (this.towerFloor > this.stats.towerBestFloor) {
            this.stats.towerBestFloor = this.towerFloor;
          }
          if (this.towerFloor >= 3) this.unlockTrophy("tower_climber");
          const heroName = HEROES[this.heroIndex].name;
          const weaponName = this.getEquippedWeaponDef().name;
          this.towerLeaderboard.push({
            floor: this.towerFloor,
            hero: heroName,
            weapon: weaponName,
            date: `J${this.dayNumber} AVR`,
          });
          this.towerLeaderboard.sort((a, b) => b.floor - a.floor);
          this.towerLeaderboard = this.towerLeaderboard.slice(0, 6);
        }
        if (this.bossRushActive) {
          if (this.bossRushWave > this.stats.bossRushBestWave) {
            this.stats.bossRushBestWave = this.bossRushWave;
          }
          if (this.bossRushWave >= 2) this.unlockTrophy("boss_rush");
        }
        this.recordQuestProgress("boss", 1);
        this.gainXp(xpEarned);
        this.persistSave();
      }

      document.getElementById("result-kicker")!.textContent = isWin
        ? this.towerActive
          ? `🗼 TOUR DE LA FAILLE · ÉTAGE ${this.towerFloor} CONQUIS !`
          : this.bossRushActive
            ? `BOSS RUSH · VAGUE ${this.bossRushWave} VALIDÉE !`
            : "PALAIS SÉCURISÉ !"
        : this.towerActive
          ? `🗼 TOUR TERMINÉE · ÉTAGE ${this.towerFloor}`
          : this.bossRushActive
            ? `BOSS RUSH TERMINÉ · VAGUE ${this.bossRushWave}`
            : "K.O.";
      document.getElementById("result-title")!.textContent = isWin
        ? `VICTOIRE · RANG ${snap.peakStyleRank} !`
        : "DÉFAITE";
      document.getElementById("result-desc")!.textContent = isWin
        ? `${snap.statusText} Récompense : +${xpEarned} XP & +¥${yenEarned} Crédits Devona (Style ${snap.peakStyleRank}) !`
        : snap.statusText;
      document.getElementById("btn-result-next")!.textContent = this.towerActive
        ? isWin
          ? `🗼 ÉTAGE ${this.towerFloor + 1} (+35% PV) 🔥`
          : "RELANCER LA TOUR 🔁"
        : this.bossRushActive
          ? isWin
            ? `VAGUE ${this.bossRushWave + 1} (+40% PV) 🔥`
            : "RELANCER BOSS RUSH 🔁"
          : isWin
            ? "DONJON SUIVANT 🔥"
            : "RÉESSAYER LE DONJON";
      this.elResult.classList.remove("hidden");
    }
  }

  private animate = () => {
    requestAnimationFrame(this.animate);
    const rawDt = this.clock.getDelta();
    // Suspend simulation/render in background, avoiding a catch-up spike on return.
    if (document.hidden) return;
    if (this.story.active) {
      this.adjustQuality(rawDt);
      const axis = (...keys: string[]) => Number(keys.some(key => this.keys.has(key)));
      this.story.frame(Math.min(.05,rawDt),
        this.joyMoveX + axis("KeyD","ArrowRight") - axis("KeyA","ArrowLeft"),
        this.joyMoveZ + axis("KeyS","ArrowDown") - axis("KeyW","ArrowUp"));
      this.story.render(this.renderer);
      return;
    }
    if (this.mode === "title" && !this.customModelUrl && coveredTitle.matches) return;
    this.adjustQuality(rawDt);
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    // Tick 60s Dev Chrono Quiz countdown when active
    if (this.chronoActive && this.elChronoDialog.open) {
      this.chronoTimeLeft = Math.max(0, this.chronoTimeLeft - dt);
      const timerEl = document.getElementById("chrono-timer");
      if (timerEl) timerEl.textContent = `${this.chronoTimeLeft.toFixed(1)}s`;
      if (this.chronoTimeLeft <= 0) {
        this.finishChronoRound();
      }
    }

    // Tick 60s Debug Rush countdown when active
    if (this.debugRushActive && this.elDebugRushDialog.open) {
      this.debugRushTimeLeft = Math.max(0, this.debugRushTimeLeft - dt);
      const timerEl = document.getElementById("dr-timer");
      if (timerEl) timerEl.textContent = `${this.debugRushTimeLeft.toFixed(1)}s`;
      if (this.debugRushTimeLeft <= 0) {
        this.finishDebugRushRound();
      }
    }

    // Hold-to-Combo auto-chaining when holding the primary Attack orb!
    if (this.strikeHeld && !this.anyModalOpen) {
      if (this.mode === "combat" && this.combat) {
        this.combat.triggerLightAttack();
      } else if (this.mode === "campus" && this.campus.trainingActive) {
        this.campus.triggerPlazaStrike();
      }
    }

    const pad = this.pollGamepad();
    let moveX = pad.moveX + this.joyMoveX;
    let moveZ = pad.moveZ + this.joyMoveZ;
    let camTurn = pad.camTurn;

    if (!this.anyModalOpen && (this.mode === "campus" || this.mode === "combat")) {
      if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) moveZ -= 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) moveZ += 1;
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) moveX -= 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) moveX += 1;
      if (this.keys.has("KeyQ")) camTurn -= 1;
      if (this.keys.has("KeyC")) camTurn += 1;
    }

    const sprint =
      pad.sprint ||
      this.joySprint ||
      this.keys.has("ShiftLeft") ||
      this.keys.has("ShiftRight");

    if (this.mode === "title" || this.mode === "campus") {
      this.activeInteractable = this.campus.update(
        dt,
        this.elapsed,
        { moveX, moveZ, sprint, camTurn },
        this.camera,
        this.mode === "title",
      );
      if (this.elapsed - this.radarLast >= 0.1) {
        this.radarLast = this.elapsed;
        this.drawCampusRadar();
      }

      if (
        this.mode === "campus" &&
        this.activeInteractable &&
        !this.anyModalOpen &&
        !this.campus.trainingActive
      ) {
        const badge = this.getCompactInteractBadge(this.activeInteractable);
        this.elTouchInteractIco.textContent = badge.ico;
        this.elTouchInteractLbl.textContent = badge.lbl;
        this.elTouchInteract.classList.remove("idle-cam");
        this.elTouchInteract.classList.add("active-interact");

        const proj = this.activeInteractable.position
          .clone()
          .project(this.camera);
        if (proj.z < 1) {
          const rawX = (proj.x * 0.5 + 0.5) * window.innerWidth;
          const rawY = (-proj.y * 0.5 + 0.5) * window.innerHeight;
          const padX = Math.min(145, window.innerWidth * 0.36);
          const sx = Math.max(padX, Math.min(window.innerWidth - padX, rawX));
          const sy = Math.max(105, Math.min(window.innerHeight - 195, rawY));
          this.elPrompt.style.left = `${sx}px`;
          this.elPrompt.style.top = `${sy}px`;
          this.elPrompt.style.borderColor = this.activeInteractable.accentHex;
          this.elPromptLabel.textContent = this.activeInteractable.label;
          this.elPromptSub.textContent = this.activeInteractable.sublabel;
          this.elPrompt.classList.remove("hidden");
        } else {
          this.elPrompt.classList.add("hidden");
        }
      } else {
        this.elPrompt.classList.add("hidden");
        if (!this.campus.trainingActive) {
          this.elTouchInteractIco.textContent = "🎥";
          this.elTouchInteractLbl.textContent = "CAMÉRA";
          this.elTouchInteract.classList.add("idle-cam");
          this.elTouchInteract.classList.remove("active-interact");
        }
      }
    } else if (this.mode === "combat" && this.combat) {
      this.combat.update(dt, this.elapsed, this.camera, {
        moveX,
        moveZ,
        sprint,
      });
      this.updateCombatHud();
    }

    this.scene.environment = this.mode === "combat" || eco ? this.studio : this.campus.skyTextures?.[this.timeSlot] ?? this.studio;
    this.prepareLens?.(this.scene, this.mode);
    this.composer.render();
  };
}

new DevonaGame();
