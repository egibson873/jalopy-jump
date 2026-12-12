import { Renderer } from './game/render';
import { Session, RunResult, DriverSpec } from './game/session';
import { Track, THEME_IDS } from './game/track';
import { buildCourse, EndlessGenerator } from './game/generator';
import { Input } from './core/input';
import { Audio } from './core/audio';
import { mulberry32, range } from './core/rng';
import { LEVELS, buildLevel } from './data/levels';
import { RACES, RIVALS } from './data/races';
import { CHALLENGES } from './data/challenges';
import { carById } from './data/cars';
import { effectById, EFFECTS } from './data/effects';
import { POWERUPS, PowerId } from './data/powerups';
import { physStats } from './data/stats';
import { save, persist, ratingsFor, addCoins } from './save';
import { UI } from './ui/ui';
import { Hud } from './ui/hud';

export type Play =
  | { kind: 'level'; id: number }
  | { kind: 'endless' }
  | { kind: 'chase' }
  | { kind: 'race'; id: string }
  | { kind: 'challenge'; id: string };

export interface Reward { coins: number; lines: [string, number][]; stars?: number; newBest?: boolean; firstTime?: boolean }

export class App {
  renderer: Renderer;
  input: Input;
  audio = new Audio();
  ui: UI;
  hud: Hud;
  session: Session | null = null;
  demo: Session;
  play: Play | null = null;
  private last = performance.now();

