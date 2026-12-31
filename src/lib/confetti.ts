const GUOFENG_PALETTE = [
  '#A62B24', // 朱砂
  '#2A6355', // 石青黛绿
  '#2B547E', // 靛蓝
  '#A8641C', // 赭石
  '#C89E54', // 鎏金
  '#D9B882', // 暖宣金
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  rotation: number;
  vr: number;
  color: string;
  alpha: number;
  phase: number;
}

/**
 * Triggers a short Guofeng ink-palette ribbon confetti burst on workout completion.
 * Automatically respects prefers-reduced-motion and cleans up its overlay canvas.
 */
export function launchGuofengConfetti(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.scale(dpr, dpr);

  const count = width < 640 ? 58 : 88;
  const particles: Particle[] = Array.from({ length: count }, (_, idx) => {
    const fromLeft = idx % 2 === 0;
    const originX = fromLeft ? width * (0.14 + Math.random() * 0.2) : width * (0.66 + Math.random() * 0.2);
    const angle = fromLeft
      ? -Math.PI / 2 + (Math.random() * 0.65 - 0.15)
      : -Math.PI / 2 - (Math.random() * 0.65 - 0.15);
    const speed = 7 + Math.random() * 7.5;
    return {
      x: originX,
      y: height * 0.72,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.5,
      width: 6 + Math.random() * 7,
      height: 11 + Math.random() * 10,
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.22,
      color: GUOFENG_PALETTE[idx % GUOFENG_PALETTE.length],
      alpha: 1,
      phase: Math.random() * Math.PI * 2,
    };
  });

  const startTime = performance.now();
  const durationMs = 2400;

  const frame = (now: number) => {
    const elapsed = now - startTime;
    ctx.clearRect(0, 0, width, height);

    let alive = 0;
    for (const p of particles) {
      p.vy += 0.24; // gravity
      p.vx *= 0.985; // drag
      p.x += p.vx + Math.sin(elapsed * 0.008 + p.phase) * 0.65;
      p.y += p.vy;
      p.rotation += p.vr;

      if (elapsed > durationMs * 0.55) {
        p.alpha = Math.max(0, 1 - (elapsed - durationMs * 0.55) / (durationMs * 0.45));
      }

      if (p.alpha > 0.01 && p.y < height + 40) {
        alive += 1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        // Ribbon / calligraphy slip shape
        const flutter = 0.45 + 0.55 * Math.abs(Math.cos(elapsed * 0.012 + p.phase));
        ctx.fillRect(-p.width / 2, (-p.height * flutter) / 2, p.width, p.height * flutter);
        ctx.restore();
      }
    }

    if (alive > 0 && elapsed < durationMs + 300) {
      window.requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  };

  window.requestAnimationFrame(frame);
}
