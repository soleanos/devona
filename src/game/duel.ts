export type Phase = "choice" | "aim" | "defend" | "feedback" | "won" | "lost";
export class Duel {
  phase: Phase = "choice";
  sync = 0;
  ap = 2;
  remaining = 0;
  duration = 1;
  beat = 0;
  turn = 0;
  command = 0;
  note = "";
  shield = false;
  private next: Phase = "choice";
  private blocked = false;
  hp: number;
  life: number;
  boss: boolean;
  level: number;
  bonus: number;
  constructor(
    hp: number,
    life: number,
    boss: boolean,
    level: number,
    bonus = 0,
  ) {
    this.hp = hp;
    this.life = life;
    this.boss = boss;
    this.level = level;
    this.bonus = bonus;
  }
  get progress() {
    return Math.min(1, 1 - this.remaining / this.duration);
  }
  get strikes() {
    return this.boss
      ? 2 + (this.level === 5 && this.turn % 2 === 0 ? 1 : 0)
      : 1;
  }
  private timer(phase: Phase, seconds: number) {
    this.phase = phase;
    this.remaining = this.duration = seconds;
  }
  private feedback(note: string, next: Phase) {
    this.note = note;
    this.next = this.hp <= 0 ? "lost" : this.life <= 0 ? "won" : next;
    this.timer("feedback", 0.62);
  }
  private incoming() {
    this.blocked = false;
    this.timer(
      "defend",
      [1.45, 1.05, 1.7, 0.98, 1.28, 1.16][this.level] *
        (this.beat % 2 ? 0.77 : 1),
    );
  }
  private attack(perfect: boolean) {
    const damage =
      [3, 8, 2, 5, 12][this.command] + (perfect ? 3 : 0) + this.bonus;
    if (perfect) this.sync = Math.min(3, this.sync + 1);
    this.life = Math.max(0, this.life - damage);
    this.beat = 0;
    this.turn++;
    this.feedback(
      (perfect ? "Parfait ! " : "") + "−" + damage + " PV",
      this.command === 4 ? "choice" : "defend",
    );
  }
  input(i: number) {
    if (this.phase === "choice") {
      if (i < 0 || i > 4 || !Number.isInteger(i)) return;
      if (i === 4) {
        if (this.sync < 3) return;
        this.sync = 0;
      }
      const cost = [0, 3, 2, 1, 0][i];
      if (this.ap < cost) return;
      this.command = i;
      this.ap = Math.min(6, this.ap - cost + (i === 0 ? 2 : 0));
      if (i === 2) this.hp = Math.min(100, this.hp + 24);
      this.shield = i === 3;
      this.timer("aim", 1.24);
    } else if (this.phase === "aim") {
      this.attack(this.progress >= 0.64 && this.progress <= 0.86);
    } else if (
      this.phase === "defend" &&
      !this.blocked &&
      (i === 0 || i === 1)
    ) {
      const parry = i === 1;
      if (this.remaining > (parry ? 0.23 : 0.49)) {
        this.blocked = true;
        return;
      }
      this.beat++;
      if (parry) {
        this.sync = Math.min(3, this.sync + 1);
        this.life = Math.max(0, this.life - 4);
        this.ap = Math.min(6, this.ap + 1);
      }
      this.feedback(
        parry ? "Contre ! −4 PV · +1 PA" : "Esquive !",
        this.beat < this.strikes ? "defend" : "choice",
      );
    }
  }
  get locked() {
    return this.blocked;
  }
  tick(dt: number) {
    if (["choice", "won", "lost"].includes(this.phase)) return;
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining > 0) return;
    if (this.phase === "feedback") {
      if (this.next === "defend") this.incoming();
      else this.phase = this.next;
    } else if (this.phase === "aim") this.attack(false);
    else {
      const loss = this.shield ? 5 : this.boss ? 15 : 11;
      this.hp = Math.max(0, this.hp - loss);
      this.beat++;
      this.feedback(
        "Touché · −" + loss + " PV",
        this.beat < this.strikes ? "defend" : "choice",
      );
    }
  }
}
