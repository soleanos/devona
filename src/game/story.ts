import * as T from "three";
import { chapters, readPath, saveKey, resolveImpact, parryTime } from "./tide";
import { coastline, sentinel, releaseWorld } from "../world/tide";
import type { CharacterRig } from "../world/character";
import type { SoundEngine } from "../audio/sound";
import "./story.css";

const get = (id: string) => document.getElementById(id)!;
const write = (id: string, value: string) => {
  const el = get(id);
  if (el.textContent !== value) el.textContent = value;
};
type Action = "hit" | "parry" | "dash" | "jump";
const shortcuts: Record<string, Action> = {
  KeyJ: "hit",
  KeyG: "parry",
  KeyF: "parry",
  ShiftLeft: "dash",
  ShiftRight: "dash",
  Space: "jump",
};

export class Story {
  active = false;
  private path: number[] = [];
  private world?: ReturnType<typeof coastline>;
  private hero!: CharacterRig;
  private home!: T.Object3D;
  private camera = new T.PerspectiveCamera(54, 1, 0.1, 175);
  private pos = new T.Vector3();
  private velocity = new T.Vector3();
  private face = Math.PI;
  private health = 100;
  private stage = 0;
  private enemy!: ReturnType<typeof sentinel>;
  private life = 0;
  private relics = 0;
  private wind = 0;
  private recovery = 0;
  private followUp = false;
  private guard = 0;
  private cooldown = 0;
  private strike = 0;
  private dash = 0;
  private dashCD = 0;
  private hint = "";
  private hintTime = 0;
  private time = 0;
  private playing = false;
  private stored = true;
  private dialog = get("tide-dialog") as HTMLDialogElement;
  constructor(
    private sound: SoundEngine,
    private exit: () => void,
  ) {
    try {
      this.path = readPath(localStorage.getItem(saveKey));
    } catch {
      this.stored = false;
    }
    this.label();
    for (const el of document.querySelectorAll<HTMLButtonElement>(
      "[data-tide]",
    )) {
      el.onpointerdown = (e) => {
        if (e.button === 0) {
          e.preventDefault();
          this.act(el.dataset.tide as Action);
        }
      };
      el.onclick = (e) => {
        if (!e.detail) this.act(el.dataset.tide as Action);
      };
    }
    get("tide-pause").onclick = () => this.pause();
    this.dialog.oncancel = (e) => {
      e.preventDefault();
      this.leave();
    };
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.playing) this.pause();
    });
  }
  private label() {
    write(
      "btn-story",
      this.path.length === 3
        ? "✦  Épilogue · La Treizième Marée"
        : this.path.length
          ? "✦  Reprendre l’histoire · " + (this.path.length + 1) + "/3"
          : "✦  Histoire · La Treizième Marée",
    );
  }
  start(hero: CharacterRig) {
    this.hero = hero;
    this.home = hero.root.parent!;
    this.active = true;
    document.body.dataset.mode = "story";
    get("title-screen").classList.add("hidden");
    this.sound.unlock();
    if (this.path.length === chapters.length) this.ending();
    else this.chapter();
  }
  private leave() {
    this.playing = this.active = false;
    this.dialog.close();
    this.cleanup();
    this.label();
    document.body.dataset.mode = "title";
    get("title-screen").classList.remove("hidden");
    get("tide-hud").classList.add("hidden");
    get("touch-joystick-zone").classList.add("hidden");
    this.exit();
  }
  private cleanup() {
    if (!this.world) return;
    this.home.add(this.hero.root);
    this.hero.auraRing.position.y = 0.03;
    releaseWorld(this.world.scene);
    this.world = undefined;
  }
  private panel(
    tag: string,
    title: string,
    copy: string,
    choices: [string, () => void][],
  ) {
    this.playing = false;
    write("tide-tag", tag);
    write("tide-title", title);
    write("tide-copy", copy);
    const box = get("tide-choices");
    box.replaceChildren();
    for (const [text, fn] of [
      ...choices,
      ["Retour à l’accueil", () => this.leave()] as [string, () => void],
    ]) {
      const btn = document.createElement("button");
      btn.textContent = text;
      btn.onclick = () => {
        this.sound.uiClick();
        fn();
      };
      box.append(btn);
    }
    if (!this.dialog.open) this.dialog.showModal();
    this.dialog.scrollTop = 0;
    box.querySelector("button")?.focus({ preventScroll: true });
  }
  private chapter(i = 0) {
    const cfg = chapters[this.path.length];
    const [title, copy] = cfg.pages[i];
    const last = i === cfg.pages.length - 1;
    this.panel(
      "La Treizième Marée · " +
        (this.path.length + 1) +
        " / 3  ·  " +
        (i + 1) +
        "/" +
        cfg.pages.length,
      title,
      copy,
      [
        [
          last ? "Entrer · " + cfg.name : "Suite  →",
          () => (last ? this.load() : this.chapter(i + 1)),
        ],
      ],
    );
  }
  private save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(this.path));
      this.stored = true;
    } catch {
      this.stored = false;
    }
  }
  private ending() {
    this.panel(
      "La Treizième Marée · Épilogue",
      "Jeudi, dix-neuf heures",
      this.path.map((v, i) => chapters[i].echo[v]).join("\n\n") +
        "\n\nJ’ai posé les doigts sur les touches. À la troisième fausse note, quelqu’un a ri de l’autre côté du mur. J’ai continué.",
      [
        [
          "Rejouer depuis le début",
          () =>
            this.panel(
              "Nouvelle traversée",
              "Effacer tes choix ?",
              "La sauvegarde du campus restera intacte.",
              [
                [
                  "Recommencer",
                  () => {
                    this.path = [];
                    this.save();
                    this.chapter();
                  },
                ],
                ["Garder ma fin", () => this.ending()],
              ],
            ),
        ],
      ],
    );
  }
  private decide() {
    const cfg = chapters[this.path.length];
    const secret = [
      "Dans le combiné, j’ai reconnu le bruit de vaisselle du dimanche. Papa, tout bas, répétait son excuse avant d’appeler.",
      "Sur la facture, une note de Jeanne. « J’ai gardé le jeudi où tu as joué du piano pour la première fois. »",
      "Tout en bas du dernier vitrail, Nacre avait gravé son premier souvenir. Une main humaine avait écrit « merci » dans une case réservée aux erreurs.",
    ][this.path.length];
    this.panel(
      cfg.name,
      "La mémoire retrouvée",
      cfg.memory + (this.relics === 3 ? "\n\n" + secret : ""),
      [cfg.keep, cfg.release].map((choice, i) => [
        choice,
        () => {
          this.path.push(i);
          this.save();
          this.panel(
            this.stored
              ? "Chapitre sauvegardé"
              : "Stockage indisponible · partie en mémoire",
            choice,
            cfg.echo[i],
            [
              [
                this.path.length === 3 ? "Lire l’épilogue" : "Chapitre suivant",
                () => {
                  this.cleanup();
                  if (this.path.length === 3) this.ending();
                  else this.chapter();
                },
              ],
            ],
          );
        },
      ]),
    );
  }
  private pause() {
    if (!this.playing) return;
    this.panel(
      "Pause · Chapitre " + (this.path.length + 1),
      "La Treizième Marée",
      "Avance vers la rosace. Frappe au contact (J). Pare (F) à l’apparition du signal doré pour riposter. Saut (espace), dash (Maj). Récupère les trois éclats dorés avant de briser les sceaux pour découvrir une scène cachée. Le retour à l’accueil reprend au début du chapitre.",
      [["Reprendre", () => this.resume()]],
    );
  }
  private resume() {
    this.dialog.close();
    this.playing = true;
  }
  private load() {
    this.cleanup();
    const level = this.path.length;
    this.world = coastline(level);
    const scene = this.world.scene;
    scene.add(this.hero.root);
    this.hero.root.visible = true;
    this.enemy = sentinel(scene, level);
    this.pos.set(0, 0, 11);
    this.velocity.set(0, 0, 0);
    this.face = Math.PI;
    this.stage =
      this.guard =
      this.cooldown =
      this.strike =
      this.dash =
      this.dashCD =
      this.hintTime =
        0;
    this.health = 100;
    this.relics = 0;
    for (let i = 0; i < 10; i++) this.hero.updateAnim(0.025, this.time, 0);
    this.spawn();
    write("tide-name", chapters[level].name);
    get("tide-hud").classList.remove("hidden");
    get("touch-joystick-zone").classList.remove("hidden");
    this.sound.portalEnter();
    this.resume();
    this.frame(0.001, 0, 0);
  }
  private spawn() {
    this.life = 3 + this.path.length + this.stage;
    this.enemy.root.position.set(
      this.stage === 1 ? 2 : 0,
      0,
      3 - 9 * this.stage,
    );
    const relic = this.world!.relic;
    relic.visible = true;
    relic.position.set(this.stage === 1 ? 3.35 : -3.35, 1, 7 - 9 * this.stage);
    this.enemy.root.visible = true;
    this.enemy.ring.visible = false;
    this.enemy.body.rotation.x = 0;
    this.enemy.body.scale.setScalar(1 + this.stage * 0.13);
    this.followUp = false;
    this.wind = this.recovery = 0;
  }
  private message(text: string) {
    this.hint = text;
    this.hintTime = 0.72;
  }
  private damage(points: number) {
    this.life = Math.max(0, this.life - points);
    if (points > 1) this.recovery = 0.48;
    if (!this.life) {
      this.wind = 0;
      this.stage++;
      this.health = Math.min(100, this.health + 15);
      this.sound.weakChime();
      this.message("Sceau brisé");
      if (this.stage < 3) this.spawn();
      else this.enemy.root.visible = false;
    }
  }
  key(code: string, repeat: boolean) {
    if (!this.playing || repeat) return;
    if (code === "Escape") this.pause();
    else if (shortcuts[code]) this.act(shortcuts[code]);
  }
  private act(a: Action) {
    if (!this.playing) return;
    if (a === "jump" && this.pos.y === 0 && !this.velocity.y) {
      this.velocity.y = 9;
      this.sound.uiClick();
    }
    if (a === "dash" && !this.dashCD) {
      this.dash = 0.24;
      this.dashCD = 0.82;
      this.sound.slash(false);
    }
    if (a === "parry" && !this.cooldown && !this.dash) {
      this.guard = parryTime;
      this.cooldown = 0.78;
      this.sound.uiClick();
    }
    if (a === "hit" && !this.strike && !this.guard) {
      this.strike = 0.39;
      this.sound.slash(false);
      const e = this.enemy.root.position;
      if (this.life && Math.hypot(e.x - this.pos.x, e.z - this.pos.z) < 2.95) {
        this.face = Math.atan2(e.x - this.pos.x, e.z - this.pos.z);
        this.damage(1);
      } else this.message("Approche-toi pour frapper");
    }
  }
  private hunt(dt: number) {
    const { root, body, ring } = this.enemy;
    const dx = this.pos.x - root.position.x,
      dz = this.pos.z - root.position.z,
      d = Math.hypot(dx, dz);
    root.rotation.y = Math.atan2(dx, dz);
    body.position.y = 0.14 + Math.sin(this.time * 4) * 0.1;
    body.position.z = this.wind ? -0.35 : this.recovery * 0.85;
    body.rotation.x = this.wind
      ? -0.28 * Math.min(1, this.wind * 3)
      : this.recovery * 0.26;
    if (this.wind > 0) {
      this.wind = Math.max(0, this.wind - dt);
      ring.visible = this.wind > 0;
      ring.scale.setScalar(3.1);
      ring.material.color.setHex(this.wind <= parryTime ? 0xffef63 : 0xff3838);
      if (!this.wind) {
        this.recovery = 1.05;
        const oldStage = this.stage;
        const result = resolveImpact(d, this.pos.y, this.dash, this.guard);
        if (result === "counter") {
          this.sound.ruptureBoom();
          this.damage(3);
          if (this.life) this.message("Contre parfait · −3");
        } else if (result === "hit") {
          this.health = Math.max(0, this.health - 20);
          this.sound.hitPlayer();
          this.message("Touché · −20 PV");
          if (!this.health)
            this.panel(
              "La marée remonte",
              "La rive s’éloigne",
              "Attends le signal « Pare ! » avant l’impact. Une parade réussie renvoie trois points de dégâts.",
              [["Réessayer ce chapitre", () => this.load()]],
            );
        } else this.message("Esquive !");
        // The last cathedral guardian strikes twice. Reward a successful first parry.
        if (
          this.path.length === 2 &&
          this.stage === 2 &&
          this.stage === oldStage &&
          this.playing
        ) {
          this.followUp = !this.followUp;
          if (this.followUp) {
            this.wind = 0.62;
            if (result === "counter") this.cooldown = 0;
          }
        }
      }
    } else if (!this.recovery) {
      if (d < 2.2)
        this.wind = [0.96, 1.24, 0.75][this.path.length] + this.stage * 0.065;
      else if (d < 9) {
        const step = (dt * (2.15 + this.path.length * 0.52)) / d;
        root.position.x += dx * step;
        root.position.z += dz * step;
      }
    }
  }
  frame(dt: number, x: number, z: number) {
    if (!this.world || !this.playing) return;
    this.time += dt;
    for (const k of [
      "guard",
      "cooldown",
      "strike",
      "dash",
      "dashCD",
      "recovery",
      "hintTime",
    ] as const)
      this[k] = Math.max(0, this[k] - dt);
    const p = this.pos,
      v = this.velocity,
      m = Math.max(1, Math.hypot(x, z));
    const blend = -Math.expm1(-dt * (this.dash ? 30 : 14));
    v.x +=
      ((this.dash
        ? Math.sin(this.face) * (9 + 48 * this.dash)
        : (x * 6.4) / m) -
        v.x) *
      blend;
    v.z +=
      ((this.dash
        ? Math.cos(this.face) * (9 + 48 * this.dash)
        : (z * 6.4) / m) -
        v.z) *
      blend;
    p.x = T.MathUtils.clamp(p.x + v.x * dt, -4.75, 4.75);
    p.z = T.MathUtils.clamp(
      p.z + v.z * dt,
      this.life ? Math.max(-20, this.enemy.root.position.z - 1.6) : -21,
      12,
    );
    p.y = Math.max(0, p.y + (v.y - 13 * dt) * dt);
    v.y = p.y ? v.y - 26 * dt : 0;
    const speed = Math.hypot(v.x, v.z);
    if (speed > 0.14 && !this.dash && !this.strike) {
      const angle = Math.atan2(v.x, v.z) - this.face;
      this.face += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend;
    }
    const { relic, shade } = this.world;
    shade.position.set(p.x, 0.042, p.z);
    shade.material.opacity = 0.35 - p.y * 0.14;
    relic.rotation.y = this.time * 1.6;
    relic.position.y = 1 + 0.15 * Math.sin(3 * this.time);
    if (
      relic.visible &&
      Math.hypot(relic.position.x - p.x, relic.position.z - p.z) < 1.25
    ) {
      relic.visible = false;
      this.relics++;
      this.sound.terminalSync();
      this.health = Math.min(100, this.health + 20);
      this.message("Éclat de mémoire · " + this.relics + "/3");
    }
    if (this.life) this.hunt(dt);
    else if (p.z <= -20 && Math.abs(p.x) < 2.8) {
      this.decide();
      return;
    }
    this.hero.root.position.copy(p);
    this.hero.root.rotation.y = this.face;
    this.hero.auraRing.position.y = 0.065 - p.y;
    this.hero.updateAnim(
      dt,
      this.time,
      speed,
      this.strike ? 1 - this.strike / 0.39 : 0,
      !!this.guard,
      !!this.dash,
      0,
      p.y > 0.06,
    );
    const cam = this.camera,
      aspect = innerWidth / innerHeight;
    if (cam.aspect !== aspect) {
      cam.aspect = aspect;
      cam.fov = aspect < 0.8 ? 68 : 54;
      cam.updateProjectionMatrix();
    }
    cam.position.set(p.x * 0.86, 4.85 + p.y * 0.16, p.z + 6.6);
    cam.lookAt(p.x * 0.86, 1.12 + p.y * 0.18, p.z - 2.1);
    this.world.sky.position.copy(cam.position);
    this.world.dust.position.y = Math.sin(this.time * 0.72) * 0.44;
    const urgent = this.wind > 0 && this.wind <= parryTime;
    const cue = get("tide-cue");
    cue.classList.toggle("urgent", urgent);
    write(
      "tide-cue",
      urgent
        ? "Pare !"
        : this.wind
          ? this.followUp
            ? "Deuxième frappe !"
            : "Attaque imminente…"
          : this.hintTime
            ? this.hint
            : !this.life
              ? "Rejoins le cœur de la rosace"
              : this.pos.distanceTo(this.enemy.root.position) < 3
                ? "Frappe ou attends le contre"
                : relic.visible && Math.abs(p.z - relic.position.z) < 3
                  ? relic.position.x < p.x
                    ? "← Éclat de mémoire"
                    : "Éclat de mémoire →"
                  : "Avance vers le gardien ↑",
    );
    write(
      "tide-status",
      this.health +
        " PV  ·  " +
        this.stage +
        "/3 sceaux" +
        (this.life ? "  ·  Gardien " + this.life + " PV" : ""),
    );
    get("tide-parry").classList.toggle("urgent", urgent);
    get("tide-parry").classList.toggle("spent", !!this.cooldown && !this.guard);
    get("tide-dash").classList.toggle("spent", !!this.dashCD);
  }
  render(renderer: T.WebGLRenderer) {
    if (this.world && this.playing)
      renderer.render(this.world.scene, this.camera);
  }
}
