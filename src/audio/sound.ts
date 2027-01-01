export type JukeboxMode = "auto" | "campus" | "faille" | "lofi" | "cyber";

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private music = new Audio();
  private currentTrack = "";
  public jukeboxMode: JukeboxMode = "auto";
  private synthTimer: number | null = null;
  private synthStep = 0;
  public muted = false;

  constructor() {
    this.music.loop = true;
    this.music.volume = 0.28;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.music.pause();
        this.stopSynthLoop();
      } else if (!this.muted) {
        this.resumeActiveAudio();
      }
    });
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private stopSynthLoop() {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  private startSynthLoop(style: "lofi" | "cyber") {
    this.stopSynthLoop();
    this.music.pause();
    const tempoMs = style === "lofi" ? 460 : 210;
    const lofiChords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
    ];
    const cyberBass = [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98];

    this.synthTimer = window.setInterval(() => {
      if (this.muted || document.hidden) return;
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (style === "lofi") {
        if (this.synthStep % 2 === 0) {
          const chord = lofiChords[(this.synthStep / 2) % lofiChords.length];
          chord.forEach((freq) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, now);
            g.gain.setValueAtTime(0.018, now);
            g.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
            osc.connect(g).connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.88);
          });
        }
      } else {
        const freq = cyberBass[this.synthStep % cyberBass.length];
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.032, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
        if (this.synthStep % 4 === 0) {
          const lead = ctx.createOscillator();
          const lg = ctx.createGain();
          lead.type = "sine";
          lead.frequency.setValueAtTime(freq * 4, now);
          lg.gain.setValueAtTime(0.025, now);
          lg.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          lead.connect(lg).connect(ctx.destination);
          lead.start(now);
          lead.stop(now + 0.34);
        }
      }
      this.synthStep++;
    }, tempoMs);
  }

  private resumeActiveAudio() {
    if (this.jukeboxMode === "lofi" || this.jukeboxMode === "cyber") {
      this.startSynthLoop(this.jukeboxMode);
    } else if (this.currentTrack) {
      this.music.play().catch(() => {});
    }
  }

  public setJukeboxMode(mode: JukeboxMode) {
    this.jukeboxMode = mode;
    if (mode === "lofi" || mode === "cyber") {
      if (!this.muted) this.startSynthLoop(mode);
      return;
    }
    this.stopSynthLoop();
    const target =
      mode === "auto" ? (this.currentTrack || "campus") : mode;
    if (this.currentTrack !== target) {
      this.currentTrack = target;
      this.music.src = `assets/audio/${target}.mp3`;
    }
    if (!this.muted) {
      this.music.play().catch(() => {});
    }
  }

  public unlock() {
    this.ensureCtx();
    if (!this.muted) {
      this.resumeActiveAudio();
    }
  }

  public playTrack(track: "campus" | "faille") {
    if (this.jukeboxMode !== "auto") return;
    this.stopSynthLoop();
    if (this.currentTrack !== track) {
      this.currentTrack = track;
      this.music.src = `assets/audio/${track}.mp3`;
    }
    if (!this.muted) {
      this.music.play().catch(() => {});
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.music.pause();
      this.stopSynthLoop();
    } else {
      this.resumeActiveAudio();
    }
    return this.muted;
  }

  public levelUpFanfare() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  public cameraShutter() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.055);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public uiClick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public terminalSync() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }

  public slash(weak: boolean) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(weak ? 760 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.19);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);

    if (weak) this.weakChime();
  }

  public arrowVolley(weak: boolean) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    for (let i = 0; i < 3; i++) {
      const now = ctx.currentTime + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1200 + i * 180, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.14);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }
    if (weak) setTimeout(() => this.weakChime(), 120);
  }

  public shockwave(weak: boolean) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.42);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
    if (weak) setTimeout(() => this.weakChime(), 100);
  }

  public weakChime() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    [784, 1046.5, 1318.5].forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public ruptureBoom() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bass = ctx.createOscillator();
    const bgain = ctx.createGain();
    bass.type = "sawtooth";
    bass.frequency.setValueAtTime(140, now);
    bass.frequency.exponentialRampToValueAtTime(28, now + 0.75);
    bgain.gain.setValueAtTime(0.24, now);
    bgain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    bass.connect(bgain).connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.82);

    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((freq, i) => {
      const t = now + 0.08 + i * 0.05;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public hitPlayer() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public portalEnter() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.55);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.62);
  }
}
