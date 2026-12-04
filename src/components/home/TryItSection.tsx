'use client';

import { useEffect, useRef, useState } from 'react';
import { useAppState } from '@/components/layout/AppStateContext';

export function TryItSection() {
  const { lang, t, isSignedIn } = useAppState();
  const c1Ref = useRef<HTMLCanvasElement>(null);
  const c2Ref = useRef<HTMLCanvasElement>(null);
  const c3Ref = useRef<HTMLCanvasElement>(null);

  const [dotRead, setDotRead] = useState('a·b = 0.30 · 97°');
  const [lr, setLr] = useState(0.3);
  const [angle, setAngle] = useState(40);

  // Card 1: Interactive dot product
  useEffect(() => {
    if (isSignedIn) return;
    const cv = c1Ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let w = cv.clientWidth || 300;
    let h = cv.clientHeight || 190;
    const A = { x: 2.2, y: 1.3 };
    const B = { x: 1.2, y: -1.8 };
    let sel: { x: number; y: number } | null = null;

    const getMetrics = () => {
      const O = { x: w / 2 - 20, y: h / 2 + 10 };
      const U = Math.min(38, Math.max(24, w / 8.5));
      return {
        O,
        U,
        sx: (v: { x: number }) => O.x + v.x * U,
        sy: (v: { y: number }) => O.y - v.y * U,
      };
    };

    const draw = () => {
      const { O, U, sx, sy } = getMetrics();
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#1b2132';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, O.y);
      ctx.lineTo(w, O.y);
      ctx.moveTo(O.x, 0);
      ctx.lineTo(O.x, h);
      ctx.stroke();

      const dot = A.x * B.x + A.y * B.y;
      const la = Math.hypot(A.x, A.y);
      const lb = Math.hypot(B.x, B.y);
      const deg = (Math.acos(Math.max(-1, Math.min(1, dot / (la * lb || 1)))) * 180) / Math.PI;
      const k = dot / (la * la || 1);

      ctx.strokeStyle = 'rgba(158,230,184,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(O.x, O.y);
      ctx.lineTo(O.x + A.x * k * U, O.y - A.y * k * U);
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#5c6480';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx(B), sy(B));
      ctx.lineTo(O.x + A.x * k * U, O.y - A.y * k * U);
      ctx.stroke();
      ctx.setLineDash([]);

      [
        [A, '#7aa2ff'] as const,
        [B, '#ffb86b'] as const,
      ].forEach(([v, color]) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(O.x, O.y);
        ctx.lineTo(sx(v), sy(v));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sx(v), sy(v), 7, 0, Math.PI * 2);
        ctx.fill();
      });

      const prefix = lang === 'bn' ? 'ডট গুণফল' : 'a·b';
      setDotRead(`${prefix} = ${dot.toFixed(2)} · ${deg.toFixed(0)}°`);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth || 300;
      h = cv.clientHeight || 190;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const getPos = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      return { x: (e.clientX - b.left) * (w / b.width), y: (e.clientY - b.top) * (h / b.height) };
    };
    const onDown = (e: PointerEvent) => {
      const p = getPos(e);
      const { sx, sy } = getMetrics();
      const dA = Math.hypot(p.x - sx(A), p.y - sy(A));
      const dB = Math.hypot(p.x - sx(B), p.y - sy(B));
      sel = Math.min(dA, dB) < 28 ? (dA < dB ? A : B) : null;
      if (sel) cv.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!sel) return;
      const p = getPos(e);
      const { O, U } = getMetrics();
      sel.x = Math.max(-3.5, Math.min(3.5, (p.x - O.x) / U));
      sel.y = Math.max(-2, Math.min(2, (O.y - p.y) / U));
      draw();
    };
    const onUp = () => {
      sel = null;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    resize();

    return () => {
      ro.disconnect();
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp);
    };
  }, [isSignedIn, lang]);

  // Card 2: Learning rate on parabola
  useEffect(() => {
    if (isSignedIn) return;
    const cv = c2Ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = cv.clientWidth || 300;
      const h = cv.clientHeight || 190;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const X = (v: number) => w / 2 + v * (w / 9);
      const Y = (v: number) => h - 10 - v * ((h - 20) / 16);

      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#2a3250';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let v = -4; v <= 4.01; v += 0.1) {
        if (v === -4) ctx.moveTo(X(v), Y(v * v));
        else ctx.lineTo(X(v), Y(v * v));
      }
      ctx.stroke();

      let p = 2.5;
      const path = [p];
      for (let i = 0; i < 14; i++) {
        p = p - lr * 2 * p;
        path.push(p);
      }
      const bad = lr > 1;
      ctx.strokeStyle = bad ? '#ff6b7a' : '#7aa2ff';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      path.forEach((v, i) => {
        const px = Math.max(4, Math.min(w - 4, X(v)));
        const py = Math.max(4, Math.min(h - 4, Y(v * v)));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      path.forEach((v) => {
        ctx.beginPath();
        ctx.arc(Math.max(4, Math.min(w - 4, X(v))), Math.max(4, Math.min(h - 4, Y(v * v))), 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    draw();
    return () => ro.disconnect();
  }, [isSignedIn, lr]);

  // Card 3: Circle to sine wave
  useEffect(() => {
    if (isSignedIn) return;
    const cv = c3Ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = cv.clientWidth || 300;
      const h = cv.clientHeight || 190;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const a = (angle * Math.PI) / 180;
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(46, Math.max(32, w * 0.14));
      const cx = R + 14;
      const cy = h / 2;
      const wx = cx + R + 18;
      const ww = Math.max(60, w - wx - 14);

      ctx.strokeStyle = '#2a3250';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(wx, cy);
      ctx.lineTo(wx + ww, cy);
      ctx.stroke();

      ctx.beginPath();
      for (let d = 0; d <= 360; d += 4) {
        const tRad = (d * Math.PI) / 180;
        const px = wx + (d / 360) * ww;
        const py = cy - Math.sin(tRad) * R;
        if (d === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.strokeStyle = '#7aa2ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let d = 0; d <= angle; d += 2) {
        const tRad = (d * Math.PI) / 180;
        const px = wx + (d / 360) * ww;
        const py = cy - Math.sin(tRad) * R;
        if (d === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      const py = cy - Math.sin(a) * R;
      const pcx = cx + Math.cos(a) * R;
      const wxp = wx + (angle / 360) * ww;

      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pcx, py);
      ctx.lineTo(wxp, py);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#ffb86b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pcx, py);
      ctx.stroke();

      ctx.fillStyle = '#ffb86b';
      ctx.beginPath();
      ctx.arc(pcx, py, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7aa2ff';
      ctx.beginPath();
      ctx.arc(wxp, py, 6, 0, Math.PI * 2);
      ctx.fill();
    };

    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    draw();
    return () => ro.disconnect();
  }, [isSignedIn, angle]);

  if (isSignedIn) return null;

  const factor = Math.abs(1 - 2 * lr);
  const lrStatus =
    lr > 1
      ? lang === 'bn'
        ? 'ডাইভার্জ করছে!'
        : 'Diverging!'
      : factor > 0.6
      ? lang === 'bn'
        ? 'দুলছে, ধীরে নামছে'
        : 'Oscillating, slowly settling'
      : lang === 'bn'
      ? 'কনভার্জ করছে'
      : 'Converging';

  const rad = (angle * Math.PI) / 180;

  return (
    <>
      <section id="try" className="py-14 sm:py-20 scroll-mt-[var(--header-height)] border-t border-[#e5ddc4] dark:border-[#1f2433]">
        <div className="w-full max-w-[1180px] mx-auto px-5">
          <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2.5 text-stone-900 dark:text-[#e8ebf4]">
            {t('try_h')}
          </h2>
          <p className="text-stone-600 dark:text-[#8b93a8] mb-8 max-w-[620px]">{t('try_p')}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1 */}
            <div className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-4 shadow-2xs">
              <h3 className="text-base font-semibold mb-2.5 text-stone-900 dark:text-[#e8ebf4]">{t('c1')}</h3>
              <canvas
                ref={c1Ref}
                className="w-full h-[190px] block bg-[#0f1320] rounded-[10px] touch-none cursor-grab"
              />
              <div className="mt-2.5 text-sm text-brand-700 dark:text-[#7aa2ff] font-medium tabular-nums min-h-[22px]">
                {dotRead}
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-4 shadow-2xs">
              <h3 className="text-base font-semibold mb-2.5 text-stone-900 dark:text-[#e8ebf4]">{t('c2')}</h3>
              <canvas
                ref={c2Ref}
                className="w-full h-[190px] block bg-[#0f1320] rounded-[10px] touch-none"
              />
              <input
                type="range"
                min={0.05}
                max={1.3}
                step={0.01}
                value={lr}
                onChange={(e) => setLr(parseFloat(e.target.value))}
                className="w-full accent-brand-600 dark:accent-[#7aa2ff] mt-2 cursor-pointer"
                aria-label="Learning rate"
              />
              <div className="mt-2 text-sm text-stone-600 dark:text-[#8b93a8] tabular-nums min-h-[22px]">
                lr = <b className="text-brand-700 dark:text-[#7aa2ff]">{lr.toFixed(2)}</b> · {lrStatus}
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-4 shadow-2xs">
              <h3 className="text-base font-semibold mb-2.5 text-stone-900 dark:text-[#e8ebf4]">{t('c3')}</h3>
              <canvas
                ref={c3Ref}
                className="w-full h-[190px] block bg-[#0f1320] rounded-[10px] touch-none"
              />
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={angle}
                onChange={(e) => setAngle(parseInt(e.target.value, 10))}
                className="w-full accent-brand-600 dark:accent-[#7aa2ff] mt-2 cursor-pointer"
                aria-label="Angle in degrees"
              />
              <div className="mt-2 text-sm text-stone-600 dark:text-[#8b93a8] tabular-nums min-h-[22px]">
                θ = <b className="text-brand-700 dark:text-[#7aa2ff]">{angle}°</b> · sin θ ={' '}
                <b className="text-brand-700 dark:text-[#7aa2ff]">{Math.sin(rad).toFixed(2)}</b>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section className="pb-16 sm:pb-20">
        <div className="w-full max-w-[1180px] mx-auto px-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="#plan"
            className="relative bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-6 hover:border-brand-400 dark:hover:border-[#7aa2ff] hover:-translate-y-0.5 transition-all shadow-2xs"
          >
            <div className="text-3xl mb-1.5">📅</div>
            <h3 className="text-lg font-bold text-stone-900 dark:text-[#e8ebf4]">{t('nav_plan')}</h3>
            <p className="text-sm text-stone-600 dark:text-[#8b93a8] mt-1">{t('pl1')}</p>
            <span className="absolute right-5 top-6 text-brand-600 dark:text-[#7aa2ff] text-xl">→</span>
          </a>

          <a
            href="#simulate"
            className="relative bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-6 hover:border-brand-400 dark:hover:border-[#7aa2ff] hover:-translate-y-0.5 transition-all shadow-2xs"
          >
            <div className="text-3xl mb-1.5">🧪</div>
            <h3 className="text-lg font-bold text-stone-900 dark:text-[#e8ebf4]">{t('nav_sim')}</h3>
            <p className="text-sm text-stone-600 dark:text-[#8b93a8] mt-1">{t('pl2')}</p>
            <span className="absolute right-5 top-6 text-brand-600 dark:text-[#7aa2ff] text-xl">→</span>
          </a>

          <a
            href="#learn"
            className="relative bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-6 hover:border-brand-400 dark:hover:border-[#7aa2ff] hover:-translate-y-0.5 transition-all shadow-2xs"
          >
            <div className="text-3xl mb-1.5">📖</div>
            <h3 className="text-lg font-bold text-stone-900 dark:text-[#e8ebf4]">{t('nav_learn')}</h3>
            <p className="text-sm text-stone-600 dark:text-[#8b93a8] mt-1">{t('pl3')}</p>
            <span className="absolute right-5 top-6 text-brand-600 dark:text-[#7aa2ff] text-xl">→</span>
          </a>
        </div>
      </section>
    </>
  );
}
