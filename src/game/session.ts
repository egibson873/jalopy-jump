import { Track } from './track';
import { EndlessGenerator } from './generator';
import { Landing, WHEEL_R } from './physics';
import { Racer } from './racer';
import { AIDriver, predictLanding } from './ai';
import { FX } from './fx';
import { physStats, Ratings } from '../data/stats';
import type { CarLook } from '../data/cars';
import type { EffectDef } from '../data/effects';
import type { Goal } from '../data/challenges';
import type { PowerId } from '../data/powerups';
import { mulberry32 } from '../core/rng';

export type Mode = 'level' | 'endless' | 'race' | 'challenge' | 'chase' | 'demo';
export const PX_PER_M = 50;
const STEP = 1 / 240;

export interface Sfx {
  coin(): void; flip(n: number): void; crash(): void; beep(): void; go(): void; finish(): void;
  boost(): void; perfect(): void; power(): void; chomp(): void;
  engine(gas: boolean, speed: number, air: boolean): void;
}
const noSfx: Sfx = { coin() {}, flip() {}, crash() {}, beep() {}, go() {}, finish() {}, boost() {}, perfect() {}, power() {}, chomp() {}, engine() {} };

export interface DriverSpec { name: string; look: CarLook; ratings: Ratings; effect: EffectDef; skill?: number }
export interface SessionOpts {
  mode: Mode;
  track: Track;
  endless?: EndlessGenerator;
  player: DriverSpec & { autopilot?: boolean };
  opponents?: DriverSpec[];
  goal?: Goal;
  seed?: number;
  /** A hungry monster hunts the player (chase mode and some challenges). */
  chase?: boolean;
}

export interface Monster { x: number; y: number; speed: number; stun: number; bite: number }

export interface RunStats { picked: number; coins: number; flipCoins: number; perfects: number; streak: number; bestStreak: number; flips: number; bestJump: number; maxAir: number; trick: number; distance: number; time: number }
export interface Standing { name: string; color: string; place: number; finished: boolean; time: number; isPlayer: boolean }
export type Outcome = 'finish' | 'crash' | 'fall' | 'lava' | 'caught' | 'goal' | 'fail';
export interface RunResult { mode: Mode; outcome: Outcome; stats: RunStats; score: number; place?: number; standings?: Standing[]; failReason?: string; totalCoins: number }

const freshStats = (): RunStats => ({ picked: 0, coins: 0, flipCoins: 0, perfects: 0, streak: 0, bestStreak: 0, flips: 0, bestJump: 0, maxAir: 0, trick: 0, distance: 0, time: 0 });

export class Session {
  racers: Racer[] = [];
  player: Racer;
  fx = new FX();
  phase: 'countdown' | 'run' | 'over' = 'countdown';
  countdown: number;
  time = 0;
  run = freshStats();
  attempts = 1;
  banner: { text: string; t: number; color: string; sub?: string } | null = null;
  cam = { x: 0, y: 0, view: 900 };
  input = false;
  paused = false;
  result: RunResult | null = null;
  /** Power-ups switched on for this run. */
  powers = new Set<PowerId>();
  monster: Monster | null = null;
  sfx: Sfx = noSfx;
  onEnd: ((r: RunResult) => void) | null = null;
  /** Called when coins should be banked mid-session (level auto-restart). */
  onBank: ((coins: number) => void) | null = null;

  private acc = 0;
  private restartTimer = 0;
  private endTimer = 0;
  private pendingEnd: { outcome: Outcome; reason?: string } | null = null;
  private finishCount = 0;
  private startX: number;

  constructor(public opts: SessionOpts) {
    const t = opts.track;
    opts.endless?.ensure(0);
    this.startX = t.startX;
    const y0 = this.spawnY(this.startX);
    const rng = mulberry32(opts.seed ?? 7);
    const p = opts.player;
    this.player = new Racer(p.name, p.look, physStats(p.ratings), p.effect, true, this.startX, y0,
      p.autopilot ? new AIDriver(0.85, rng, true) : null);
    this.racers.push(this.player);
    for (const o of opts.opponents ?? []) {
      this.racers.push(new Racer(o.name, o.look, physStats(o.ratings), o.effect, false, this.startX, y0, new AIDriver(o.skill ?? 0.7, rng, true)));
    }
    this.countdown = opts.mode === 'race' ? 3.4 : opts.mode === 'demo' ? 0 : 1.2;
    if (this.countdown <= 0) this.phase = 'run';
    if (opts.chase) this.monster = { x: this.startX - 900, y: y0 - 150, speed: 0, stun: 0, bite: 0 };
    this.cam.x = this.player.body.cx + 200;
    this.cam.y = this.player.body.cy - 80;
  }

