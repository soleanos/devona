import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import "./style.css";
import { CAMPUS_TERMINALS, CHAPTERS, HEROES } from "./game/data";
import { SoundEngine } from "./audio/sound";
import { CampusInteractable, CampusWorld } from "./world/campus";
import { CombatArena, FloatingPop } from "./combat/arena";

type GameMode = "title" | "campus" | "combat";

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
  private initialRupture = 35;

  private campus: CampusWorld;
  private combat: CombatArena | null = null;
  private activeInteractable: CampusInteractable | null = null;
  private dialogueOpen = false;

  // Keyboard & Pointer Camera state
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
  private elSoundBtn = document.getElementById("btn-sound")!;
  private elGamepadBadge = document.getElementById("gamepad-badge")!;
  private elPrompt = document.getElementById("interact-prompt")!;
  private elPromptLabel = document.getElementById("prompt-label")!;
  private elPromptSub = document.getElementById("prompt-sub")!;
  private elTouchInteract = document.getElementById("btn-touch-interact")!;
  private elJoyZone = document.getElementById("touch-joystick-zone")!;
  private elJoyBase = document.getElementById("joystick-base")!;
  private elJoyKnob = document.getElementById("joystick-knob")!;
  private elDialogue = document.getElementById("dialogue-box")!;
  private elDlgPortrait = document.getElementById("dlg-portrait") as HTMLImageElement;
  private elDlgSpeaker = document.getElementById("dlg-speaker")!;
  private elDlgText = document.getElementById("dlg-text")!;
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
    this.renderer.toneMappingExposure = 1.1;

    this.scene.background = new THREE.Color(0x38bdf8);
    this.scene.fog = new THREE.FogExp2(0x93c5fd, 0.0085);

    this.camera = new THREE.PerspectiveCamera(
      54,
      window.innerWidth / window.innerHeight,
      0.1,
      200,
    );

    // Three.js Post-Processing Pipeline with Real Neon UnrealBloomPass
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.42, // strength (tuned crisp for sunlit campus, boosted in Rift combat)
      0.45, // radius
      0.82, // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Campus World
    this.campus = new CampusWorld(HEROES[this.heroIndex]);
    this.scene.add(this.campus.group);

    this.buildHeroSelector();
    this.bindEvents();
    this.bindTouchJoystick();
    this.animate();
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
      if (this.mode !== "campus" || this.joyPointerId !== null) return;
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
        if (code === "KeyE" || code === "Space" || code === "Enter") {
          if (this.dialogueOpen) {
            this.closeDialogue();
          } else if (this.activeInteractable) {
            this.handleInteraction(this.activeInteractable);
          }
        }
      } else if (this.mode === "combat" && this.combat) {
        if (code === "Digit1" || code === "Numpad1") this.combat.executeMove(0);
        if (code === "Digit2" || code === "Numpad2") this.combat.executeMove(1);
        if (code === "Digit3" || code === "Numpad3") this.combat.executeMove(2);
        if (code === "ShiftLeft" || code === "ShiftRight" || code === "Digit4") {
          this.combat.triggerGuard();
        }
        if (code === "KeyR" || code === "Space") {
          this.combat.executeRupture();
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    // Multi-touch compatible camera orbit on canvas
    const canvas = this.renderer.domElement;
    canvas.addEventListener("pointerdown", (e) => {
      if (this.mode !== "campus" || this.camPointerId !== null) return;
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

    // Touch & Click Interaction buttons
    const triggerInteract = () => {
      if (this.dialogueOpen) this.closeDialogue();
      else if (this.activeInteractable)
        this.handleInteraction(this.activeInteractable);
    };
    this.elTouchInteract.addEventListener("click", triggerInteract);
    this.elPrompt.addEventListener("click", triggerInteract);

    // UI Buttons
    document.getElementById("btn-start-campus")!.addEventListener("click", () => {
      this.sound.unlock();
      this.sound.uiClick();
      this.enterCampus();
    });

    document.getElementById("btn-start-boss")!.addEventListener("click", () => {
      this.sound.unlock();
      this.enterCombat(this.chapterIndex);
    });

    document.getElementById("btn-quick-boss")!.addEventListener("click", () => {
      this.enterCombat(this.chapterIndex);
    });

    this.elBackCampus.addEventListener("click", () => {
      this.sound.uiClick();
      this.enterCampus();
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

    document.getElementById("btn-result-next")!.addEventListener("click", () => {
      this.sound.uiClick();
      if (this.combat?.getSnapshot().outcome === "defeat") {
        this.enterCombat(this.chapterIndex);
      } else {
        this.chapterIndex = (this.chapterIndex + 1) % CHAPTERS.length;
        this.enterCombat(this.chapterIndex);
      }
    });

    document.getElementById("btn-result-campus")!.addEventListener("click", () => {
      this.sound.uiClick();
      if (this.combat?.getSnapshot().outcome === "victory") {
        this.chapterIndex = (this.chapterIndex + 1) % CHAPTERS.length;
      }
      this.enterCampus();
    });

    window.addEventListener("gamepadconnected", () => {
      this.elGamepadBadge.classList.remove("hidden");
    });
    window.addEventListener("gamepaddisconnected", () => {
      this.elGamepadBadge.classList.add("hidden");
    });
  }

  private flashTransition(cb: () => void) {
    this.elFlash.classList.add("active");
    setTimeout(() => {
      cb();
      setTimeout(() => this.elFlash.classList.remove("active"), 180);
    }, 220);
  }

  private enterCampus() {
    this.flashTransition(() => {
      if (this.combat) {
        this.scene.remove(this.combat.group);
        this.combat = null;
      }
      this.campus.group.visible = true;
      this.scene.fog = new THREE.FogExp2(0x93c5fd, 0.0085);
      this.scene.background = new THREE.Color(0x38bdf8);
      this.bloomPass.strength = 0.42;
      this.bloomPass.threshold = 0.82;
      this.mode = "campus";

      this.elTitle.classList.add("hidden");
      this.elCombatHud.classList.add("hidden");
      this.elResult.classList.add("hidden");
      this.elBackCampus.classList.add("hidden");
      this.elCampusHud.classList.remove("hidden");

      const ch = CHAPTERS[this.chapterIndex];
      document.getElementById("obj-chapter")!.textContent = ch.title;
      this.sound.playTrack("campus");
    });
  }

  private enterCombat(chapterIdx: number) {
    this.sound.portalEnter();
    this.flashTransition(() => {
      this.closeDialogue();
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
        this.campus.activatedTerminals,
        this.initialRupture,
      );
      this.combat.onFloatingPop = (pop) => this.spawnFloatingPop(pop);
      this.combat.onCutIn = (label, color) => this.showCutIn(label, color);
      this.scene.add(this.combat.group);

      this.scene.fog = new THREE.FogExp2(0x160726, 0.015);
      this.scene.background = new THREE.Color(0x0c0416);
      this.bloomPass.strength = 0.78;
      this.bloomPass.threshold = 0.65;
      this.mode = "combat";

      document.getElementById("boss-name")!.textContent = ch.bossName;
      document.getElementById("boss-pattern-tag")!.textContent = ch.patternLabel;
      (document.getElementById("hud-hero-portrait") as HTMLImageElement).src =
        hero.portrait;
      document.getElementById("hud-hero-name")!.textContent =
        hero.name.toUpperCase();

      ch.moves.forEach((m, idx) => {
        document.getElementById(`cmd-name-${idx}`)!.textContent = m.name;
        document.getElementById(`cmd-tag-${idx}`)!.textContent =
          `Contre : ${m.counterForm}`;
      });

      this.elTitle.classList.add("hidden");
      this.elCampusHud.classList.add("hidden");
      this.elResult.classList.add("hidden");
      this.elCombatHud.classList.remove("hidden");
      this.elBackCampus.classList.remove("hidden");
      this.sound.playTrack("faille");
    });
  }

  private handleInteraction(item: CampusInteractable) {
    if (item.kind === "portal") {
      this.enterCombat(this.chapterIndex);
      return;
    }

    if (item.kind === "terminal" && item.terminalIndex !== undefined) {
      const spec = CAMPUS_TERMINALS[item.terminalIndex];
      this.campus.markTerminalActivated(item.terminalIndex);
      this.sound.terminalSync();
      document
        .getElementById(`mod-chip-${item.terminalIndex}`)
        ?.classList.add("active");
      this.openDialogue(
        HEROES[this.heroIndex].portrait,
        spec.name,
        spec.message,
      );
      return;
    }

    if (item.kind === "npc") {
      this.sound.uiClick();
      if (item.npcId === "strategia") {
        this.openDialogue(
          "assets/art/p3.webp",
          "Professeure Strategia",
          "Dans la Faille, l'Hydre change de posture en 3D : CYAN au sol (Lame), OR en vol (Arc), MAGENTA blindée (Impulsion). Adapte ta stratégie en direct !",
        );
      } else {
        this.initialRupture = 85;
        this.sound.terminalSync();
        this.openDialogue(
          "assets/art/p4.webp",
          "Nox · Promotion 01",
          "J'ai surcadencé ton noyau ! Tu commenceras ton prochain combat avec 85% de Jauge de Rupture. Dès qu'elle atteint 100%, déclenche RUPTURE !",
        );
      }
    }
  }

  private openDialogue(portrait: string, speaker: string, text: string) {
    this.dialogueOpen = true;
    this.elDlgPortrait.src = portrait;
    this.elDlgSpeaker.textContent = speaker;
    this.elDlgText.textContent = text;
    this.elDialogue.classList.remove("hidden");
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
      if (justPressed(0)) {
        if (this.dialogueOpen) this.closeDialogue();
        else if (this.activeInteractable)
          this.handleInteraction(this.activeInteractable);
      }
    } else if (this.mode === "combat" && this.combat) {
      if (justPressed(2)) this.combat.executeMove(0);
      if (justPressed(3)) this.combat.executeMove(1);
      if (justPressed(1)) this.combat.executeMove(2);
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

    const formPill = document.getElementById("boss-form-pill") as HTMLElement;
    formPill.textContent = snap.staggered ? "CHOC · VULNÉRABLE !" : form.name;
    formPill.style.borderColor = snap.staggered ? "#ff2a6d" : form.colorHex;
    formPill.style.color = snap.staggered ? "#ff2a6d" : form.colorHex;

    document.getElementById("boss-cue-text")!.textContent = form.cue;
    (document.getElementById("boss-charge-fill") as HTMLElement).style.width =
      `${snap.bossCharge}%`;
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
      comboEl.textContent = `COMBO x${snap.combo}`;
      comboEl.classList.remove("hidden");
    } else {
      comboEl.classList.add("hidden");
    }

    const ready = snap.atb >= 100 && snap.outcome === "fighting";
    [0, 1, 2].forEach((idx) => {
      const btn = document.getElementById(`cmd-${idx}`) as HTMLButtonElement;
      btn.disabled = !ready;
      btn.classList.toggle("recommended", ready && idx === snap.bossForm);
    });

    const ruptBtn = document.getElementById("cmd-rupture") as HTMLButtonElement;
    ruptBtn.disabled = snap.rupture < 100 || snap.outcome !== "fighting";

    if (snap.outcome !== "fighting" && this.elResult.classList.contains("hidden")) {
      const isWin = snap.outcome === "victory";
      document.getElementById("result-kicker")!.textContent = isWin
        ? "FAILLE REFERMÉE"
        : "SYSTÈME SURCHARGÉ";
      document.getElementById("result-title")!.textContent = isWin
        ? "VICTOIRE !"
        : "DÉFAITE";
      document.getElementById("result-desc")!.textContent = snap.statusText;
      document.getElementById("btn-result-next")!.textContent = isWin
        ? this.chapterIndex === 0
          ? "CHAPITRE II : HYDRE DU NÉANT →"
          : "REJOUER LE CHAPITRE I →"
        : "RÉESSAYER LE COMBAT →";
      this.elResult.classList.remove("hidden");
    }
  }

  private animate = () => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    const pad = this.pollGamepad();

    if (this.mode === "title" || this.mode === "campus") {
      let moveX = pad.moveX + this.joyMoveX;
      let moveZ = pad.moveZ + this.joyMoveZ;
      let camTurn = pad.camTurn;

      if (!this.dialogueOpen && this.mode === "campus") {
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
        !this.dialogueOpen
      ) {
        this.elTouchInteract.classList.remove("hidden");
        this.elTouchInteract.textContent =
          this.activeInteractable.kind === "portal"
            ? "⚡ ENTRER FAILLE"
            : `⚡ ${this.activeInteractable.label.split(" ")[0]}`;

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
      this.combat.update(dt, this.elapsed, this.camera);
      this.updateCombatHud();
    }

    this.composer.render();
  };
}

new DevonaGame();
