import { Practice, dt, defaults, type Signal, type Input } from "./sim.ts";

// Play the same moves as a player. No forced damage, flags or scripted victories.
export const examples = [
  {
    attack: 0,
    title: "大居合",
    steps: [
      [2.31, "slash"],
      [1.92, "sheathe"],
      [0.112, "spirit"],
    ],
  },
  {
    attack: 1,
    title: "見切接大迴旋",
    steps: [
      [0.78, "poke"],
      [0.231, "foresight"],
      [-0.504, "spirit"],
    ],
  },
  {
    attack: 5,
    title: "二連居合",
    steps: [
      [1.98, "slash"],
      [1.64, "sheathe"],
      [0.092, "spirit"],
      [-0.418, "sheathe"],
      [-1.636, "spirit"],
    ],
  },
] as const;
export class Exhibition {
  sim: Practice;
  phase = 0;
  action = 0;
  score = 0;
  lastInput: Input | null = null;
  lastEdge = -1;
  constructor(signal: Signal) {
    this.sim = new Practice({ ...defaults, attack: 0 }, (event, n) => {
      if (event === "result" && this.sim.result?.success) this.score++;
      signal(event, n);
    });
  }
  get piece() {
    return examples[this.phase];
  }
  get speed() {
    const s = this.sim;
    return s.left < 0.37 && s.left > -0.27 ? 0.43 : 1;
  }
  step() {
    const s = this.sim,
      current = this.piece.steps[this.action];
    const left = s.left - (s.second ? 1.76 : 0);
    if (current && left <= current[0]) {
      this.lastInput = current[1];
      s.input(current[1]);
      this.lastEdge = s.clock;
      this.action++;
    }
    s.cfg.attack = examples[this.phase + 1]?.attack ?? 0;
    const before = s.sequence;
    s.step();
    if (s.sequence !== before) {
      this.phase++;
      this.action = 0;
      this.lastInput = null;
      if (this.phase >= examples.length) return false;
      s.cfg.mode = this.phase === 1 ? 1 : 0;
      if (this.phase === 2) s.set("ready");
    }
    return true;
  }
}

// Only the last contact is available. Store simulation samples rather than pixels.
// Attempts and results are immutable after construction.
export class Film {
  history: Practice[] = [];
  clip: Practice[] = [];
  end = -1;
  tick = 0;
  reset() {
    this.history = [];
    this.clip = [];
    this.end = -1;
    this.tick = 0;
  }
  sample(s: Practice) {
    if (s.clock === this.tick) return;
    this.tick = s.clock;
    const frame = Object.assign(Object.create(Practice.prototype), s, {
      cfg: { ...s.cfg },
      emit: () => {},
    });
    this.history.push(frame);
    if (this.history.length > 210) this.history.shift();
    const prior = this.history.at(-2);
    if (s.resolved && !prior?.resolved) {
      this.clip = this.history.slice();
      this.end = s.clock + (s.hasFollowUp ? 0.7 / s.level.rate : 0.86);
    } else if (s.resolved && this.end >= s.clock) this.clip.push(frame);
  }
  at(seconds: number) {
    return this.clip[Math.min(this.clip.length - 1, Math.floor(seconds / dt))];
  }
  get available() {
    return !!this.clip.at(-1)?.finished && this.tick >= this.end - 0.18;
  }
  get duration() {
    return this.clip.length * dt;
  }
}
