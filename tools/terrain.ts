/**
 * Stress test: drives many random endless tracks with the computer driver and reports which
 * terrain features cause wipeouts, per car strength. Run: npm run terrain
 */
import { CarBody, WHEEL_R } from '../src/game/physics';
import { AIDriver } from '../src/game/ai';
import { EndlessGenerator, GenStyle } from '../src/game/generator';
import { Track, ThemeId } from '../src/game/track';
import { physStats } from '../src/data/stats';
import { mulberry32 } from '../src/core/rng';

const DT = 1 / 240;
for (const [label, style, start] of [['normal', {}, 0.5], ['wild', { wild: true }, 0.35]] as [string, GenStyle, number][]) {
  for (const theme of ['meadow', 'galaxy'] as ThemeId[]) {
    for (const rating of [3, 8, 15]) {
      const why = new Map<string, number>();
      let km = 0, crashes = 0, flips = 0, perfects = 0, jumps = 0, secs = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const track = new Track();
        track.theme = theme;
        const st = physStats({ speed: rating, accel: rating, spin: rating });
        const gen = new EndlessGenerator(track, seed * 31, start, style, label === 'wild' ? st.topSpeed : undefined);
        gen.ensure(0);
        const body = new CarBody(100, -WHEEL_R - 1);
        const ai = new AIDriver(1, mulberry32(seed), true);
        let from = 0, takeoff = 100;
        for (let t = 0; t < 90; t += DT) {
          gen.ensure(body.cx);
          const ev = body.step(DT, ai.decide(DT, body, st, track), st, track);
          secs += DT;
          if (ev.tookOff) takeoff = body.cx;
          if (ev.perfect) perfects++;
          if (ev.landed && !ev.landed.bad) { flips += ev.landed.flips; if (ev.landed.air > 0.8) jumps++; }
          const lava = body.cy > track.deathY(body.cx);
          if (ev.crashed || lava) {
            crashes++;
            const f = gen.featureAt(takeoff) + '>' + gen.featureAt(body.cx) + (lava ? '(fell)' : '');
            why.set(f, (why.get(f) ?? 0) + 1);
            km += (body.cx - from) / 50000;
            let x = Math.ceil(gen.endX / 100) * 100;
            gen.ensure(x + 4000);
            x = gen.safeSpot(body.cx + 600);
            body.reset(x, (track.surfaceY(x) ?? 0) - WHEEL_R - 1);
            from = x;
          }
        }
        km += (body.cx - from) / 50000;
      }
      const top = [...why].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k}:${v}`).join(' ');
      console.log(`${label}/${theme} r${rating}: ${(crashes / km).toFixed(2)} crashes/km, ${(jumps / km).toFixed(1)} big jumps/km, ${flips} flips, ${perfects} perfects, ${(km * 1000 / secs).toFixed(1)} m/s | ${top}`);
    }
  }
}
