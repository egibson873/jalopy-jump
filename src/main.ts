import './style.css';
import { App } from './app';

// Stop the page itself from scrolling, zooming or bouncing on tablets.
for (const ev of ['touchmove', 'gesturestart', 'dblclick'] as const) {
  document.addEventListener(ev, (e) => { if (!(e.target as HTMLElement).closest('.screen')) e.preventDefault(); }, { passive: false });
}

new App();
