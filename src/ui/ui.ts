import type { App, Play, Reward } from '../app';
import type { RunResult } from '../game/session';
import { save, persist, upgradesFor, levelUnlocked, resetSave } from '../save';
import { POWERUPS, powerById } from '../data/powerups';
import { CARS, carById, MAX_RATING, MAX_UPGRADE, STAT_NAMES, upgradeCost, upgradeMultiplier } from '../data/cars';
import { EFFECTS } from '../data/effects';
import { LEVELS } from '../data/levels';
import { RACES, placeName, raceLengthTag } from '../data/races';
import { CHALLENGES } from '../data/challenges';
import { THEMES } from '../game/themes';
import { drawCar } from '../game/carArt';

type ShopTab = 'cars' | 'upgrades' | 'effects' | 'power-ups';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const coinPill = () => `<div class="pill"><span class="coin"></span><b>${save.coins.toLocaleString()}</b></div>`;
const stars = (n: number, of = 3) => `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(of - n)}</i></span>`;

export class UI {
  private shopTab: ShopTab = 'cars';

  constructor(private app: App, private root: HTMLElement) {
    root.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (!el || el.hasAttribute('disabled')) return;
      this.app.audio.unlock();
      this.app.audio.click();
      this.act(el.dataset.act!, el.dataset.arg ?? '');
    });
  }

  private show(html: string, cls = 'screen') {
    this.root.className = cls;
    this.root.innerHTML = html;
  }
  hide() { this.root.className = ''; this.root.innerHTML = ''; }

  private header(title: string, back = 'menu') {
    return `<div class="header"><button class="back-btn" data-act="${back}">‹ Back</button><h2>${title}</h2>${coinPill()}</div>`;
  }

  private act(a: string, arg: string) {
    const app = this.app;
    switch (a) {
      case 'menu': return app.session ? app.toMenu() : this.menu();
      case 'levels': return this.levels();
      case 'races': return this.races();
      case 'challenges': return this.challenges();
      case 'shop': return this.shop(this.shopTab);
      case 'tab': return this.shop(arg as ShopTab);
      case 'chase': return app.startChase();
      case 'buy-power': return this.buyPower(arg);
      case 'endless': return app.startEndless();
      case 'play-level': return app.startLevel(Number(arg));
      case 'play-race': return app.startRace(arg);
      case 'play-chal': return app.startChallenge(arg);
      case 'resume': return app.resume();
      case 'restart': return app.retry();
      case 'quit': return app.quit();
      case 'next-level': return app.startLevel(Number(arg));
      case 'sound': app.setSound(!save.sound); return this.menu();
      case 'buy-car': return this.buyCar(arg);
      case 'use-car': save.car = arg; persist(); return this.shop('cars');
      case 'upgrade': return this.upgrade(arg as 'speed' | 'accel' | 'spin');
      case 'buy-fx': return this.buyEffect(arg);
      case 'use-fx': save.effect = arg; persist(); return this.shop('effects');
      case 'reset-ask': return this.resetAsk();
      case 'reset-yes': resetSave(); location.reload(); return;
    }
  }

  // ---------- main menu ----------
  menu() {
    const done = Object.keys(save.levels).length;
    this.show(`
      <div class="menu">
        <div class="topbar">
          ${coinPill()}
          <div class="topbar-right">
            <button class="icon-btn" data-act="sound" aria-label="Sound">${save.sound ? '🔊' : '🔇'}</button>
            <button class="icon-btn" data-act="reset-ask" aria-label="Settings">⚙</button>
          </div>
        </div>
        <h1 class="logo">Jalopy<span>Jump!</span></h1>
        <div class="menu-grid">
          <button class="big-btn c-green" data-act="levels"><b>Levels</b><small>${done} / ${LEVELS.length} complete</small></button>
          <button class="big-btn c-blue" data-act="endless"><b>Endless</b><small>Best: ${save.endlessBest.toLocaleString()} m</small></button>
          <button class="big-btn c-red" data-act="races"><b>Race</b><small>Beat the pack</small></button>
          <button class="big-btn c-purple" data-act="challenges"><b>Challenges</b><small>${save.challenges.length} / ${CHALLENGES.length} done</small></button>
          <button class="big-btn c-orange" data-act="chase"><b>Monster Chase</b><small>Best: ${save.chaseBest.toLocaleString()} m</small></button>
          <button class="big-btn c-gold" data-act="shop"><b>Shop</b><small>Cars · Upgrades · Effects · Power-ups</small></button>
        </div>
      </div>`, 'screen menu-screen');
  }

  private resetAsk() {
    this.show(`
      <div class="modal">
        <h2>Settings</h2>
        <p>Total flips landed: <b>${save.totalFlips.toLocaleString()}</b></p>
        <p class="muted">Erase all progress, coins and purchases? This can't be undone.</p>
        <div class="row">
          <button class="btn c-red" data-act="reset-yes">Erase everything</button>
          <button class="btn" data-act="menu">Cancel</button>
        </div>
      </div>`, 'screen dim');
  }

  // ---------- level select ----------
  levels() {
    const tiles = LEVELS.map((l, i) => {
      const world = i % 3 === 0 ? `<section class="world"><h3>${THEMES[l.theme].name}</h3><div class="tile-grid">` : '';
      const rec = save.levels[l.id];
      const open = levelUnlocked(l.id);
      const th = THEMES[l.theme];
      return `${world}<button class="tile ${open ? '' : 'locked'}" ${open ? `data-act="play-level" data-arg="${l.id}"` : 'disabled'}
        style="--a:${th.sky[0]};--b:${th.top}">
        <span class="tile-num">${open ? l.id : '🔒'}</span>
        <span class="tile-name">${l.name}</span>
        ${stars(rec?.stars ?? 0)}
      </button>${i % 3 === 2 ? '</div></section>' : ''}`;
    }).join('');
    this.show(`${this.header('Levels')}
      <p class="hint-line">★ finish · ★ grab 70% of coins · ★ land the flip target · Jungle, City and Galaxy open after level 3</p>
      <div class="worlds">${tiles}</div>`);
  }

  // ---------- races ----------
  races() {
    // A race is open if you placed top 3 in the one before it, or have already raced it or a later one.
    const cards = RACES.map((r, i) => {
      const open = i === 0 || (save.races[RACES[i - 1].id] ?? 99) <= 3 || RACES.slice(i).some((x) => save.races[x.id]);
      const best = save.races[r.id];
      const th = THEMES[r.theme];
      return `<div class="card ${open ? '' : 'locked'}" style="--a:${th.sky[0]};--b:${th.near}">
        <div class="card-main">
          <h3>${r.name} <span class="tag ${raceLengthTag(r.length).toLowerCase()}">${raceLengthTag(r.length)}</span></h3>
          <div class="muted">${th.name} · ${Math.round(r.length / 50)} m · 5 racers</div>
          <div class="prizes">${r.rewards.slice(0, 3).map((c, k) => `<span>${placeName(k + 1)} <span class="coin"></span>${c}</span>`).join('')}</div>
        </div>
        <div class="card-side">
          ${best ? `<div class="badge">Best: ${placeName(best)}</div>` : ''}
          ${open ? `<button class="btn c-red" data-act="play-race" data-arg="${r.id}">Race!</button>` : '<div class="muted">🔒 Finish top 3 in the race before</div>'}
        </div>
      </div>`;
    }).join('');
    this.show(`${this.header('Race')}
      <p class="hint-line">You're the solid car — everyone else is see-through. Cars pass through each other.</p>
      <div class="card-list">${cards}</div>`);
  }

  // ---------- challenges ----------
  challenges() {
    const rows = CHALLENGES.map((c) => {
      const done = save.challenges.includes(c.id);
      return `<div class="card ${done ? 'done' : ''}">
        <div class="card-main">
          <h3>${done ? '✅ ' : ''}${c.name}</h3>
          <div>${c.desc}</div>
        </div>
        <div class="card-side">
          <div class="badge">${done ? 'Done' : `<span class="coin"></span>${c.reward}`}</div>
          <button class="btn c-purple" data-act="play-chal" data-arg="${c.id}">${done ? 'Replay' : 'Play'}</button>
        </div>
      </div>`;
    }).join('');
    this.show(`${this.header('Challenges')}<div class="card-list">${rows}</div>`);
  }

  // ---------- shop ----------
  shop(tab: ShopTab) {
    this.shopTab = tab;
    const tabs = (['cars', 'upgrades', 'effects', 'power-ups'] as ShopTab[])
      .map((t) => `<button class="tab ${t === tab ? 'on' : ''}" data-act="tab" data-arg="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('');
    let body = '';
    if (tab === 'cars') body = this.carsTab();
    else if (tab === 'upgrades') body = this.upgradesTab();
    else if (tab === 'effects') body = this.effectsTab();
    else body = this.powersTab();
    this.show(`${this.header('Shop')}<div class="tabs">${tabs}</div><div class="shop-body">${body}</div>`);
    this.paintPreviews();
  }

  private statBars(carId: string, withUpgrades: boolean) {
    const c = carById(carId), u = upgradesFor(carId);
    return STAT_NAMES.map(({ key, label }) => {
      const base = c.base[key], up = withUpgrades ? u[key] : 0;
      return `<div class="stat"><span>${label}</span><div class="bar"><i style="width:${(base / MAX_RATING) * 100}%"></i><em style="left:${(base / MAX_RATING) * 100}%;width:${(up / MAX_RATING) * 100}%"></em></div></div>`;
    }).join('');
  }

  private carsTab() {
    return `<div class="shop-grid">${CARS.map((c) => {
      const owned = save.cars.includes(c.id);
      const sel = save.car === c.id;
      let btn: string;
      if (sel) btn = '<button class="btn" disabled>Driving</button>';
      else if (owned) btn = `<button class="btn c-green" data-act="use-car" data-arg="${c.id}">Drive</button>`;
      else btn = `<button class="btn c-gold" data-act="buy-car" data-arg="${c.id}" ${save.coins < c.price ? 'disabled' : ''}><span class="coin"></span>${c.price.toLocaleString()}</button>`;
      return `<div class="shop-card ${sel ? 'sel' : ''}">
        <canvas class="preview" data-car="${c.id}" width="240" height="120"></canvas>
        <h3>${esc(c.name)}</h3>
        <p class="muted">${esc(c.desc)}</p>
        ${this.statBars(c.id, owned)}
        ${btn}
      </div>`;
    }).join('')}</div>`;
  }

  private upgradesTab() {
    const c = carById(save.car), u = upgradesFor(save.car);
    const rows = STAT_NAMES.map(({ key, label }) => {
      const lvl = u[key];
      const maxed = lvl >= MAX_UPGRADE;
      const cost = upgradeCost(c, lvl);
      const pips = Array.from({ length: MAX_UPGRADE }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
      return `<div class="up-row">
        <div class="up-label"><b>${label}</b><div class="pips">${pips}</div></div>
        ${maxed ? '<button class="btn" disabled>MAX</button>'
          : `<button class="btn c-gold" data-act="upgrade" data-arg="${key}" ${save.coins < cost ? 'disabled' : ''}><span class="coin"></span>${cost.toLocaleString()}</button>`}
      </div>`;
    }).join('');
    return `<div class="up-wrap">
      <div class="shop-card sel">
        <canvas class="preview" data-car="${c.id}" width="240" height="120"></canvas>
        <h3>${esc(c.name)}</h3>
        ${this.statBars(c.id, true)}
        <p class="muted">Upgrading your current car. Pick another car in the Cars tab to upgrade it.</p>
        <p class="muted">Upgrade prices for this car: <b>×${upgradeMultiplier(c).toFixed(1)}</b> (fancier cars cost more).</p>
      </div>
      <div class="up-list">${rows}</div>
    </div>`;
  }

  private effectsTab() {
    return `<div class="shop-grid">${EFFECTS.map((e) => {
      const owned = save.effects.includes(e.id);
      const sel = save.effect === e.id;
      let btn: string;
      if (sel) btn = '<button class="btn" disabled>Equipped</button>';
      else if (owned) btn = `<button class="btn c-green" data-act="use-fx" data-arg="${e.id}">Equip</button>`;
      else btn = `<button class="btn c-gold" data-act="buy-fx" data-arg="${e.id}" ${save.coins < e.price ? 'disabled' : ''}><span class="coin"></span>${e.price.toLocaleString()}</button>`;
      return `<div class="shop-card ${sel ? 'sel' : ''}">
        <div class="swatch" style="background:${e.swatch}"></div>
        <h3>${esc(e.name)}</h3>
        <p class="muted">${esc(e.desc)}</p>
        ${btn}
      </div>`;
    }).join('')}</div>`;
  }

  private powersTab() {
    return `<p class="hint-line">Each one works for a single run. Tap its button on the left of the screen while you drive (or press 1-6).</p>
      <div class="shop-grid">${POWERUPS.map((p) => `<div class="shop-card">
        <div class="swatch power-swatch" style="background:radial-gradient(circle,#fff6,transparent 70%),${p.color}">${p.icon}</div>
        <h3>${esc(p.name)} <span class="badge">×${save.powerups[p.id] ?? 0}</span></h3>
        <p class="muted">${esc(p.desc)}</p>
        <button class="btn c-gold" data-act="buy-power" data-arg="${p.id}" ${save.coins < p.price ? 'disabled' : ''}><span class="coin"></span>${p.price.toLocaleString()}</button>
      </div>`).join('')}</div>`;
  }

  private buyPower(id: string) {
    const p = powerById(id);
    if (!p || save.coins < p.price) return;
    save.coins -= p.price;
    save.powerups[p.id] = (save.powerups[p.id] ?? 0) + 1;
    persist();
    this.app.audio.buy();
    this.shop('power-ups');
  }

  private paintPreviews() {
    for (const cv of this.root.querySelectorAll<HTMLCanvasElement>('canvas[data-car]')) {
      const ctx = cv.getContext('2d')!;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.save();
      ctx.translate(cv.width / 2, cv.height * 0.8);
      ctx.scale(1.35, 1.35);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(0, 15, 62, 6, 0, 0, Math.PI * 2); ctx.fill();
      drawCar(ctx, carById(cv.dataset.car!), 0.3);
      ctx.restore();
    }
  }

  private buyCar(id: string) {
    const c = carById(id);
    if (save.coins < c.price || save.cars.includes(id)) return;
    save.coins -= c.price;
    save.cars.push(id);
    save.car = id;
    persist();
    this.app.audio.buy();
    this.shop('cars');
  }

  private upgrade(key: 'speed' | 'accel' | 'spin') {
    const u = { ...upgradesFor(save.car) };
    if (u[key] >= MAX_UPGRADE) return;
    const cost = upgradeCost(carById(save.car), u[key]);
    if (save.coins < cost) return;
    save.coins -= cost;
    u[key]++;
    save.upgrades[save.car] = u;
    persist();
    this.app.audio.buy();
    this.shop('upgrades');
  }

  private buyEffect(id: string) {
    const e = EFFECTS.find((x) => x.id === id)!;
    if (save.coins < e.price || save.effects.includes(id)) return;
    save.coins -= e.price;
    save.effects.push(id);
    save.effect = id;
    persist();
    this.app.audio.buy();
    this.shop('effects');
  }

  // ---------- in-game overlays ----------
  pause() {
    this.show(`
      <div class="modal">
        <h2>Paused</h2>
        <div class="col">
          <button class="btn big c-green" data-act="resume">Resume</button>
          <button class="btn big" data-act="restart">Restart</button>
          <button class="btn big c-red" data-act="quit">Quit to menu</button>
        </div>
      </div>`, 'screen dim');
  }

  results(r: RunResult, play: Play, rw: Reward) {
    let title = '', sub = '', color = 'c-green', extra = '';
    const s = r.stats;
    const buttons: string[] = [];
    switch (play.kind) {
      case 'level': {
        title = 'Level Complete!';
        const def = LEVELS.find((l) => l.id === play.id)!;
        sub = `${def.name} · ${s.time.toFixed(2)} s`;
        extra = `<div class="big-stars">${stars(rw.stars ?? 1)}</div>`;
        const next = LEVELS.find((l) => l.id === play.id + 1);
        if (next) buttons.push(`<button class="btn big c-green" data-act="next-level" data-arg="${next.id}">Next level ›</button>`);
        buttons.push('<button class="btn big" data-act="restart">Play again</button>');
        break;
      }
      case 'endless':
        title = r.outcome === 'lava' ? 'Lava Bath!' : r.outcome === 'fall' ? 'Fell Off!' : 'Wipeout!';
        color = 'c-red';
        sub = rw.newBest ? `🏆 New best distance: ${Math.floor(s.distance)} m` : `Best: ${save.endlessBest} m`;
        buttons.push('<button class="btn big c-green" data-act="restart">Go again</button>');
        break;
      case 'chase':
        title = r.outcome === 'caught' ? '👹 Chomped!' : r.outcome === 'lava' ? 'Lava Bath!' : r.outcome === 'fall' ? 'Fell Off!' : 'Wipeout!';
        color = 'c-red';
        sub = rw.newBest ? `🏆 New best escape: ${Math.floor(s.distance)} m` : `Best: ${save.chaseBest} m`;
        buttons.push('<button class="btn big c-green" data-act="restart">Run again</button>');
        break;
      case 'race': {
        const place = r.place ?? 5;
        title = place === 1 ? '🏆 You Win!' : `${placeName(place)} Place`;
        color = place <= 3 ? 'c-gold' : 'c-red';
        sub = `${s.time.toFixed(2)} s`;
        extra = `<ol class="standings">${(r.standings ?? []).map((st) =>
          `<li class="${st.isPlayer ? 'me' : ''}"><span class="dot" style="background:${st.color}"></span>${esc(st.name)}<em>${st.finished ? st.time.toFixed(2) + ' s' : 'racing...'}</em></li>`).join('')}</ol>`;
        buttons.push('<button class="btn big c-red" data-act="restart">Race again</button>');
        break;
      }
      case 'challenge': {
        const def = CHALLENGES.find((c) => c.id === play.id)!;
        const ok = r.outcome === 'goal';
        title = ok ? 'Challenge Complete!' : 'Challenge Failed';
        color = ok ? 'c-green' : 'c-red';
        sub = ok ? def.name : r.failReason ?? (r.outcome === 'lava' ? 'You landed in the lava!' : r.outcome === 'caught' ? 'The monster got you!' : r.outcome === 'fall' ? 'You fell off!' : 'You crashed!');
        extra = `<p class="muted">${esc(def.desc)}</p>`;
        buttons.push(`<button class="btn big ${ok ? '' : 'c-green'}" data-act="restart">${ok ? 'Play again' : 'Try again'}</button>`);
        break;
      }
    }
    const statLine = [`Score <b>${r.score.toLocaleString()}</b>`, `Distance <b>${Math.floor(s.distance)} m</b>`, `Flips <b>${s.flips}</b>`, `Perfect landings <b>${s.perfects}</b>`, `Best air <b>${s.maxAir.toFixed(1)} s</b>`]
      .map((x) => `<span>${x}</span>`).join('');
    const earn = rw.lines.length
      ? `<div class="earn">${rw.lines.map(([l, n]) => `<div><span>${l}</span><b>+${n}</b></div>`).join('')}<div class="total"><span>Total</span><b><span class="coin"></span>+${rw.coins}</b></div></div>`
      : '';
    buttons.push('<button class="btn big" data-act="menu">Menu</button>');
    this.show(`
      <div class="modal results">
        <h2 class="${color}-text">${title}</h2>
        <div class="muted">${esc(sub)}</div>
        ${extra}
        <div class="stat-line">${statLine}</div>
        ${earn}
        <div class="row">${buttons.join('')}</div>
      </div>`, 'screen dim');
  }
}
