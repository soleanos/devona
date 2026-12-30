import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import "./style.css";
import {
  CHAPTERS,
  HEROES,
  SIMPLE_MOVES,
  TIME_SLOTS,
  TimeSlot,
  WEEKDAYS,
  ZoneId,
} from "./game/data";
import {
  CODE_REVIEW_MISSIONS,
  CodeLine,
  CodeReviewMission,
} from "./game/lessons";
import { SoundEngine } from "./audio/sound";
import {
  CampusWorld,
  TrainingMode,
  TrainingState,
  ZoneInteractable,
} from "./world/campus";
import { CombatArena, FloatingPop } from "./combat/arena";

type GameMode = "title" | "campus" | "combat";

const ZONE_LABELS: Record<ZoneId, string> = {
  plaza: "🏛️ PLACE CENTRALE",
  school: "🏫 L'ÉCOLE (CODE REVIEW)",
  hideout: "☕ REPAIRE CAFÉ",
};

class DevonaGame {
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private sound = new SoundEngine();

  private mode: GameMode = "title";
  private heroIndex = 0;
  private chapterIndex = 0;
  private customModelUrl: string | undefined = undefined;

  // Persona 5 Royal Planning & Dev Progression
  private dayNumber = 12;
  private weekdayIdx = 0;
  private timeSlot: TimeSlot = 0;
  private daysLeft = CHAPTERS[0].deadlineDays;
  private bonusAtk = 0;
  private bonusMaxHp = 0;
  private bugsFixedTotal = 0;
  private socialBond = 0;
  private initialUltime = 35;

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

  // Mobile Virtual Analog Joystick state
  private joyPointerId: number | null = null;
  private joyCenterX = 0;
  private joyCenterY = 0;
  private joyMoveX = 0;
  private joyMoveZ = 0;
  private joySprint = false;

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
  private elLessonVideo = document.getElementById("lesson-video") as HTMLVideoElement;
  private elSoundBtn = document.getElementById("btn-sound")!;
  private elPrompt = document.getElementById("interact-prompt")!;
  private elPromptLabel = document.getElementById("prompt-label")!;
  private elPromptSub = document.getElementById("prompt-sub")!;
  private elTouchInteract = document.getElementById("btn-touch-interact")!;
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
  private elCutInPortrait = document.getElementById("cutin-portrait") as HTMLImageElement;
  private elCutInLabel = document.getElementById("cutin-label")!;
  private elResult = document.getElementById("combat-result")!;

  private clock = new THREE.Clock();
  private elapsed = 0;

