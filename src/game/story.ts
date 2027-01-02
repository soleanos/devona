import * as T from "three";
import { chapters, readPath, saveKey } from "./tide";
import { coastline, sentinel, releaseWorld } from "../world/tide";
import { Duel } from "./duel";
import { originHero } from "../world/origin";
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
  private hero!: ReturnType<typeof originHero>;
  private duel?: Duel;
  private sidestep = 0;
  private swing = 0;
  private impact = 0;
  private startHP = 100;

  private camera = new T.PerspectiveCamera(54, 1, 0.1, 175);
  private pos = new T.Vector3();
  private velocity = new T.Vector3();
  private face = Math.PI;
  private health = 100;
  private stage = 0;
  private enemy!: ReturnType<typeof sentinel>;
  private get cfg() {
    return chapters[this.path.length];
  }
  private get boss() {
    return (
      this.stage === this.cfg.foes.length - 1 ||
      (this.path.length === 0 && this.stage === 2)
    );
  }
  private get life() {
    return this.stage < this.cfg.foes.length;
  }
  private get enemyZ() {
    return 4 - this.stage * (19 / (this.cfg.foes.length - 1));
  }
  private relics = 0;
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
    get("duel-commands")
      .querySelectorAll("button")
      .forEach((button, i) => {
        button.onpointerdown = (e) => {
          if (e.button === 0) {
            e.preventDefault();
            this.order(i);
          }
        };
        button.onclick = (e) => {
          if (!e.detail) this.order(i);
        };
      });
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
      this.path.length === chapters.length
        ? "✦  Épilogue · Origin"
        : this.path.length
          ? "✦  Reprendre l’histoire · " + (this.path.length + 1) + "/6"
          : "✦  Histoire · Origin",
    );
  }
  start() {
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
    this.duel = undefined;
    this.mode(false);
    this.enemy.root.removeFromParent();
    releaseWorld(this.enemy.root);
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
    this.dialog.dataset.intro = String(!this.world);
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
      "Origin · " +
        (this.path.length + 1) +
        " / 6  ·  " +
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
      "Origin · Épilogue",
      "Le premier lundi",
      this.path.map((v, i) => chapters[i].echo[v]).join("\n\n") +
        "\n\nLundi, je suis retourné au travail. J’ai commencé par ajouter un bouton à chaque implant. Une seule personne pouvait l’actionner. Celle qui le portait.",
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
    const secret = cfg.secret;
    this.panel(
      cfg.name,
      "Liaison rompue",
      cfg.memory + (this.relics === cfg.foes.length ? "\n\n" + secret : ""),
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
                this.path.length === chapters.length
                  ? "Lire l’épilogue"
                  : "Chapitre suivant",
                () => {
                  this.cleanup();
                  if (this.path.length === chapters.length) this.ending();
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
      "Origin",
      "Explore avec le joystick ou les flèches. Récupère les fragments dorés avant chaque duel pour découvrir un secret. Au combat, utilise les boutons ou les touches 1 à 5. Trois timings parfaits ou contres activent Rupture, qui inflige 12 dégâts et te rend la main. Frappe dans la zone dorée. Esquive dans les 490 dernières millisecondes ou pare dans les 230 dernières. Chaque contre recharge 1 PA. Le retour à l’accueil reprend au début du chapitre.",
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
    this.hero = originHero();
    scene.add(this.hero.root);
    this.hero.root.visible = true;

    this.pos.set(0, 0, 11);
    this.velocity.set(0, 0, 0);
    this.face = Math.PI;
    this.stage =
      this.dash =
      this.dashCD =
      this.hintTime =
      this.swing =
      this.impact =
      this.relics =
        0;
    this.health = 100;
    this.mode(false);
    this.spawn();
    write("tide-name", level === 0 ? "Le Remblai" : chapters[level].name);
    get("tide-hud").classList.remove("hidden");
    get("touch-joystick-zone").classList.remove("hidden");
    this.sound.portalEnter();
    this.resume();
    this.frame(0.001, 0, 0);
  }
  private spawn() {
    if (this.enemy?.root.parent) {
      this.enemy.root.removeFromParent();
      releaseWorld(this.enemy.root);
    }
    const name = this.cfg.foes[this.stage];
    this.enemy = sentinel(this.world!.scene, this.path.length, name);
    this.enemy.root.position.set(0, 0, this.enemyZ);
    this.enemy.body.scale.setScalar(this.boss ? 1.32 : 0.84);
    const relic = this.world!.relic;
    relic.visible = true;
    relic.position.set(this.stage % 2 ? 2.45 : -2.45, 1, this.enemyZ + 4);
    this.startHP = Math.max(50, this.health);
  }
  private mode(battle: boolean) {
    get("tide-hud").classList.toggle("battle", battle);
    get("tide-hud").classList.remove("defending");
    write(
      "tide-name",
      battle
        ? this.cfg.foes[this.stage]
        : this.path.length
          ? this.cfg.name
          : "Le Remblai",
    );
    get("touch-joystick-zone").classList.toggle("hidden", battle);
  }
  private begin() {
    this.mode(true);
    this.world!.relic.visible = false;
    this.velocity.set(0, 0, 0);
    this.pos.set(0, 0, this.enemyZ + 3.45);
    this.hero.root.position.copy(this.pos);
    this.hero.root.rotation.y = Math.PI;
    this.world!.shade.position.set(0, 0.042, this.pos.z);
    this.face = Math.PI;
    this.dash = this.dashCD = this.sidestep = this.swing = this.impact = 0;
    this.enemy.root.position.set(0, 0, this.enemyZ);
    this.duel = new Duel(
      this.health,
      this.boss ? 16 + this.path.length * 3 + this.stage : 6 + this.path.length,
      this.boss,
      this.path.length,
      this.path[0] === 0 ? 1 : 0,
    );
    if (this.path[0] === 1) this.duel.ap++;
    this.sound.portalEnter();
  }
  private order(i: number) {
    const d = this.duel;
    if (!d || !this.playing) return;
    const before = d.phase;
    d.input(i);
    if (before === "choice" && d.phase === "aim") this.sound.uiClick();
    if (before === "defend" && d.phase === "feedback") {
      this.sound.weakChime();
      if (i === 1) this.swing = 0.38;
      else this.sidestep = 0.45;
    }
    if (before === "aim" && d.phase === "feedback") {
      this.sound.slash(true);
      this.swing = 0.38;
    }
  }
  private battle(dt: number) {
    const d = this.duel!,
      prior = d.phase;
    d.tick(dt);
    this.health = d.hp;
    if (prior === "aim" && d.phase === "feedback") {
      this.sound.slash(false);
      this.swing = 0.38;
    }
    if (prior === "defend" && d.phase === "feedback") {
      this.sound.hitPlayer();
      this.impact = 0.28;
    }
    if (d.phase === "lost") {
      this.panel(
        "Origin · Signal perdu",
        "Déconnexion",
        "Observe la jauge. Une esquive offre plus de temps. La parade renvoie 4 dégâts.",
        [
          [
            "Reprendre le duel",
            () => {
              this.health = this.startHP;
              this.begin();
              this.resume();
            },
          ],
        ],
      );
      return;
    }
    if (d.phase === "won") {
      this.sound.weakChime();
      this.duel = undefined;
      this.mode(false);
      this.stage++;
      this.health = Math.min(100, this.health + 15);
      if (this.life) this.spawn();
      else {
        this.enemy.root.visible = false;
        this.world!.portal.visible = true;
      }
      this.message("Liaison rompue");
      return;
    }
    const aim = d.phase === "aim",
      def = d.phase === "defend";
    get("tide-hud").classList.toggle("defending", def);
    const labels = aim
      ? ["Frapper au bon moment"]
      : def
        ? ["Esquive", "Parade"]
        : d.phase === "choice"
          ? [
              "Lame  +2 PA",
              "Genesis  −3",
              "Soin  −2",
              "Bouclier  −1",
              d.sync === 3
                ? "ALMA · Rupture + tour bonus"
                : "ALMA  " + d.sync + "/3",
            ]
          : [];
    get("duel-commands")
      .querySelectorAll("button")
      .forEach((b, i) => {
        b.hidden = !labels[i];
        b.disabled =
          (d.phase === "choice" &&
            (i === 4 ? d.sync < 3 : d.ap < [0, 3, 2, 1][i])) ||
          (def && d.locked);
        const label = labels[i] || "";
        if (b.textContent !== label) b.textContent = label;
      });
    const meter = get("duel-meter");
    meter.hidden = !def && !aim;
    meter.style.setProperty(
      "--start",
      aim ? "64%" : Math.max(0, 100 - 23 / d.duration) + "%",
    );
    meter.style.setProperty("--end", aim ? "86%" : "100%");
    meter.style.setProperty("--cursor", d.progress * 100 + "%");
    write(
      "tide-cue",
      aim
        ? "Frappe dans la zone or"
        : def
          ? d.locked
            ? "Trop tôt !"
            : d.remaining <= 0.23
              ? "Pare !"
              : d.remaining <= 0.49
                ? "Esquive !"
                : "Frappe " + (d.beat + 1) + "/" + d.strikes
          : d.phase === "feedback"
            ? d.note
            : "À toi · " + d.ap + " / 6 PA",
    );
    write("tide-status", d.hp + " PV · " + "Adversaire · " + d.life + " PV");
    this.sidestep = Math.max(0, this.sidestep - dt);
    this.hero.root.position.x =
      -Math.sin((Math.PI * this.sidestep) / 0.45) * 1.25;
    this.swing = Math.max(0, this.swing - dt);
    this.impact = Math.max(0, this.impact - dt);
    const arc = Math.sin((Math.PI * this.swing) / 0.38);
    this.hero.root.position.z = this.pos.z - arc * 2.35;
    this.hero.updateAnim(dt, this.time, 0, arc, def, false, 0, false);
    this.enemy.body.position.z = def
      ? -0.5 * d.progress
      : this.impact * 8 - arc * 0.32;
    this.enemy.body.rotation.x = def ? -0.35 * d.progress : 0;
    this.enemy.ring.visible = def;
    this.enemy.ring.scale.setScalar(1 + 2.45 * d.progress);
    this.enemy.ring.material.color.setHex(
      d.remaining <= 0.23 ? 0xffdc66 : 0xff4564,
    );
    const arm = this.enemy.anchorArm;
    const windup = def ? T.MathUtils.smoothstep(d.progress, 0, 0.66) : 0;
    const strike = def ? T.MathUtils.smoothstep(d.progress, 0.76, 1) : 0;
    if (this.enemy.animate) {
      this.enemy.body.position.y = 0;
      this.enemy.body.rotation.x = 0;
      this.enemy.body.position.z = def
        ? -0.22 * windup + 1.22 * strike
        : this.impact * 4 - arc * 0.32;
      this.enemy.animate(this.time, def ? d.progress : 0);
    }
    arm.rotation.x = T.MathUtils.damp(
      arm.rotation.x,
      -0.35 * windup + 1.96 * strike,
      24,
      dt,
    );
    this.camera.position.set(
      2.1 - arc * 0.48,
      2.4 - arc * 0.24,
      this.pos.z + 4.4,
    );
    if (this.enemy.animate && !arm.parent && this.camera.aspect > 1.2) {
      this.camera.position.set(3.55 - arc * 0.42, 1.66, this.pos.z + 3.1);
    } else if (arm.parent && this.camera.aspect > 1.2) {
      this.camera.position.set(4.3, 1.65, this.pos.z + 4.3);
    }
    this.camera.lookAt(0, arm.parent ? 1.98 : 1.22, this.pos.z - 1.6);
    this.world!.sky.position.copy(this.camera.position);
  }
  private message(text: string) {
    this.hint = text;
    this.hintTime = 0.72;
  }
  key(code: string, repeat: boolean) {
    if (!this.playing || repeat) return;
    if (code === "Escape") {
      this.pause();
      return;
    }
    if (this.duel) {
      if (/^Digit[1-5]$/.test(code)) this.order(Number(code.slice(-1)) - 1);
      else if (code === "KeyF" && this.duel.phase === "defend") this.order(1);
      else if (code === "KeyJ" || code === "Space") this.order(0);
    } else if (shortcuts[code]) this.act(shortcuts[code]);
  }
  private act(a: Action) {
    if (!this.playing || this.duel) return;
    if (a === "jump" && this.pos.y === 0 && !this.velocity.y) {
      this.velocity.y = 9;
      this.sound.uiClick();
    }
    if (a === "dash" && !this.dashCD) {
      this.dash = 0.24;
      this.dashCD = 0.82;
      this.sound.slash(false);
    }
  }
  frame(dt: number, x: number, z: number) {
    if (!this.world || !this.playing) return;
    this.time += dt;
    const cam = this.camera,
      aspect = innerWidth / innerHeight;
    if (cam.aspect !== aspect) {
      cam.aspect = aspect;
      cam.fov = aspect < 0.8 ? 68 : 54;
      cam.updateProjectionMatrix();
    }
    if (this.duel) {
      this.battle(dt);
      return;
    }
    for (const k of ["dash", "dashCD", "hintTime"] as const)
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
    if (speed > 0.14 && !this.dash) {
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
      this.message("Fragment · " + this.relics + "/" + this.cfg.foes.length);
    }
    if (this.life) {
      if (this.enemy.animate) this.enemy.animate(this.time, 0);
      else this.enemy.body.position.y = 0.1 + 0.09 * Math.sin(this.time * 3);
      if (p.z < this.enemyZ + 3.2) {
        this.begin();
        this.battle(0);
        return;
      }
    } else if (p.z <= -20 && Math.abs(p.x) < 2.8) {
      this.decide();
      return;
    }
    this.hero.root.position.copy(p);
    this.hero.root.rotation.y = this.face;
    this.hero.updateAnim(
      dt,
      this.time,
      speed,
      0,
      false,
      !!this.dash,
      0,
      p.y > 0.06,
    );
    if (!this.path.length) {
      const offset = cam.aspect > 1.25 ? 0.82 : 0;
      cam.position.set(p.x * 0.85 + offset, 2.15 + p.y * 0.24, p.z + 4.55);
      cam.lookAt(p.x * 0.85 + offset, 1.26 + p.y * 0.24, p.z - 2);
    } else {
      cam.position.set(p.x * 0.86, 4.85 + p.y * 0.16, p.z + 6.6);
      cam.lookAt(p.x * 0.86, 1.12 + p.y * 0.18, p.z - 2.1);
    }
    this.world.sky.position.copy(cam.position);
    this.world.dust.position.y = Math.sin(this.time * 0.72) * 0.44;
    write(
      "tide-cue",
      this.hintTime
        ? this.hint
        : !this.life
          ? "Rejoins le portail ↑"
          : relic.visible && Math.abs(p.z - relic.position.z) < 2.8
            ? relic.position.x < p.x
              ? "← Fragment"
              : "Fragment →"
            : this.path.length
              ? "Avance ↑"
              : "",
    );
    write(
      "tide-status",
      this.health +
        " PV · " +
        (this.path.length
          ? this.stage + "/" + this.cfg.foes.length
          : "Rejoindre la jetée") +
        " · " +
        (this.cfg.foes[this.stage] || "Zone libérée"),
    );
    get("tide-dash").classList.toggle("spent", !!this.dashCD);
  }
  render(renderer: T.WebGLRenderer) {
    if (this.world && this.playing)
      renderer.render(this.world.scene, this.camera);
  }
}
