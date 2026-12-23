const MELODY: { f: number; d: number }[] = [
  { f: 523.25, d: 1 },
  { f: 587.33, d: 1 },
  { f: 659.25, d: 1 },
  { f: 783.99, d: 1 },
  { f: 659.25, d: 1 },
  { f: 587.33, d: 1 },
  { f: 523.25, d: 2 },
  { f: 392.0, d: 1 },
  { f: 440.0, d: 1 },
  { f: 523.25, d: 2 },
  { f: 493.88, d: 1 },
  { f: 440.0, d: 1 },
  { f: 392.0, d: 2 },
  { f: 349.23, d: 1 },
  { f: 392.0, d: 1 },
  { f: 523.25, d: 2 },
];

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  musicOn = true;
  sfxOn = true;
  private next = 0;
  private cursor = 0;
  private started = false;

  unlock(): void {
    try {
      if (!this.ctx) {
        const ctx = new AudioContext();
        this.ctx = ctx;
        this.master = ctx.createGain();
        this.musicBus = ctx.createGain();
        this.sfxBus = ctx.createGain();
        this.musicBus.gain.value = 0.9;
        this.sfxBus.gain.value = 1;
        this.master.gain.value = 1;
        this.musicBus.connect(this.master);
        this.sfxBus.connect(this.master);
        this.master.connect(ctx.destination);
        this.next = ctx.currentTime + 0.05;
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
      this.started = true;
    } catch {
      this.started = false;
    }
  }

  setMusic(on: boolean): void {
    this.musicOn = on;
    if (!this.musicBus || !this.ctx) return;
    if (on) this.next = this.ctx.currentTime + 0.05;
    this.musicBus.gain.setTargetAtTime(on ? 0.9 : 0.0001, this.ctx.currentTime, 0.05);
  }

  setSfx(on: boolean): void {
    this.sfxOn = on;
    if (!this.sfxBus || !this.ctx) return;
    this.sfxBus.gain.setTargetAtTime(on ? 1 : 0.0001, this.ctx.currentTime, 0.03);
  }

  update(): void {
    if (!this.ctx || !this.musicBus || !this.started || !this.musicOn) return;
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime;
    const beat = 0.36;
    let guard = 0;
    while (this.next < this.ctx.currentTime + 0.25 && guard++ < 8) {
      const note = MELODY[this.cursor % MELODY.length]!;
      this.voice(note.f, 0.22 * note.d, "sine", 0.045, this.next, this.musicBus);
      this.voice(note.f / 2, 0.28 * note.d, "triangle", 0.03, this.next, this.musicBus);
      this.cursor++;
      this.next += beat * note.d;
    }
  }

  private voice(
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    when: number,
    bus: GainNode,
  ): void {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g);
    g.connect(bus);
    o.start(when);
    o.stop(when + dur + 0.02);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  }

  private blip(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0): void {
    if (!this.ctx || !this.sfxBus || !this.sfxOn) return;
    this.voice(freq, dur, type, gain, this.ctx.currentTime + delay, this.sfxBus);
  }

  click(): void {
    this.blip(520, 0.04, "square", 0.03);
  }

  pickup(): void {
    this.blip(660, 0.08, "sine", 0.06);
    this.blip(880, 0.12, "sine", 0.05, 0.07);
  }

  gold(): void {
    this.blip(784, 0.08, "triangle", 0.06);
    this.blip(988, 0.08, "triangle", 0.05, 0.07);
    this.blip(1318, 0.14, "sine", 0.05, 0.14);
  }

  crystal(): void {
    this.blip(1046, 0.1, "sine", 0.04);
    this.blip(1568, 0.16, "sine", 0.04, 0.08);
  }

  find(kind: "common" | "rare" | "legendary"): void {
    if (kind === "legendary") {
      this.blip(880, 0.08, "triangle", 0.07);
      this.blip(1174, 0.1, "triangle", 0.06, 0.08);
      this.blip(1568, 0.2, "sine", 0.07, 0.16);
      return;
    }
    if (kind === "rare") {
      this.blip(698, 0.09, "sine", 0.06);
      this.blip(1046, 0.16, "sine", 0.05, 0.09);
      return;
    }
    this.blip(494, 0.07, "triangle", 0.05);
    this.blip(659, 0.12, "triangle", 0.045, 0.08);
  }

  win(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.blip(f, 0.2, "triangle", 0.06, i * 0.12));
  }

  gate(): void {
    this.blip(196, 0.28, "sine", 0.05);
    this.blip(392, 0.22, "triangle", 0.04, 0.06);
  }

  step(): void {
    this.blip(180 + Math.random() * 40, 0.03, "triangle", 0.015);
  }

  magic(): void {
    this.blip(523, 0.12, "sine", 0.05);
    this.blip(659, 0.14, "sine", 0.045, 0.08);
    this.blip(784, 0.18, "triangle", 0.04, 0.16);
    this.blip(1046, 0.28, "sine", 0.035, 0.26);
  }

  kindChime(): void {
    this.blip(698, 0.1, "sine", 0.05);
    this.blip(880, 0.14, "sine", 0.045, 0.09);
    this.blip(1174, 0.2, "triangle", 0.04, 0.18);
  }

  omen(): void {
    this.blip(196, 0.35, "sawtooth", 0.03);
    this.blip(146, 0.5, "sine", 0.04, 0.12);
    this.blip(98, 0.6, "triangle", 0.035, 0.28);
  }
}
