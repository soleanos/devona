import "@angular/compiler";
import {
  Component,
  provideZonelessChangeDetection,
  signal,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import Phaser from "phaser";
import { heroes, chapters, fresh, intent, attack, Run } from "./game/engine.js";

class Sparks extends Phaser.Scene {
  create() {
    const g = this.add.graphics();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      v: Math.random() + 0.3,
    }));
    this.events.on("update", (_: number, dt: number) => {
      g.clear();
      for (const p of particles) {
        p.y = (1 + p.y - (dt * p.v) / 18000) % 1;
        g.fillStyle(0x9bfff4, 0.5).fillRect(
          p.x * this.scale.width,
          p.y * this.scale.height,
          p.v * 4,
          p.v * 3,
        );
      }
    });
    window.addEventListener("strike", () => {
      this.cameras.main.flash(130, 90, 255, 225);
      this.cameras.main.shake(120, 0.005);
      for (let i = 0; i < 26; i++) {
        const a = this.add.rectangle(
          this.scale.width * 0.5,
          this.scale.height * 0.36,
          4,
          36,
          i % 2 ? 0xff6544 : 0x50ffdf,
        );
        const angle = (Math.PI * 2 * i) / 26;
        a.rotation = angle + Math.PI / 2;
        this.tweens.add({
          targets: a,
          x: a.x + Math.cos(angle) * 280,
          y: a.y + Math.sin(angle) * 220,
          alpha: 0,
          duration: 450,
          onComplete: () => a.destroy(),
        });
      }
    });
  }
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
  new Phaser.Game({
    type: Phaser.CANVAS,
    transparent: true,
    parent: "fx",
    scale: { mode: Phaser.Scale.RESIZE },
    scene: Sparks,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    banner: false,
    fps: { target: 30, forceSetTimeOut: true },
  });
const key = "devona.v1";
@Component({
  selector: "devona-root",
  standalone: true,
  templateUrl: "./game.html",
})
class App {
  hasVideo = VIDEO_FLAGS;
  heroes = heroes;
  chapters = chapters;
  r = fresh(0);
  page = "title";
  saved = false;
  offline = false;
  selected = 0;
  slide = 0;
  hint = "";
  notes = false;
  video = false;
  noVideo = signal(false);
  music = new Audio();
  sound = true;
  track = "";
  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "null");
      if (
        data &&
        heroes[data.hero] &&
        chapters[data.day] &&
        ["intro", "hub", "fight", "won", "end"].includes(data.stage) &&
        Number.isInteger(data.step) &&
        data.step >= 0 &&
        data.step <= 3
      ) {
        this.r = data;
        this.saved = true;
      }
    } catch {
      this.offline = true;
    }
    this.music.loop = true;
    this.music.volume = 0.32;
    document.addEventListener("visibilitychange", () =>
      document.hidden ? this.music.pause() : this.sync(),
    );
  }
  get c() {
    return chapters[this.r.day];
  }
  get hero() {
    return heroes[this.r.hero];
  }
  get move() {
    return intent(this.r);
  }
  get scene() {
    return (
      {
        title: 0,
        choose: 0,
        hub: 0,
        intro: 1,
        learn: 1,
        lab: 1,
        friend: 2,
        fight: 3,
        won: 2,
        end: 0,
      } as Record<string, number>
    )[this.page];
  }
  sync() {
    const t = this.page === "fight" ? "faille" : "campus";
    if (t !== this.track) {
      this.music.src = "assets/audio/" + t + ".mp3";
      this.track = t;
    }
    if (this.sound && !this.video) this.music.play().catch(() => {});
    else this.music.pause();
  }
  go(page: string) {
    this.page = page;
    this.hint = "";
    this.slide = 0;
    this.notes = false;
    this.video = false;
    this.noVideo.set(false);
    this.sync();
    window.scrollTo(0, 0);
  }
  save() {
    this.saved = true;
    try {
      localStorage.setItem(key, JSON.stringify(this.r));
    } catch {
      this.offline = true;
    }
  }
  checkpoint(stage: Run["stage"]) {
    this.r.stage = stage;
    this.save();
    this.go(stage);
  }
  start() {
    this.r = fresh(this.selected);
    this.checkpoint("intro");
  }
  learn() {
    if (this.slide < 3) {
      this.slide++;
      return;
    }
    this.r.lesson = true;
    this.save();
    this.go(this.r.step === 3 ? "hub" : "lab");
  }
  answer(i: number) {
    const step = this.c.steps[this.r.step];
    if (i !== step[2]) {
      this.hint = step[3];
      return;
    }
    this.hint = "";
    this.r.step++;
    this.save();
  }
  hit(i: number) {
    this.r = attack(this.r, i);
    window.dispatchEvent(new Event("strike"));
    this.save();
    if (this.r.stage === "won") this.go("won");
  }
  retry() {
    const { hero, day, bond } = this.r;
    this.r = { ...fresh(hero, day), step: 3, lesson: true, bond };
    this.checkpoint("fight");
  }
  next() {
    if (this.r.day === 0) {
      this.r = fresh(this.r.hero, 1);
      this.checkpoint("intro");
    } else this.checkpoint("end");
  }
}
bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
declare const VIDEO_FLAGS: boolean[];
