/** One-button input: any touch on the play area (or Space / ↑ / → / W / D) is the gas pedal. */
export class Input {
  private pointers = new Set<number>();
  private keys = new Set<string>();
  onFirstTouch: (() => void) | null = null;

  constructor(el: HTMLElement) {
    const down = (e: PointerEvent) => {
      e.preventDefault();
      this.pointers.add(e.pointerId);
      this.onFirstTouch?.();
    };
    const up = (e: PointerEvent) => { this.pointers.delete(e.pointerId); };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    const KEYS = ['Space', 'ArrowUp', 'ArrowRight', 'KeyW', 'KeyD'];
    window.addEventListener('keydown', (e) => {
      if (KEYS.includes(e.code)) { this.keys.add(e.code); this.onFirstTouch?.(); if (e.code === 'Space') e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => this.clear());
  }

  get pressed() { return this.pointers.size > 0 || this.keys.size > 0; }
  clear() { this.pointers.clear(); this.keys.clear(); }
}