  constructor() {
    const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.78;

    // Reveal touch joystick ONLY on actual touch devices (never on PC desktop!)
    window.addEventListener(
      "touchstart",
      () => document.body.classList.add("touch-device"),
      { once: true, passive: true },
    );

    // Real PBR / HDR Studio Environment Lighting via PMREMGenerator + RoomEnvironment!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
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
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.campus = new CampusWorld(HEROES[this.heroIndex]);
    this.campus.onTrainingUpdate = (st) => this.updateTrainingHud(st);
    this.campus.onTrainingComplete = (st) => this.showTrainingResult(st);
    this.campus.onTrainingSfx = (kind) => {
      if (kind === "hit") this.sound.slash(true);
      else if (kind === "dash" || kind === "jump") this.sound.uiClick();
      else if (kind === "hurt") this.sound.hitPlayer();
      else this.sound.terminalSync();
    };
    this.scene.add(this.campus.group);

    this.buildHeroSelector();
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
      this.trainingResultOpen
    );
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
      status.textContent = `✅ Modèle chargé : ${file.name}`;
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
    HEROES.forEach((h, idx) => {
      const btn = document.createElement("button");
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
        this.customModelUrl = undefined;
        document.getElementById("custom-model-status")!.textContent =
          `Modèle VRoid anime : ${h.name}.vrm`;
        this.campus.setHero(HEROES[idx]);
        container
          .querySelectorAll(".hero-opt")
          .forEach((el, i) => el.classList.toggle("selected", i === idx));
      });
      container.appendChild(btn);
    });
  }

  private bindTouchJoystick() {
    const maxRadius = 46;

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
      this.joySprint = clamped > maxRadius * 0.78;
      this.elJoyKnob.classList.toggle("sprinting", this.joySprint);
    };

    const resetStick = () => {
      this.joyPointerId = null;
      this.joyMoveX = 0;
      this.joyMoveZ = 0;
      this.joySprint = false;
      this.elJoyKnob.style.transform = "translate(0px, 0px)";
      this.elJoyKnob.classList.remove("sprinting");
    };

    this.elJoyZone.addEventListener("pointerdown", (e) => {
      if (
        (this.mode !== "campus" && this.mode !== "combat") ||
        this.joyPointerId !== null ||
        this.anyModalOpen
      )
        return;
      e.stopPropagation();
      this.sound.unlock();
      this.joyPointerId = e.pointerId;
      this.elJoyZone.setPointerCapture(e.pointerId);
      const rect = this.elJoyBase.getBoundingClientRect();
      this.joyCenterX = rect.left + rect.width / 2;
      this.joyCenterY = rect.top + rect.height / 2;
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

      if (this.mode === "campus") {
        if (code === "Escape") {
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
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    // Multi-touch camera orbit on canvas + click-to-attack in combat & training!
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

    // Campus Touch Jump, Dash & Interact
    document.getElementById("btn-touch-jump")!.addEventListener("click", () => {
      this.campus.triggerJump();
    });
    document.getElementById("btn-touch-dash")!.addEventListener("click", () => {
      this.campus.triggerDash();
    });

    const triggerInteract = () => {
      if (this.dialogueOpen) this.closeDialogue();
      else if (!this.anyModalOpen && this.activeInteractable)
        this.handleInteraction(this.activeInteractable);
    };
    this.elTouchInteract.addEventListener("click", triggerInteract);
    this.elPrompt.addEventListener("click", triggerInteract);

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
      if (res) {
        this.bonusAtk += res.atkReward;
        this.bonusMaxHp += res.hpReward;
        this.advanceTimeSlot(
          `🏆 ENTRAÎNEMENT RANG ${res.rank} · +${res.atkReward} ATQ & +${res.hpReward} PV !`,
        );
      }
    });

    document.getElementById("btn-tr-retry")!.addEventListener("click", () => {
      this.trainingResultOpen = false;
      this.elTrainingResult.classList.add("hidden");
      this.elTrainingHud.classList.add("hidden");
      this.openTrainingPicker();
    });

    // Action-JRPG Combat Strike, Jump & Dodge buttons
    document.getElementById("cmd-strike")!.addEventListener("click", () => {
      this.combat?.triggerLightAttack();
    });
    document.getElementById("cmd-jump")!.addEventListener("click", () => {
      this.combat?.triggerJump();
    });
    document.getElementById("cmd-dodge")!.addEventListener("click", () => {
      this.combat?.triggerDash();
    });

    // Notebook & Map modals
    this.elNotebookBtn.addEventListener("click", () => this.toggleNotebook());
    document
      .getElementById("btn-notebook-close")!
      .addEventListener("click", () => this.toggleNotebook(false));

    this.elMapBtn.addEventListener("click", () => this.toggleMap());
    document
      .getElementById("btn-quick-map")!
      .addEventListener("click", () => this.toggleMap());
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
      this.enterCombat(this.chapterIndex);
    });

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
        this.completedMissions.add(m.id);
        this.nextMissionIdx = (m.id + 1) % CODE_REVIEW_MISSIONS.length;
        this.closeLessonModal();

        if (!this.activeMissionIsReview) {
          this.bonusAtk += 15;
          this.advanceTimeSlot(`🐛 PR MERGÉE (${m.filename}) · +15 ATQ !`);
        } else {
          this.refreshCalendarHud();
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
      this.enterCombat(this.chapterIndex);
    });

    this.elBackCampus.addEventListener("click", () => {
      this.sound.uiClick();
      this.enterCampus("plaza");
    });

    this.elSoundBtn.addEventListener("click", () => {
      this.sound.unlock();
      const muted = this.sound.toggleMute();
      this.elSoundBtn.textContent = muted ? "SON : OFF" : "SON : ON";
    });

    document.getElementById("dlg-close")!.addEventListener("click", () => {
      this.closeDialogue();
    });

    [0, 1, 2].forEach((idx) => {
      document.getElementById(`cmd-${idx}`)!.addEventListener("click", () => {
        this.combat?.executeMove(idx as 0 | 1 | 2);
      });
    });

    document.getElementById("cmd-guard")!.addEventListener("click", () => {
      this.combat?.triggerGuard();
    });

    document.getElementById("cmd-rupture")!.addEventListener("click", () => {
      this.combat?.executeRupture();
    });

    document.getElementById("btn-result-campus")!.addEventListener("click", () => {
      this.sound.uiClick();
      if (this.combat?.getSnapshot().outcome === "victory") {
        this.chapterIndex = (this.chapterIndex + 1) % CHAPTERS.length;
        this.daysLeft = CHAPTERS[this.chapterIndex].deadlineDays;
        this.advanceDayAfterDungeon();
      }
      this.enterCampus("plaza");
    });

    document.getElementById("btn-result-next")!.addEventListener("click", () => {
      this.sound.uiClick();
      if (this.combat?.getSnapshot().outcome === "victory") {
        this.chapterIndex = (this.chapterIndex + 1) % CHAPTERS.length;
        this.daysLeft = CHAPTERS[this.chapterIndex].deadlineDays;
      }
      this.enterCombat(this.chapterIndex);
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

  private toggleNotebook(force?: boolean) {
    this.sound.uiClick();
    this.notebookOpen = force !== undefined ? force : !this.notebookOpen;
    if (this.notebookOpen) {
      this.toggleMap(false);
      const list = document.getElementById("notebook-list")!;
      list.innerHTML = "";
      CODE_REVIEW_MISSIONS.forEach((m) => {
        const done = this.completedMissions.has(m.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `nb-item${done ? "" : " locked"}`;
        btn.innerHTML = `
          <strong>${done ? "✅" : "🐛"} ${m.title}</strong>
          <small>${m.tag} · ${m.filename} — ${done ? "PR mergée · Rejouer" : "Incident actif · Cliquer pour débugger"}</small>
        `;
        btn.addEventListener("click", () => {
          this.toggleNotebook(false);
          this.openCodeReviewMission(m, done);
        });
        list.appendChild(btn);
      });
    }
    this.elNotebookModal.classList.toggle("hidden", !this.notebookOpen);
  }

  private toggleMap(force?: boolean) {
    if (force === undefined) this.sound.uiClick();
    this.mapOpen = force !== undefined ? force : !this.mapOpen;
    if (this.mapOpen) this.elNotebookModal.classList.add("hidden");
    this.elMapModal.classList.toggle("hidden", !this.mapOpen);
    document.getElementById("map-dungeon-sub")!.textContent =
      `Infiltrer : ${CHAPTERS[this.chapterIndex].palaceName}`;
  }

  private refreshCalendarHud() {
    const slot = TIME_SLOTS[this.timeSlot];
    const weekday = WEEKDAYS[this.weekdayIdx % 7].slice(0, 3);
    document.getElementById("cal-date")!.textContent =
      `${this.dayNumber} AVR · ${weekday}`;
    document.getElementById("cal-slot")!.textContent =
      `${slot.icon} ${slot.label}`;
    document.getElementById("cal-zone")!.textContent =
      ZONE_LABELS[this.campus.currentZone];
    document.getElementById("cal-deadline")!.textContent =
      this.daysLeft <= 1
        ? "🔥 JOUR DU DONJON !"
        : `⏳ ${this.daysLeft}j avant Donjon`;
    document.getElementById("cal-stats")!.innerHTML = `
      <span>⚔️ ATQ +${this.bonusAtk}</span>
      <span>❤️ PV +${this.bonusMaxHp}</span>
      <span>🐛 BUGS ${this.bugsFixedTotal}</span>
    `;
    this.campus.applyTimeSlot(this.timeSlot);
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

    setTimeout(() => {
      this.elTimeFlip.classList.add("hidden");
      if (this.daysLeft === 0) {
        this.enterCombat(this.chapterIndex);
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
    this.elTrainingHud.classList.remove("hidden");
    this.elTrainingResult.classList.add("hidden");
    this.campus.startTrainingChallenge(mode);
  }

  private updateTrainingHud(st: TrainingState) {
    document.getElementById("tr-mode-badge")!.textContent = st.modeLabel;
    document.getElementById("tr-timer")!.textContent = `${st.timeLeft.toFixed(1)}s`;
    document.getElementById("tr-score")!.textContent = String(st.score);
    document.getElementById("tr-combo")!.textContent = `x${st.combo}`;
    document.getElementById("tr-rank")!.textContent = st.rank;
    if (st.eventText) {
      document.getElementById("tr-event")!.textContent = st.eventText;
    }
  }

  private showTrainingResult(st: TrainingState) {
    this.pendingTrainingResult = st;
    this.trainingResultOpen = true;
    document.getElementById("tr-res-title")!.textContent = `RANG ${st.rank} !`;
    document.getElementById("tr-res-desc")!.textContent =
      `${st.modeLabel} — Score : ${st.score} pts (Combo max x${st.combo}). Récompense : +${st.atkReward} ATQ & +${st.hpReward} PV Max !`;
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
      this.campus.group.visible = true;
      this.campus.setZone(zone);
      this.scene.fog = new THREE.FogExp2(0x8bc2eb, 0.0082);
      this.scene.background = new THREE.Color(0x5fa8e6);
      this.renderer.toneMappingExposure = 0.78;
      this.bloomPass.strength = 0.14;
      this.bloomPass.threshold = 0.94;
      this.mode = "campus";

      this.elTitle.classList.add("hidden");
      this.elCombatHud.classList.add("hidden");
      this.elResult.classList.add("hidden");
      this.elTrainingHud.classList.add("hidden");
      this.elTrainingResult.classList.add("hidden");
      this.elBackCampus.classList.add("hidden");
      this.elMapBtn.classList.remove("hidden");
      this.elNotebookBtn.classList.remove("hidden");
      this.elCampusHud.classList.remove("hidden");
      this.elJoyZone.classList.remove("hidden");

      this.refreshCalendarHud();
      this.sound.playTrack("campus");
    });
  }

  private enterCombat(chapterIdx: number) {
    this.sound.portalEnter();
    this.flashTransition(() => {
      this.closeDialogue();
      this.closeLessonModal();
      this.closeTrainingPicker();
      this.toggleNotebook(false);
      this.toggleMap(false);
      this.campus.stopTrainingChallenge();
      this.campus.group.visible = false;
      if (this.combat) {
        this.scene.remove(this.combat.group);
      }

      const hero = HEROES[this.heroIndex];
      const ch = CHAPTERS[chapterIdx];
      this.combat = new CombatArena(
        hero,
        ch,
        this.sound,
        this.bonusAtk,
        this.bonusMaxHp,
        this.initialUltime,
        this.customModelUrl,
      );
      this.combat.onFloatingPop = (pop) => this.spawnFloatingPop(pop);
      this.combat.onCutIn = (label, color) => this.showCutIn(label, color);
      this.scene.add(this.combat.group);

      this.scene.fog = new THREE.FogExp2(0x160726, 0.015);
      this.scene.background = new THREE.Color(0x0c0416);
      this.renderer.toneMappingExposure = 0.92;
      this.bloomPass.strength = 0.58;
      this.bloomPass.threshold = 0.74;
      this.mode = "combat";

      document.getElementById("boss-name")!.textContent = ch.bossName;
      (document.getElementById("hud-hero-portrait") as HTMLImageElement).src =
        hero.portrait;
      document.getElementById("hud-hero-name")!.textContent =
        hero.name.toUpperCase();

      SIMPLE_MOVES.forEach((m, idx) => {
        document.getElementById(`cmd-name-${idx}`)!.textContent =
          `${m.icon} ${m.name}`;
        document.getElementById(`cmd-tag-${idx}`)!.textContent = m.counterLabel;
      });

      this.elTitle.classList.add("hidden");
      this.elCampusHud.classList.add("hidden");
      this.elMapBtn.classList.add("hidden");
      this.elNotebookBtn.classList.add("hidden");
      this.elResult.classList.add("hidden");
      this.elCombatHud.classList.remove("hidden");
      this.elJoyZone.classList.remove("hidden");
      this.elBackCampus.classList.remove("hidden");
      this.sound.playTrack("faille");
    });
  }

  private handleInteraction(item: ZoneInteractable) {
    if (item.kind === "dungeon") {
      this.enterCombat(this.chapterIndex);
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
        this.openCodeReviewMission(mission, false);
      } else if (item.activityId === "hangout") {
        this.socialBond++;
        this.bonusMaxHp += 20;
        this.initialUltime = Math.min(100, this.initialUltime + 20);
        this.advanceTimeSlot(`☕ LIEN NOX RANG ${this.socialBond} · +20 PV !`);
      } else if (item.activityId === "train") {
        // Open the 3-Drill Training Picker Modal!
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
    el.style.left = `${pop.x * 100}%`;
    el.style.top = `${pop.y * 100}%`;
    el.style.color = pop.color;
    el.innerHTML = `
      ${pop.subtext ? `<div class="dmg-sub">${pop.subtext}</div>` : ""}
      <div class="dmg-val">${pop.text}</div>
    `;
    this.elFloating.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }

  private showCutIn(label: string, colorHex: string) {
    this.elCutInPortrait.src = HEROES[this.heroIndex].portrait;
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
      if (justPressed(0) && !this.anyModalOpen && this.activeInteractable) {
        this.handleInteraction(this.activeInteractable);
      }
      if (justPressed(1)) this.campus.triggerDash();
      if (justPressed(2)) this.campus.triggerPlazaStrike();
      if (justPressed(5) && !this.lessonOpen) this.toggleMap();
    } else if (this.mode === "combat" && this.combat) {
      if (justPressed(2)) this.combat.triggerLightAttack(); // Square = Combo Attack!
      if (justPressed(1)) this.combat.triggerDash(); // Circle = Dodge!
      if (justPressed(3)) this.combat.executeMove(1);
      if (justPressed(0)) this.combat.executeMove(0);
      if (justPressed(4) || justPressed(6)) this.combat.triggerGuard();
      if (justPressed(5) || justPressed(7)) this.combat.executeRupture();
    }

    this.prevPadButtons = pad.buttons.map((b) => b.pressed);
    return { moveX, moveZ, camTurn, sprint };
  }

  private updateCombatHud() {
    if (!this.combat) return;
    const snap = this.combat.getSnapshot();
    const ch = CHAPTERS[this.chapterIndex];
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

    const comboEl = document.getElementById("hud-combo-badge")!;
    if (snap.combo >= 2) {
      comboEl.textContent = `x${snap.combo}`;
      comboEl.classList.remove("hidden");
    } else {
      comboEl.classList.add("hidden");
    }

    const ready = snap.atb >= 100 && snap.outcome === "fighting";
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

    if (snap.outcome !== "fighting" && this.elResult.classList.contains("hidden")) {
      const isWin = snap.outcome === "victory";
      document.getElementById("result-kicker")!.textContent = isWin
        ? "PALAIS SÉCURISÉ !"
        : "K.O.";
      document.getElementById("result-title")!.textContent = isWin
        ? "VICTOIRE !"
        : "DÉFAITE";
      document.getElementById("result-desc")!.textContent = snap.statusText;
      document.getElementById("btn-result-next")!.textContent = isWin
        ? "DONJON SUIVANT 🔥"
        : "RÉESSAYER LE DONJON";
      this.elResult.classList.remove("hidden");
    }
  }

  private animate = () => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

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

      if (
        this.mode === "campus" &&
        this.activeInteractable &&
        !this.anyModalOpen &&
        !this.campus.trainingActive
      ) {
        this.elTouchInteract.classList.remove("hidden");
        this.elTouchInteract.textContent = this.activeInteractable.label;

        const proj = this.activeInteractable.position
          .clone()
          .project(this.camera);
        if (proj.z < 1) {
          const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
          const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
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
        this.elTouchInteract.classList.add("hidden");
      }
    } else if (this.mode === "combat" && this.combat) {
      this.combat.update(dt, this.elapsed, this.camera, {
        moveX,
        moveZ,
        sprint,
      });
      this.updateCombatHud();
    }

    this.composer.render();
  };
}

new DevonaGame();
