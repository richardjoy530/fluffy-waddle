import { Component, DestroyRef, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';

interface Flake {
  x: number;
  y: number;
  size: number;
  fall: number;
  sway: number;
  swaySpeed: number;
  rot: number;
  spin: number;
  alpha: number;
  shape: HTMLCanvasElement;
}

// A seasonal easter egg: snowflakes drift over the landing page from 1 December to 6 January.
// Nothing renders outside that window or for visitors who ask for reduced motion.
@Component({
  selector: 'app-snowfall',
  template: `<canvas #canvas aria-hidden="true"></canvas>`,
  styles: `:host{display:contents}canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50}`,
})
export class Snowfall {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);

  // Where the side branches sit on each arm, as [distance along the arm, branch length].
  private readonly designs: [number, number][][] = [
    [[0.55, 0.32], [0.8, 0.2]],
    [[0.35, 0.28], [0.6, 0.34], [0.82, 0.18]],
    [[0.45, 0.45]],
    [[0.3, 0.2], [0.5, 0.3], [0.7, 0.22]],
  ];

  constructor() {
    afterNextRender(() => {
      if (this.inSeason(new Date()) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.start(this.canvas().nativeElement);
      }
    });
  }

  private inSeason(now: Date): boolean {
    return now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
  }

  private start(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    let dpr = window.devicePixelRatio || 1;
    const shapes = this.designs.map((branches, i) => this.drawCrystal(branches, i === 2, dpr));
    const flakes: Flake[] = [];
    let width = 0;
    let height = 0;

    const spawn = (anywhere: boolean): Flake => {
      const near = Math.random();
      const size = 5 + near ** 2 * 15;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -20,
        size,
        fall: 0.3 + size * 0.04,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.004 + Math.random() * 0.01,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.012,
        alpha: 0.35 + near * 0.5,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
      };
    };

    const resize = (): void => {
      // Browser zoom changes the pixel ratio, so the canvas is resized to stay sharp.
      dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const count = Math.round(Math.min(110, (width * height) / 13000));
      while (flakes.length < count) {
        flakes.push(spawn(true));
      }
      flakes.length = count;
    };

    let last = performance.now();
    let frame = 0;
    const tick = (now: number): void => {
      // Steps are scaled to a 60 Hz frame so the snow falls at the same speed on any display.
      const step = Math.min((now - last) / (1000 / 60), 3);
      last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.sway += f.swaySpeed * step;
        f.y += f.fall * step;
        f.x += Math.sin(f.sway) * 0.4 * step;
        f.rot += f.spin * step;
        if (f.y > height + 20) {
          Object.assign(f, spawn(false));
        }
        ctx.globalAlpha = f.alpha;
        ctx.setTransform(dpr, 0, 0, dpr, f.x * dpr, f.y * dpr);
        ctx.rotate(f.rot);
        ctx.drawImage(f.shape, -f.size / 2, -f.size / 2, f.size, f.size);
      }
      frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(tick);
    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    });
  }

  // Draws one six-armed crystal once, so each frame only stamps a bitmap.
  private drawCrystal(branches: [number, number][], hub: boolean, dpr: number): HTMLCanvasElement {
    const box = 64;
    const arm = box / 2 - 3;
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = box * dpr;
    const g = sprite.getContext('2d');
    if (!g) {
      return sprite;
    }

    g.scale(dpr, dpr);
    g.translate(box / 2, box / 2);
    g.strokeStyle = '#f4f2ee';
    g.fillStyle = '#f4f2ee';
    g.lineCap = 'round';
    g.lineWidth = 2.6;
    for (let a = 0; a < 6; a++) {
      g.save();
      g.rotate((a * Math.PI) / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -arm);
      for (const [at, len] of branches) {
        const y = -arm * at;
        const d = arm * len * 0.7;
        g.moveTo(0, y);
        g.lineTo(d, y - d);
        g.moveTo(0, y);
        g.lineTo(-d, y - d);
      }
      g.stroke();
      g.restore();
    }
    if (hub) {
      g.beginPath();
      g.arc(0, 0, arm * 0.16, 0, Math.PI * 2);
      g.fill();
    }
    return sprite;
  }
}
