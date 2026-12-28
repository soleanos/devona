import * as THREE from "three";
import "./style.css";
import { CAMPUS_TERMINALS, CHAPTERS, HEROES } from "./game/data";
import { SoundEngine } from "./audio/sound";
import { CampusInteractable, CampusWorld } from "./world/campus";
import { CombatArena, FloatingPop } from "./combat/arena";

type GameMode = "title" | "campus" | "combat";

class DevonaGame {
  private renderer: THREE.WebGLRenderer;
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

  // Input state
  private keys = new Set<string>();
  private draggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private prevPadButtons: boolean[] = [];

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
    this.renderer.toneMappingExposure = 1.15;

    this.scene.background = new THREE.Color(0x060914);
    this.scene.fog = new THREE.FogExp2(0x060914, 0.017);

    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      160,
    );

    // Starfield sky dome
    this.addStarfield();

    // Campus World
    this.campus = new CampusWorld(HEROES[this.heroIndex]);
    this.scene.add(this.campus.group);

    this.buildHeroSelector();
    this.bindEvents();
    this.animate();
  }

  private addStarfield() {
    const count = 420;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 65 + Math.random() * 55;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.48;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) + 8;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xdbeafe,
        size: 0.45,
        transparent: true,
        opacity: 0.75,
      }),
    );
    this.scene.add(stars);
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

  private bindEvents() {
    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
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

    // Mouse drag camera orbit in campus mode
    const canvas = this.renderer.domElement;
    canvas.addEventListener("pointerdown", (e) => {
      if (this.mode !== "campus") return;
      this.draggingCam = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });
    window.addEventListener("pointermove", (e) => {
      if (!this.draggingCam || this.mode !== "campus") return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.campus.cameraYaw -= dx * 0.006;
      this.campus.cameraPitch = Math.max(
        0.15,
        Math.min(0.85, this.campus.cameraPitch + dy * 0.004),
      );
    });
    window.addEventListener("pointerup", () => {
      this.draggingCam = false;
    });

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

    // Combat command buttons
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
      this.scene.fog = new THREE.FogExp2(0x060914, 0.017);
      this.scene.background = new THREE.Color(0x060914);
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

      this.scene.fog = new THREE.FogExp2(0x11051a, 0.02);
      this.scene.background = new THREE.Color(0x0c0414);
      this.mode = "combat";

      // Update static combat HUD labels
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
          "J'ai surcadencé ton noyau ! Tu commenceras ton prochain combat avec 85% de Jauge de Rupture. Dès qu'elle atteint 100%, déclenche [R] !",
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
      if (justPressed(2)) this.combat.executeMove(0); // Square / X
      if (justPressed(3)) this.combat.executeMove(1); // Triangle / Y
      if (justPressed(1)) this.combat.executeMove(2); // Circle / B
      if (justPressed(4) || justPressed(6)) this.combat.triggerGuard(); // L1/L2
      if (justPressed(5) || justPressed(7)) this.combat.executeRupture(); // R1/R2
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
      let moveX = pad.moveX;
      let moveZ = pad.moveZ;
      let camTurn = pad.camTurn;

      if (!this.dialogueOpen && this.mode === "campus") {
        // Support both AZERTY (ZQSD) and QWERTY (WASD) + Arrows
        if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) moveZ -= 1;
        if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) moveZ += 1;
        if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) moveX -= 1;
        if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) moveX += 1;
        if (this.keys.has("KeyQ")) camTurn -= 1;
        if (this.keys.has("KeyC")) camTurn += 1;
      }

      const sprint =
        pad.sprint ||
        this.keys.has("ShiftLeft") ||
        this.keys.has("ShiftRight");

      this.activeInteractable = this.campus.update(
        dt,
        this.elapsed,
        { moveX, moveZ, sprint, camTurn },
        this.camera,
        this.mode === "title",
      );

      // Project 3D prompt to screen
      if (
        this.mode === "campus" &&
        this.activeInteractable &&
        !this.dialogueOpen
      ) {
        const proj = this.activeInteractable.position.clone().project(this.camera);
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
      }
    } else if (this.mode === "combat" && this.combat) {
      this.combat.update(dt, this.elapsed, this.camera);
      this.updateCombatHud();
    }

    this.renderer.render(this.scene, this.camera);
  };
}

new DevonaGame();