  constructor() {
    const canvas = document.getElementById('game') as HTMLCanvasElement;
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas);
    this.input.onFirstTouch = () => this.audio.unlock();
    window.addEventListener('pointerdown', () => this.audio.unlock(), { once: false });
    this.audio.setEnabled(save.sound);
    this.hud = new Hud(document.getElementById('hud')!, () => this.pause(), (id) => this.usePower(id));
    window.addEventListener('keydown', (e) => {
      const p = POWERUPS[Number(e.key) - 1];
      if (p && !e.repeat) this.usePower(p.id);
    });
    this.ui = new UI(this, document.getElementById('ui')!);
    this.demo = this.makeDemo();
    this.ui.menu();
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.session && this.session.phase !== 'over') this.pause(); });
    requestAnimationFrame((t) => this.frame(t));
  }

  private makeDemo(): Session {
    const track = new Track();
    track.theme = THEME_IDS[Math.floor(Math.random() * THEME_IDS.length)];
    const seed = Math.floor(Math.random() * 1e6);
    const s = new Session({
      mode: 'demo',
      track,
      endless: new EndlessGenerator(track, seed, 0.35),
      player: { name: 'demo', look: carById(save.car), ratings: { speed: 6, accel: 6, spin: 7 }, effect: effectById(save.effect), autopilot: true },
      seed,
    });
    return s;
  }

  private frame(t: number) {
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    const s = this.session ?? this.demo;
    s.input = this.input.pressed;
    s.update(dt);
    if (s.mode === 'demo') s.track.pruneBefore(s.player.body.cx - 3000);
    if (this.play?.kind === 'endless' || this.play?.kind === 'chase' || this.play?.kind === 'challenge') s.track.pruneBefore(s.player.body.cx - 3000);
    this.renderer.render(s, dt);
    if (this.session) this.hud.update(this.session, this.input.pressed, this.play);
    requestAnimationFrame((tt) => this.frame(tt));
  }

  // ---------- starting play ----------
  private you(): DriverSpec {
    return { name: 'You', look: carById(save.car), ratings: ratingsFor(save.car), effect: effectById(save.effect) };
  }

  private begin(play: Play, session: Session) {
    this.play = play;
    this.session = session;
    session.sfx = this.audio;
    session.onBank = (c) => { addCoins(c); };
    session.onEnd = (r) => this.finishRun(r);
    this.input.clear();
    this.ui.hide();
    this.hud.show(session, play);
  }

  startLevel(id: number) {
    const def = LEVELS.find((l) => l.id === id)!;
    this.begin({ kind: 'level', id }, new Session({ mode: 'level', track: buildLevel(def), player: this.you() }));
  }

  /** Random never-ending track full of jumps, sized for the car you're driving. */
  private wildTrack(startDifficulty: number) {
    const track = new Track();
    track.theme = THEME_IDS[Math.floor(Math.random() * THEME_IDS.length)];
    const seed = Math.floor(Math.random() * 1e9);
    return { track, endless: new EndlessGenerator(track, seed, startDifficulty, { wild: true }, physStats(ratingsFor(save.car)).topSpeed) };
  }

  startEndless() {
    this.begin({ kind: 'endless' }, new Session({ mode: 'endless', ...this.wildTrack(0.35), player: this.you() }));
  }

  startChase() {
    this.begin({ kind: 'chase' }, new Session({ mode: 'chase', chase: true, ...this.wildTrack(0.15), player: this.you() }));
  }

  /** Spend one power-up from the player's stash and switch it on. */
  usePower(id: PowerId) {
    const have = save.powerups[id] ?? 0;
    if (!this.session || have <= 0 || !this.session.usePower(id)) return;
    save.powerups[id] = have - 1;
    persist();
  }

  startRace(id: string) {
    const def = RACES.find((r) => r.id === id)!;
    const rng = mulberry32(def.seed * 7 + Date.now());
    const rivals = [...RIVALS].sort(() => rng() - 0.5).slice(0, 4);
    const opponents: DriverSpec[] = rivals.map((rv, i) => {
      const r = def.aiRating + (i - 1.5) * 0.4 + range(rng, -0.3, 0.3);
      const fx = EFFECTS[1 + Math.floor(rng() * (EFFECTS.length - 1))];
      return { name: rv.name, look: rv, ratings: { speed: r, accel: r, spin: r }, effect: fx, skill: range(rng, def.aiSkill[0], def.aiSkill[1]) };
    });
    this.begin({ kind: 'race', id }, new Session({ mode: 'race', track: buildCourse(def), player: this.you(), opponents, seed: def.seed }));
  }

  startChallenge(id: string) {
    const def = CHALLENGES.find((c) => c.id === id)!;
    let track: Track;
    let endless: EndlessGenerator | undefined;
    if (def.endless) {
      track = new Track();
      track.theme = def.course.theme;
      endless = new EndlessGenerator(track, def.course.seed, def.course.difficulty, def.course.style);
    } else track = buildCourse(def.course);
    this.begin({ kind: 'challenge', id }, new Session({ mode: 'challenge', track, endless, player: this.you(), goal: def.goal, chase: def.chase }));
  }

  retry() {
    const p = this.play;
    if (!p) return this.toMenu();
    if (p.kind === 'level') this.startLevel(p.id);
    else if (p.kind === 'endless') this.startEndless();
    else if (p.kind === 'chase') this.startChase();
    else if (p.kind === 'race') this.startRace(p.id);
    else this.startChallenge(p.id);
  }

  pause() {
    if (!this.session || this.session.phase === 'over' || this.session.paused) return;
    this.session.paused = true;
    this.audio.silenceEngine();
    this.ui.pause();
  }
  resume() {
    if (!this.session) return;
    this.session.paused = false;
    this.input.clear();
    this.ui.hide();
  }
  quit() {
    // Coins picked up before quitting are still yours.
    if (this.session && this.session.phase !== 'over') addCoins(this.session.run.coins);
    this.toMenu();
  }
  toMenu() {
    this.session = null;
    this.play = null;
    this.audio.silenceEngine();
    this.hud.hide();
    this.demo = this.makeDemo();
    this.ui.menu();
  }

  setSound(on: boolean) {
    save.sound = on;
    persist();
    this.audio.setEnabled(on);
  }

  // ---------- results & rewards ----------
  private finishRun(r: RunResult) {
    const play = this.play!;
    const reward: Reward = { coins: 0, lines: [] };
    const add = (label: string, n: number) => { if (n > 0) { reward.lines.push([label, n]); reward.coins += n; } };
    add('Coins collected', r.stats.picked);
    add('Double coins', r.stats.coins - r.stats.picked - r.stats.flipCoins);
    add('Flip bonus', r.stats.flipCoins);
    save.totalFlips += r.stats.flips;

    if (play.kind === 'level' && r.outcome === 'finish') {
      const def = LEVELS.find((l) => l.id === play.id)!;
      let stars = 1;
      if (r.totalCoins === 0 || r.stats.picked >= Math.ceil(r.totalCoins * 0.7)) stars++;
      if (r.stats.flips >= def.flipTarget) stars++;
      reward.stars = stars;
      const prev = save.levels[play.id];
      if (!prev) { reward.firstTime = true; add('First clear bonus', 40 + play.id * 10); }
      reward.newBest = !prev || r.score > prev.best;
      save.levels[play.id] = { stars: Math.max(stars, prev?.stars ?? 0), best: Math.max(r.score, prev?.best ?? 0) };
    } else if (play.kind === 'endless') {
      add('Distance (metres ÷ 4)', Math.floor(r.stats.distance / 4));
      reward.newBest = r.stats.distance > save.endlessBest;
      save.endlessBest = Math.max(save.endlessBest, Math.floor(r.stats.distance));
      save.endlessBestScore = Math.max(save.endlessBestScore, r.score);
    } else if (play.kind === 'chase') {
      add('Distance (metres ÷ 4)', Math.floor(r.stats.distance / 4));
      reward.newBest = r.stats.distance > save.chaseBest;
      save.chaseBest = Math.max(save.chaseBest, Math.floor(r.stats.distance));
    } else if (play.kind === 'race' && r.place) {
      const def = RACES.find((x) => x.id === play.id)!;
      add(`Prize (${r.place === 1 ? '1st' : r.place === 2 ? '2nd' : r.place === 3 ? '3rd' : `${r.place}th`} place)`, def.rewards[Math.min(r.place, def.rewards.length) - 1]);
      const prev = save.races[play.id];
      reward.newBest = !prev || r.place < prev;
      save.races[play.id] = Math.min(r.place, prev ?? 99);
    } else if (play.kind === 'challenge' && r.outcome === 'goal') {
      const def = CHALLENGES.find((c) => c.id === play.id)!;
      if (!save.challenges.includes(def.id)) {
        reward.firstTime = true;
        add('Challenge reward', def.reward);
        save.challenges.push(def.id);
      }
    }
    addCoins(reward.coins);
    persist();
    this.audio.silenceEngine();
    setTimeout(() => { if (this.session?.result === r) this.ui.results(r, play, reward); }, play.kind === 'race' ? 1200 : 700);
  }
}
