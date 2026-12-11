import { CarBody, PhysStats } from './physics';
import type { AIDriver } from './ai';
import type { CarLook } from '../data/cars';
import type { EffectDef } from '../data/effects';
import type { Vec } from './track';

export class Racer {
  body: CarBody;
  gas = false;
  finished = false;
  finishTime = 0;
  finishOrder = 0;
  respawn = 0;
  dead = false;
  lastSafe = { x: 0 };
  safeTimer = 0;
  maxX = 0;
  trail: Vec[] = [];
  emitAcc = 0;

  constructor(
    public name: string,
    public look: CarLook,
    public stats: PhysStats,
    public effect: EffectDef,
    public isPlayer: boolean,
    x: number,
    y: number,
    public ai: AIDriver | null = null,
  ) {
    this.body = new CarBody(x, y);
    this.lastSafe.x = x;
    this.maxX = x;
  }
}
