import type { Session } from '../game/session';
import type { Play } from '../app';
import { placeName } from '../data/races';
import { CHALLENGES } from '../data/challenges';
import { POWERUPS, PowerId } from '../data/powerups';
import { save } from '../save';
import { LEVELS } from '../data/levels';

/** In-game overlay. Only text that changed is written to the DOM. */
export class Hud {
  private els: Record<string, HTMLElement> = {};
  private last: Record<string, string> = {};
  private startX = 0;

  constructor(private root: HTMLElement, onPause: () => void, onPower: (id: PowerId) => void) {
    root.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('[data-hud="pause"]')) { e.stopPropagation(); onPause(); }
      const pw = (e.target as HTMLElement).closest<HTMLElement>('[data-power]');
      if (pw) { e.stopPropagation(); e.preventDefault(); onPower(pw.dataset.power as PowerId); }
    });
  }

  show(s: Session, play: Play) {
    this.last = {};
    this.startX = s.track.startX;
    let title = '';
    if (play.kind === 'level') title = `Level ${play.id}: ${LEVELS.find((l) => l.id === play.id)!.name}`;
    else if (play.kind === 'endless') title = 'Endless';
    else if (play.kind === 'chase') title = 'Monster Chase';
    else if (play.kind === 'race') title = 'Race';
    else title = CHALLENGES.find((c) => c.id === play.id)!.desc;
    const powers = POWERUPS.filter((p) => (save.powerups[p.id] ?? 0) > 0).map((p) =>
      `<button class="power" data-power="${p.id}" data-k="pw-${p.id}" style="--c:${p.color}" aria-label="${p.name}">${p.icon}<b data-k="n-${p.id}"></b></button>`).join('');
    this.els = {};
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-left">
          <div class="pill"><span class="coin"></span><b data-k="coins">0</b></div>
          <div class="pill small" data-k="pos" hidden></div>
        </div>
        <div class="hud-center">
          <div class="hud-score" data-k="score">0</div>
          <div class="hud-sub" data-k="sub"></div>
          <div class="hud-prog" data-k="progwrap"><i data-k="prog"></i></div>
        </div>
        <button class="hud-btn" data-hud="pause" aria-label="Pause">❚❚</button>
      </div>
      <div class="hud-title">${title}</div>
      <div class="powers">${powers}</div>
      <div class="danger" data-k="danger"></div>
      <div class="pedal" data-k="pedal"><div class="pedal-plate"></div><span>GAS</span></div>
      <div class="hud-hint" data-k="hint">Hold anywhere to drive · Hold in the air to flip · Land on your wheels!</div>`;
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-k]')) this.els[el.dataset.k!] = el;
    this.els.progwrap.hidden = s.track.finishX === null;
    this.root.classList.remove('hidden');
  }

  hide() { this.root.classList.add('hidden'); this.root.innerHTML = ''; this.els = {}; }

  private set(k: string, v: string) {
    if (this.last[k] === v) return;
    this.last[k] = v;
    const el = this.els[k];
    if (el) el.textContent = v;
  }

  update(s: Session, pressed: boolean, play: Play | null) {
    if (!this.els.score) return;
    this.set('coins', String(s.run.coins));
    this.set('score', s.score.toLocaleString());
    const parts = [`${Math.floor(s.run.distance)} m`];
    if (play?.kind !== 'endless' && play?.kind !== 'chase') parts.push(`${s.time.toFixed(1)} s`);
    if (s.run.flips) parts.push(`${s.run.flips} flip${s.run.flips > 1 ? 's' : ''}`);
    if (s.run.perfects) parts.push(`${s.run.perfects} perfect`);
    if (play?.kind === 'level' && s.attempts > 1) parts.push(`try ${s.attempts}`);
    this.set('sub', parts.join('  ·  '));
    const fx = s.track.finishX;
    if (fx !== null) {
      const p = Math.max(0, Math.min(1, (s.player.maxX - this.startX) / (fx - this.startX)));
      const w = `${(p * 100).toFixed(1)}%`;
      if (this.last.prog !== w) { this.last.prog = w; this.els.prog.style.width = w; }
    }
    for (const p of POWERUPS) {
      const el = this.els['pw-' + p.id];
      if (!el) continue;
      const n = save.powerups[p.id] ?? 0, active = s.powers.has(p.id);
      this.set('n-' + p.id, active ? 'ON' : String(n));
      const cls = active ? 'on' : n > 0 ? '' : 'used';
      if (this.last['pw-' + p.id] !== cls) { this.last['pw-' + p.id] = cls; el.className = 'power ' + cls; }
    }
    if (s.monster) {
      const m = Math.max(0, Math.round((s.player.body.cx - s.monster.x) / 50));
      this.els.pos.hidden = false;
      this.set('pos', `👹 ${m} m behind`);
      const danger = m < 9 ? (1 - m / 9).toFixed(1) : '0';
      if (this.last.danger !== danger) { this.last.danger = danger; this.els.danger.style.opacity = danger; }
    }
    if (play?.kind === 'race') {
      this.els.pos.hidden = false;
      this.set('pos', `${placeName(s.position())} / ${s.racers.length}`);
    }
    const on = pressed && s.phase !== 'over' ? '1' : '0';
    if (this.last.pedal !== on) { this.last.pedal = on; this.els.pedal.classList.toggle('on', on === '1'); }
    const hint = s.time > 6 || s.run.distance > 80 ? '0' : '1';
    if (this.last.hint !== hint) { this.last.hint = hint; this.els.hint.classList.toggle('gone', hint === '0'); }
  }
}