  get mode() { return this.opts.mode; }
  get track() { return this.opts.track; }
  get score() { return Math.floor(this.run.distance) + this.run.trick; }

  private spawnY(x: number) {
    return (this.track.surfaceY(x) ?? 0) - WHEEL_R - 1;
  }

  update(frameDt: number) {
    if (this.paused) return;
    const dt = Math.min(frameDt, 0.05);
    this.acc += dt;
    let n = 0;
    while (this.acc >= STEP && n < 20) { this.tick(STEP); this.acc -= STEP; n++; }
    if (n >= 20) this.acc = 0;

    for (const rc of this.racers) if (rc.respawn <= 0) this.fx.emit(rc, dt);
    this.fx.update(dt);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > 1.8) this.banner = null; }
    this.updateCamera(dt);
    const b = this.player.body;
    this.sfx.engine(this.player.gas && this.phase === 'run', Math.hypot(b.vx, b.vy), b.airborne);
  }

  private updateCamera(dt: number) {
    const b = this.player.body;
    const tx = b.cx + Math.max(-100, Math.min(320, b.vx * 0.32));
    const ty = b.cy - 70 + Math.max(-60, Math.min(160, b.vy * 0.12));
    const k = Math.min(1, dt * 5);
    this.cam.x += (tx - this.cam.x) * k;
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 4);
    const speed = Math.hypot(b.vx, b.vy);
    const view = 860 + Math.min(380, speed * 0.28) + (b.airborne ? 120 : 0);
    this.cam.view += (view - this.cam.view) * Math.min(1, dt * 1.5);
  }

  private say(text: string, color = '#fff', sub?: string) { this.banner = { text, t: 0, color, sub }; }

  private tick(dt: number) {
    if (this.phase === 'countdown') {
      const prev = Math.ceil(this.countdown);
      this.countdown -= dt;
      const now = Math.ceil(this.countdown);
      if (now !== prev && now > 0 && this.mode === 'race') this.sfx.beep();
      if (this.countdown <= 0) { this.phase = 'run'; this.sfx.go(); this.say('GO!', '#ffd60a'); }
    } else if (this.phase === 'run') {
      this.time += dt;
      this.run.time = this.time;
    }
    const running = this.phase !== 'countdown';
    for (const rc of this.racers) this.tickRacer(rc, dt, running);
    this.opts.endless?.ensure(this.player.body.cx);
    this.tickMonster(dt);

    if (this.restartTimer > 0) { this.restartTimer -= dt; if (this.restartTimer <= 0) this.restartLevel(); }
    if (this.pendingEnd) { this.endTimer -= dt; if (this.endTimer <= 0) { const e = this.pendingEnd; this.pendingEnd = null; this.end(e.outcome, e.reason); } }
  }

  /** Tap a power-up button. Returns false if it can't be used right now (so it isn't spent). */
  usePower(id: PowerId): boolean {
    const b = this.player.body;
    if (this.phase === 'over' || this.paused || this.pendingEnd || this.player.dead || this.player.respawn > 0) return false;
    if (id === 'rocket') {
      if (this.phase !== 'run') return false;
      b.addBoost(2.6, 0.45);
      this.sfx.boost();
      this.fx.popup('ROCKET BOOST!', b.cx, b.cy - 90, '#ff9e00', 44);
      return true;
    }
    if (this.powers.has(id)) return false;
    this.powers.add(id);
    if (id === 'nitro') b.boostScale = 2;
    this.sfx.power();
    return true;
  }

  private tickMonster(dt: number) {
    const m = this.monster, p = this.player, b = p.body;
    if (!m) return;
    m.bite += dt * (m.stun > 0 ? 3 : 8);
    if (this.phase === 'run' && !p.dead && p.respawn <= 0 && !this.pendingEnd) {
      // Speeds up the whole time; flips and perfect landings slow it down for a moment.
      m.speed = Math.min(1250, 410 + this.time * 8) * (m.stun > 0 ? 0.35 : 1);
      m.stun = Math.max(0, m.stun - dt);
      m.x = Math.max(m.x + m.speed * dt, b.cx - 1300);
      if (m.x > b.cx - 45) {
        if (this.powers.delete('shield')) {
          m.x = b.cx - 1100; m.stun = 2;
          b.addBoost(2, 0.4);
          this.sfx.power();
          this.say('SHIELD SAVED YOU!', '#c8a6ff');
        } else {
          p.dead = true;
          this.sfx.chomp();
          this.fx.burst(b.cx, b.cy, 30, 'puff', ['#7b2cbf', '#555', '#333'], 320);
          this.say('CHOMP!', '#ff6b6b', 'The monster got you!');
          this.endSoon('caught', 1.4);
        }
      }
    }
    const gy = this.track.surfaceY(m.x - 60);
    const ty = (gy ?? b.cy) - 150;
    m.y += (ty - m.y) * Math.min(1, dt * 5);
  }

  private tickRacer(rc: Racer, dt: number, running: boolean) {
    const b = rc.body;
    if (rc.respawn > 0) {
      rc.respawn -= dt;
      if (rc.respawn <= 0) this.respawn(rc);
      return;
    }
    let gas = false;
    const canDrive = running && !rc.dead && !(rc.finished && this.mode !== 'demo') && !(rc.isPlayer && this.phase === 'over');
    if (canDrive) gas = rc.ai ? rc.ai.decide(dt, b, rc.stats, this.track) : this.input;
    rc.gas = gas;
    if (rc.isPlayer) b.assist = this.powers.has('gyro') && b.airborne && !gas ? predictLanding(b, this.track).slope : null;
    const ev = b.step(dt, gas, rc.stats, this.track);
    if (rc.dead) return;

    if (ev.landed && !ev.landed.bad && !ev.crashed) this.onLand(rc, ev.landed);
    if (ev.perfect) this.onPerfect(rc);
    if (ev.crashed) { this.onCrash(rc, ev.landed?.bad ? 'upside' : 'crash'); return; }
    const lava = this.track.lavaY(b.cx);
    if (lava !== null && b.cy + 12 > lava) {
      this.fx.burst(b.cx, lava, rc.isPlayer ? 40 : 14, 'flame', ['#ffd166', '#ff7b00', '#ff3c00'], 520);
      this.onCrash(rc, 'lava');
      return;
    }
    if (b.cy > this.track.deathY(b.cx)) { this.onCrash(rc, 'fall'); return; }

    if (b.contact[0] && b.contact[1]) {
      rc.safeTimer += dt;
      if (rc.safeTimer > 0.4) { rc.safeTimer = 0; rc.lastSafe.x = b.axleX; }
    }
    if (b.cx > rc.maxX) rc.maxX = b.cx;

    const fx = this.track.finishX;
    if (fx !== null && !rc.finished && b.cx >= fx && this.phase === 'run') {
      rc.finished = true;
      rc.finishTime = this.time;
      rc.finishOrder = ++this.finishCount;
      if (rc.isPlayer) this.onPlayerFinish();
    }

    if (rc.isPlayer && this.phase !== 'over') {
      this.run.distance = Math.max(0, (rc.maxX - this.startX) / PX_PER_M);
      this.collectCoins(rc);
      if (this.mode === 'challenge' && this.checkGoal()) this.endSoon('goal', 0.6);
    }
  }

  private collectCoins(rc: Racer) {
    const b = rc.body;
    const cx = b.cx, cy = b.cy;
    const magnet = this.powers.has('magnet');
    const reach = magnet ? 300 : 60;
    for (const c of this.track.coins) {
      if (c.taken || Math.abs(c.x - cx) > reach) continue;
      if (magnet) {
        const dx = cx - c.x, dy = cy - c.y, d = Math.hypot(dx, dy) || 1;
        if (d < reach) { const pull = Math.min(d, (1500 + Math.hypot(b.vx, b.vy)) * STEP); c.x += (dx / d) * pull; c.y += (dy / d) * pull; }
      }
      if ((c.x - cx) ** 2 + (c.y - cy) ** 2 < 55 * 55) {
        c.taken = true;
        this.run.picked++;
        this.run.coins += this.powers.has('double') ? 2 : 1;
        this.sfx.coin();
        this.fx.burst(c.x, c.y, 6, 'spark', ['#ffd60a', '#fff3b0'], 160);
      }
    }
  }

  private onLand(rc: Racer, l: Landing) {
    if (!rc.isPlayer || this.phase === 'over') return;
    const b = rc.body;
    if (l.air > 0.4) this.landStreak = this.run.streak; // a perfect landing right after this continues the streak
    if (l.air > 0.4) this.run.streak = 0;
    if (l.flips > 0) {
      const pts = 250 * l.flips * l.flips;
      const bonus = 5 * l.flips * (l.flips + 1); // 10, 30, 60, 100...
      this.run.trick += pts;
      this.run.flips += l.flips;
      this.run.coins += bonus;
      this.run.flipCoins += bonus;
      if (this.monster) this.monster.stun = Math.max(this.monster.stun, 0.8 + 0.5 * l.flips);
      this.run.bestJump = Math.max(this.run.bestJump, l.flips);
      const dir = l.rot < 0 ? 'BACKFLIP' : 'FRONTFLIP';
      const name = l.flips === 1 ? `${dir}!` : l.flips === 2 ? `DOUBLE ${dir}!` : l.flips === 3 ? `TRIPLE ${dir}!` : `${l.flips}x ${dir}!`;
      this.fx.popup(name, b.cx, b.cy - 90, '#ffd60a', 40 + l.flips * 6);
      this.fx.popup(`+${pts}  +${bonus} coins`, b.cx, b.cy - 50, '#ffffff', 26);
      this.sfx.flip(l.flips);
      this.sfx.boost();
      if (rc.effect.kind === 'stars') this.fx.burst(b.cx, b.cy, 30, 'star', ['#ffd60a', '#ffffff'], 450);
      else this.fx.confetti(b.cx, b.cy - 20);
    }
    if (l.air > 1.2) {
      const pts = Math.round(l.air * 100);
      this.run.trick += pts;
      this.fx.popup(`BIG AIR +${pts}`, b.cx, b.cy - (l.flips ? 130 : 90), '#7ae7ff', 30);
    }
    if (l.air > this.run.maxAir) this.run.maxAir = l.air;
  }

  private landStreak = 0;
  private onPerfect(rc: Racer) {
    if (!rc.isPlayer || this.phase === 'over') return;
    const b = rc.body;
    this.run.perfects++;
    this.run.streak = this.landStreak + 1;
    this.run.bestStreak = Math.max(this.run.bestStreak, this.run.streak);
    this.run.trick += 50;
    if (this.monster) this.monster.stun = Math.max(this.monster.stun, 0.5);
    this.fx.popup(this.run.streak > 1 ? `PERFECT x${this.run.streak}!` : 'PERFECT LANDING!', b.cx - 30, b.cy + 70, '#7CFC9A', 34);
    this.fx.burst(b.axleX, b.axleY + 12, 12, 'spark', ['#7CFC9A', '#ffffff', '#ffd166'], 260);
    this.sfx.perfect();
    this.sfx.boost();
  }

  private onCrash(rc: Racer, kind: 'crash' | 'upside' | 'fall' | 'lava') {
    const b = rc.body;
    this.fx.burst(b.cx, b.cy, rc.isPlayer ? 24 : 10, 'puff', ['#555', '#888', '#333'], 260);
    if (!rc.isPlayer) { rc.respawn = 1.0; return; }
    if (this.phase === 'over') return;
    this.sfx.crash();
    this.run.streak = this.landStreak = 0;
    if (this.mode !== 'demo' && !this.pendingEnd && this.powers.delete('shield')) {
      rc.respawn = 0.7;
      this.say('SHIELD SAVED YOU!', '#c8a6ff', 'Keep going!');
      if (this.monster) this.monster.x -= 500;
      return;
    }
    const msg = kind === 'lava' ? 'SPLASH! HOT LAVA!' : kind === 'fall' ? 'FELL OFF!' : kind === 'upside' ? 'UPSIDE DOWN!' : 'WIPEOUT!';
    switch (this.mode) {
      case 'race':
        rc.respawn = 1.2;
        this.say(msg, '#ff6b6b', 'Back on track...');
        break;
      case 'level':
        rc.dead = true;
        this.say(msg, '#ff6b6b', 'Restarting level...');
        this.restartTimer = 1.4;
        break;
      case 'demo':
        rc.dead = true;
        this.restartTimer = 1.0;
        break;
      default:
        rc.dead = true;
        this.say(msg, '#ff6b6b');
        this.endSoon(kind === 'fall' || kind === 'lava' ? kind : 'crash', 1.2);
    }
  }

  private respawn(rc: Racer) {
    // Back up towards the start of this piece of ground so there's a run-up for the next jump.
    const safe = rc.lastSafe.x;
    const piece = this.track.pieces.findLast((p) => p.pts[0].x <= safe);
    const x = Math.max((piece ?? this.track.pieces[0]).pts[0].x + 70, safe - 600);
    rc.body.reset(x, this.spawnY(x), this.track.slopeAt(x));
    rc.trail.length = 0;
  }

  private restartLevel() {
    if (this.mode === 'demo') {
      this.player.dead = false;
      this.player.maxX = this.startX;
      this.player.lastSafe.x = this.startX;
      this.player.body.reset(this.startX, this.spawnY(this.startX));
      return;
    }
    this.onBank?.(this.run.coins);
    this.track.resetCoins();
    this.run = freshStats();
    this.time = 0;
    this.attempts++;
    const p = this.player;
    p.dead = false; p.finished = false; p.maxX = this.startX; p.lastSafe.x = this.startX; p.trail.length = 0;
    p.body.reset(this.startX, this.spawnY(this.startX));
    this.phase = 'countdown';
    this.countdown = 0.8;
  }

  private onPlayerFinish() {
    this.sfx.finish();
    this.fx.confetti(this.player.body.cx, this.player.body.cy - 40);
    switch (this.mode) {
      case 'challenge': {
        const g = this.opts.goal!;
        if (g.type === 'finishUnder') {
          if (this.time <= g.value) this.end('goal');
          else this.end('fail', `Finished in ${this.time.toFixed(2)}s — need under ${g.value}s`);
        } else if (g.type === 'finishNoCoins') {
          if (this.run.picked === 0) this.end('goal');
          else this.end('fail', `You picked up ${this.run.picked} coin${this.run.picked === 1 ? '' : 's'}`);
        } else if (this.checkGoal()) this.end('goal');
        else this.end('fail', 'Reached the finish without completing the challenge');
        break;
      }
      case 'demo':
        break;
      default:
        this.end('finish');
    }
  }

  private checkGoal(): boolean {
    const g = this.opts.goal;
    if (!g) return false;
    const s = this.run;
    switch (g.type) {
      case 'totalFlips': return s.flips >= g.value;
      case 'flipsInJump': return s.bestJump >= g.value;
      case 'coins': return s.picked >= g.value;
      case 'perfects': return s.perfects >= g.value;
      case 'perfectStreak': return s.bestStreak >= g.value;
      case 'airTime': return s.maxAir >= g.value;
      case 'distance': return s.distance >= g.value;
      default: return false;
    }
  }

  private endSoon(outcome: Outcome, delay: number) {
    if (this.pendingEnd || this.phase === 'over') return;
    this.pendingEnd = { outcome };
    this.endTimer = delay;
    if (outcome === 'goal') { this.say('CHALLENGE COMPLETE!', '#7CFC9A'); this.sfx.finish(); }
  }

  private end(outcome: Outcome, failReason?: string) {
    if (this.phase === 'over') return;
    this.phase = 'over';
    const res: RunResult = { mode: this.mode, outcome, stats: { ...this.run }, score: this.score, failReason, totalCoins: this.track.coins.length };
    if (this.mode === 'race') {
      const order = [...this.racers].sort((a, b) => {
        if (a.finished && b.finished) return a.finishOrder - b.finishOrder;
        if (a.finished !== b.finished) return a.finished ? -1 : 1;
        return b.maxX - a.maxX;
      });
      res.standings = order.map((r, i) => ({ name: r.name, color: r.look.color, place: i + 1, finished: r.finished, time: r.finishTime, isPlayer: r.isPlayer }));
      res.place = order.indexOf(this.player) + 1;
    }
    this.result = res;
    this.onEnd?.(res);
  }

  /** Player's current race position (1-based). */
  position(): number {
    const p = this.player;
    let pos = 1;
    for (const r of this.racers) {
      if (r === p) continue;
      if (r.finished && (!p.finished || r.finishOrder < p.finishOrder)) pos++;
      else if (!r.finished && !p.finished && r.body.cx > p.body.cx) pos++;
    }
    return pos;
  }
}
