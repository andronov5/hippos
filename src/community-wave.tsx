import { useEffect, useRef } from 'react';

// One point of light per place in the beta, travelling along the same surface.
const members = 15;
const duration = 4200;
const tau = 2 * Math.PI;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
function smooth(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

export function CommunityWave({ replay }: { replay: number }) {
  const element = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const target = element.current;
    const context = target?.getContext('2d');
    if (!target || !context) return;
    const canvas = target;
    const ctx = context;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0,
      height = 0,
      frame = 0;
    const start = performance.now();
    let finished = reduced.matches;
    let light: CanvasGradient;
    // Reuse a small glow sprite instead of blurring the entire canvas.
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 80;
    const glow = sprite.getContext('2d')!;
    const tint = glow.createRadialGradient(40, 40, 0, 40, 40, 40);
    tint.addColorStop(0, '#effff9');
    tint.addColorStop(0.09, '#bbffe3b0');
    tint.addColorStop(0.3, '#59ecbb35');
    tint.addColorStop(1, '#5ae8ac00');
    glow.fillStyle = tint;
    glow.fillRect(0, 0, 80, 80);

    function paint(now: number) {
      const t = finished ? 1 : clamp((now - start) / duration);
      const turn = 1 - Math.pow(1 - t, 2);
      const gather = smooth(t / 0.52);
      const reveal = smooth(t / 0.28);
      const wide = smooth((width - 460) / 570);
      const layers = 48 + 28 * wide;
      const cols = Math.min(360, Math.ceil(width / (4.2 + 1.1 * wide)));
      const amplitude = 0.56 + wide * 0.44;

      // Different depths of the sheet move out of phase. The center stays
      // lower so the title and link are clear even at narrow widths.
      function elevation(u: number, depth: number) {
        const edge = Math.pow(Math.abs(2 * u - 1), 1.78);
        const angle = tau * u;
        const phase = (1 - turn) * 2.95;
        const swell = Math.sin(angle * 1.92 + depth * 3.9 - 0.6 - phase);
        const ripple = Math.sin(angle * 2.95 - depth * 2.6 + 1.9 + phase * 0.7);
        const fold = Math.cos(angle * 1.15 - depth * 5.7 + 0.5 - phase * 0.56);
        const trough = 0.846 - (0.09 + wide * 0.31) * edge;
        const shape =
          (0.054 + 0.088 * edge) * swell + 0.042 * ripple + 0.047 * fold + (depth - 0.48) * 0.235;
        const y = trough + amplitude * shape;
        // Ease into the bottom edge so the line of lights stays in frame.
        return height * (y > 0.82 ? 0.82 + 0.155 * Math.tanh((y - 0.82) / 0.155) : y);
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = light;
      ctx.strokeStyle = light;
      const scatter = 1 - gather;
      for (let row = 0; row <= layers; row++) {
        const v = row / layers;
        const near = v * v;
        const stride = (width / cols) * (0.8 + v * 0.65);
        const size = (0.98 + near * 1.1) * (0.88 + 0.12 * wide);
        const offset =
          (width * 0.5 - stride * cols * 0.5 + (turn - 1) * width * (0.21 - v * 0.37)) % stride;
        const intensity = 0.19 + near * 0.47 + 0.17 * Math.pow(Math.sin(v * Math.PI * 2.25), 2);
        ctx.globalAlpha = intensity * (0.38 + 0.62 * reveal);
        ctx.beginPath();
        let i = 0;
        for (let x = offset - stride; x < width + stride; x += stride) {
          const u = x / width;
          const seed = i++ * 31.345 + row * 72.38;
          const jitter = scatter * Math.sin(seed * 9.21);
          const y = elevation(u, v) + height * jitter * 0.18;
          ctx.moveTo(x + 12 * jitter + size * 0.5, y);
          ctx.arc(x + 12 * jitter, y, size * 0.5, 0, tau);
        }
        ctx.fill();
      }
      // Fine curves follow the same geometry as the dots.
      for (let strand = 0; strand < 9; strand++) {
        const v = 0.26 + strand * 0.066;
        ctx.globalAlpha = gather * (strand === 5 ? 0.57 : 0.16);
        ctx.lineWidth = strand === 5 ? 0.95 : 0.65;
        ctx.beginPath();
        for (let x = 0; x <= width + 3; x += 3) ctx.lineTo(x, elevation(x / width, v));
        ctx.stroke();
      }
      const travel = 1 - smooth((t - 0.06) / 0.78);
      for (let i = 0; i < members; i++) {
        const end = (i + 0.5 + 0.14 * Math.sin(i * 8.1)) / members;
        const u = end + (end - 0.5) * 0.84 * travel;
        const y = elevation(u, 0.59);
        const r = (1.6 + 0.8 * Math.cos(i * 5.32) ** 2) * (0.68 + 0.32 * wide);
        const flash = Math.exp(-10 * ((u - 0.5) * 2) ** 2) * scatter;
        const halo = r * (16 + flash * 4);
        ctx.globalAlpha = smooth((t - 0.07) / 0.2) * 0.78;
        ctx.drawImage(sprite, u * width - halo / 2, y - halo / 2, halo, halo);
        ctx.fillStyle = '#d9fff0';
        ctx.beginPath();
        ctx.arc(u * width, y, r, 0, tau);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (t < 1) frame = requestAnimationFrame(paint);
      else finished = true;
    }
    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      light = ctx.createLinearGradient(0, 0, width, height * 0.18);
      light.addColorStop(0, '#3dbb9b');
      light.addColorStop(0.19, '#88efc1');
      light.addColorStop(0.5, '#48bfa6');
      light.addColorStop(0.82, '#a4f6ce');
      light.addColorStop(1, '#30b9a5');
      cancelAnimationFrame(frame);
      paint(performance.now());
    }
    function settle() {
      if (reduced.matches) {
        finished = true;
        cancelAnimationFrame(frame);
        paint(performance.now());
      }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    reduced.addEventListener('change', settle);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener('change', settle);
    };
  }, [replay]);
  return <canvas ref={element} className="community-wave" aria-hidden="true" />;
}
