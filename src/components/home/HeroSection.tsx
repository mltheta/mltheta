'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { useAppState } from '@/components/layout/AppStateContext';
import { CONCEPTS, getConceptById, orderWithPrerequisites } from '@/lib/concepts';
import { useCompletedSlugs } from '@/lib/progress';

export function HeroSection() {
  const { lang, t, isSignedIn, selectedPlanIds } = useAppState();
  const completedSlugs = useCompletedSlugs();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(false);

  const orderedPlan = orderWithPrerequisites(selectedPlanIds);
  const nextConceptId =
    orderedPlan.find((id) => {
      const c = getConceptById(id);
      return !c?.tocSlug || !completedSlugs.has(c.tocSlug);
    }) ?? orderedPlan[0] ?? 'eig';
  const todayConcept = getConceptById(nextConceptId) ?? getConceptById('eig')!;
  const allPlanDone =
    orderedPlan.length > 0 &&
    orderedPlan.every((id) => {
      const c = getConceptById(id);
      return c?.tocSlug ? completedSlugs.has(c.tocSlug) : false;
    });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      setWebglReady(true);
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
    camera.position.set(0, 0, 9);

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const ACC = 0x7aa2ff;
    const group = new THREE.Group();
    scene.add(group);

    const layers = [4, 6, 6, 3];
    const nodes: THREE.Vector3[][] = [];
    const disposables: { dispose: () => void }[] = [];

    layers.forEach((n, li) => {
      const col: THREE.Vector3[] = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rad = n > 1 ? 1.5 : 0;
        const p = new THREE.Vector3((li - 1.5) * 2.4, Math.sin(a) * rad, Math.cos(a) * rad);

        const nodeGeo = new THREE.SphereGeometry(0.17, 16, 16);
        const nodeMat = new THREE.MeshBasicMaterial({ color: ACC });
        const mesh = new THREE.Mesh(nodeGeo, nodeMat);
        mesh.position.copy(p);
        group.add(mesh);
        col.push(p);
        disposables.push(nodeGeo, nodeMat);

        const haloGeo = new THREE.SphereGeometry(0.3, 16, 16);
        const haloMat = new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: 0.12 });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.position.copy(p);
        group.add(halo);
        disposables.push(haloGeo, haloMat);
      }
      nodes.push(col);
    });

    const edges: [THREE.Vector3, THREE.Vector3][] = [];
    const pts: number[] = [];
    for (let l = 0; l < layers.length - 1; l++) {
      nodes[l].forEach((a) =>
        nodes[l + 1].forEach((b) => {
          edges.push([a, b]);
          pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
        })
      );
    }

    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const edgeMat = new THREE.LineBasicMaterial({ color: ACC, transparent: true, opacity: 0.14 });
    group.add(new THREE.LineSegments(edgeGeo, edgeMat));
    disposables.push(edgeGeo, edgeMat);

    const pulseGeo = new THREE.SphereGeometry(0.07, 8, 8);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    disposables.push(pulseGeo, pulseMat);

    const pulses = Array.from({ length: 46 }, () => {
      const m = new THREE.Mesh(pulseGeo, pulseMat);
      group.add(m);
      return {
        m,
        e: edges[Math.floor(Math.random() * edges.length)],
        t: Math.random(),
        v: 0.004 + Math.random() * 0.006,
      };
    });

    let ty = -0.5;
    let tx = 0.25;
    let hover = false;
    let mx = 0;
    let my = 0;
    let down = false;
    let lx = 0;
    let ly = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const onDown = (e: PointerEvent) => {
      down = true;
      lx = e.clientX;
      ly = e.clientY;
      if (e.pointerType === 'mouse') {
        canvas.setPointerCapture(e.pointerId);
      }
    };
    const onMove = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      mx = (e.clientX - b.left) / b.width - 0.5;
      my = (e.clientY - b.top) / b.height - 0.5;
      if (!down) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      ty += dx * 0.01;
      tx = Math.max(-1.2, Math.min(1.2, tx + dy * 0.01));
    };
    const onUp = () => {
      down = false;
    };
    const onEnter = () => {
      hover = true;
    };
    const onLeave = () => {
      hover = false;
      mx = 0;
      my = 0;
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerenter', onEnter);
    canvas.addEventListener('pointerleave', onLeave);

    let animId = 0;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      if (!reducedMotion) {
        ty += hover ? 0.002 : 0.004;
      }
      group.rotation.y += (ty + mx * 0.6 - group.rotation.y) * 0.06;
      group.rotation.x += (tx + my * 0.5 - group.rotation.x) * 0.06;
      if (!reducedMotion) {
        pulses.forEach((p) => {
          p.t += p.v * (hover ? 2.4 : 1);
          if (p.t >= 1) {
            p.t = 0;
            const nb = edges.filter((e) => e[0] === p.e[1]);
            p.e = nb.length
              ? nb[Math.floor(Math.random() * nb.length)]
              : edges[Math.floor(Math.random() * edges.length)];
          }
          p.m.position.lerpVectors(p.e[0], p.e[1], p.t);
        });
      }
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerenter', onEnter);
      canvas.removeEventListener('pointerleave', onLeave);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <header
      id="top"
      className="py-10 sm:py-14 lg:py-12 scroll-mt-[var(--header-height)] min-h-[calc(100vh-var(--header-height))] flex items-center"
      style={{
        background:
          'radial-gradient(ellipse at 75% 40%, rgba(122, 162, 255, 0.14), transparent 60%)',
      }}
    >
      <div className="w-full max-w-[1180px] mx-auto px-5 grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-8 items-center">
        <div>
          {isSignedIn && (
            <div className="text-stone-600 dark:text-[#8b93a8] mb-3 flex flex-wrap items-center gap-3 text-sm">
              <span>{t('greet')}</span>
              <span className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] px-3 py-0.5 rounded-full text-xs text-stone-800 dark:text-[#e8ebf4] font-medium">
                {t('streak')}
              </span>
            </div>
          )}

          <h1
            className={`font-extrabold leading-[1.06] tracking-[-0.035em] mb-3.5 text-stone-900 dark:text-[#e8ebf4] ${
              isSignedIn
                ? 'text-[clamp(30px,4.5vw,52px)]'
                : 'text-[clamp(40px,6.5vw,74px)]'
            }`}
          >
            {t('hero_h1_pre')}{' '}
            <span className="text-brand-600 dark:text-[#7aa2ff]">{t('hero_h1_acc')}</span>
          </h1>

          <p className="text-stone-600 dark:text-[#8b93a8] text-base sm:text-lg max-w-[480px] mb-6 leading-relaxed">
            {t('hero_p')}
          </p>

          {!isSignedIn ? (
            <>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#plan"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-sm bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] dark:hover:shadow-[0_0_28px_rgba(122,162,255,0.5)] hover:-translate-y-0.5 transition-all shadow-sm"
                >
                  {t('btn_plan')}
                </a>
                <a
                  href="#simulate"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-sm border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-transparent text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 hover:text-brand-700 dark:hover:border-[#7aa2ff] dark:hover:text-[#e8ebf4] hover:-translate-y-0.5 transition-all"
                >
                  {t('btn_sim')}
                </a>
              </div>
              <div className="flex flex-wrap gap-5 mt-7 text-sm text-stone-600 dark:text-[#8b93a8]">
                <span>
                  <b className="text-stone-900 dark:text-[#e8ebf4]">{CONCEPTS.length}</b> {t('st_concepts')}
                </span>
                <span>
                  <b className="text-stone-900 dark:text-[#e8ebf4]">MIT</b> + CC-BY-SA
                </span>
                <span>EN · বাংলা</span>
              </div>
            </>
          ) : (
            <div className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-[20px] p-5 max-w-[480px] shadow-2xs">
              <small className="text-brand-700 dark:text-[#7aa2ff] font-bold tracking-widest text-xs">
                {t('today')}
              </small>
              <h2 className="text-[clamp(24px,3.2vw,34px)] font-bold my-1.5 text-stone-900 dark:text-[#e8ebf4]">
                Eigenvectors
              </h2>
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="px-3 py-1 rounded-full border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-transparent text-xs text-stone-700 dark:text-[#8b93a8]">
                  📖 Read
                </span>
                <span className="px-3 py-1 rounded-full border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-transparent text-xs text-stone-700 dark:text-[#8b93a8]">
                  🧪 Simulate
                </span>
                <span className="px-3 py-1 rounded-full border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-transparent text-xs text-stone-700 dark:text-[#8b93a8]">
                  ✅ Quiz
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/learn/math-foundations/linear-algebra/eigenvalues-eigenvectors"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] transition-all"
                >
                  {t('cont')}
                </Link>
                <a
                  href="#plan"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-transparent text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-all"
                >
                  {t('viewplan')}
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Live 3D Neural Network Stage */}
        <div className="relative h-[280px] sm:h-[380px] lg:h-[min(62vh,540px)] bg-[#101424] dark:bg-transparent border border-[#dbd1b5] dark:border-transparent rounded-3xl overflow-hidden shadow-sm dark:shadow-none">
          {!webglReady && (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <svg
                viewBox="0 0 360 240"
                className="w-full max-w-[380px] h-auto opacity-80"
                fill="none"
              >
                <defs>
                  <radialGradient id="mlt-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#7aa2ff" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#7aa2ff" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="180" cy="120" r="105" fill="url(#mlt-glow)" />
                {/* Subtle neural-layer connections */}
                {[
                  [60, 70, 145, 55],
                  [60, 70, 145, 120],
                  [60, 120, 145, 55],
                  [60, 120, 145, 120],
                  [60, 120, 145, 185],
                  [60, 170, 145, 120],
                  [60, 170, 145, 185],
                  [145, 55, 225, 80],
                  [145, 120, 225, 80],
                  [145, 120, 225, 160],
                  [145, 185, 225, 160],
                  [225, 80, 300, 120],
                  [225, 160, 300, 120],
                ].map(([x1, y1, x2, y2], idx) => (
                  <line
                    key={idx}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#7aa2ff"
                    strokeOpacity="0.22"
                    strokeWidth="1.25"
                  />
                ))}
                {/* Nodes */}
                {[
                  [60, 70],
                  [60, 120],
                  [60, 170],
                  [145, 55],
                  [145, 120],
                  [145, 185],
                  [225, 80],
                  [225, 160],
                  [300, 120],
                ].map(([cx, cy], idx) => (
                  <g key={idx}>
                    <circle cx={cx} cy={cy} r="10" fill="#7aa2ff" fillOpacity="0.14" />
                    <circle cx={cx} cy={cy} r="4.5" fill="#7aa2ff" />
                  </g>
                ))}
              </svg>
            </div>
          )}
          <canvas
            ref={canvasRef}
            className="w-full h-full block cursor-grab active:cursor-grabbing touch-pan-y lg:touch-none"
          />
          <div className="pointer-events-none absolute bottom-1.5 left-0 right-0 text-center text-xs text-[#8b93a8]">
            {t('hint')}
          </div>
        </div>
      </div>
    </header>
  );
}
