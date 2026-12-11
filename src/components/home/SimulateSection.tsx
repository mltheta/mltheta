'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { useAppState } from '@/components/layout/AppStateContext';
import { getConceptById } from '@/lib/concepts';

export interface SimBuildResult {
  step: () => void;
  reset?: () => void;
}

export interface SimDef {
  cid: string;
  name: string;
  sub: string;
  build: (
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    onFinish?: () => void
  ) => (() => void) | SimBuildResult;
}

export const SIM_DEFS: SimDef[] = [
  {
    cid: 'gd',
    name: 'Gradient descent',
    sub: 'Roll a ball down the loss surface',
    build(scene, camera, onFinish) {
      camera.position.set(0, 2.8, 4.6);
      camera.lookAt(0, 0.2, 0);
      const f = (x: number, z: number) =>
        (x * x + z * z) * 0.22 + 0.1 * Math.sin(3 * x) * Math.cos(3 * z);
      const g = new THREE.PlaneGeometry(4.4, 4.4, 30, 30);
      g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        p.setY(i, f(p.getX(i), p.getZ(i)));
      }
      scene.add(
        new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({ color: 0x7aa2ff, wireframe: true, transparent: true, opacity: 0.45 })
        )
      );
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      scene.add(ball);
      let x = 1.8;
      let z = 0;
      let done = false;
      const reset = () => {
        const a = Math.random() * Math.PI * 2;
        x = Math.cos(a) * 1.8;
        z = Math.sin(a) * 1.8;
        done = false;
        ball.position.set(x, f(x, z) + 0.12, z);
      };
      reset();
      const step = () => {
        if (done) return;
        const e = 0.001;
        const gx = (f(x + e, z) - f(x - e, z)) / (2 * e);
        const gz = (f(x, z + e) - f(x, z - e)) / (2 * e);
        if (Math.hypot(gx, gz) < 0.02) {
          done = true;
          onFinish?.();
        } else {
          x -= 0.09 * gx;
          z -= 0.09 * gz;
        }
        ball.position.set(x, f(x, z) + 0.12, z);
      };
      return { step, reset };
    },
  },
  {
    cid: 'orb',
    name: 'Orbits',
    sub: 'Gravity bends the path',
    build(scene, camera) {
      camera.position.set(-0.9, 2.6, 4.4);
      camera.lookAt(-0.9, 0, 0);
      scene.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 20, 20),
          new THREE.MeshBasicMaterial({ color: 0xffc86b })
        )
      );
      const pl = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      scene.add(pl);
      const A = 1.5;
      const B = 1;
      const C = Math.sqrt(A * A - B * B);
      const N = 140;
      const arr = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        arr[i * 3] = A - C;
        arr[i * 3 + 1] = 0;
        arr[i * 3 + 2] = 0;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      scene.add(
        new THREE.Line(
          geo,
          new THREE.LineBasicMaterial({ color: 0x7aa2ff, transparent: true, opacity: 0.7 })
        )
      );
      let a = 0;
      return () => {
        const x = A * Math.cos(a) - C;
        const z = B * Math.sin(a);
        const r = Math.hypot(x, z);
        a += 0.05 / (r * r);
        pl.position.set(x, 0, z);
        arr.copyWithin(0, 3);
        arr[(N - 1) * 3] = x;
        arr[(N - 1) * 3 + 1] = 0;
        arr[(N - 1) * 3 + 2] = z;
        geo.attributes.position.needsUpdate = true;
      };
    },
  },
  {
    cid: 'sort',
    name: 'Sorting race',
    sub: 'Watch bubble sort work',
    build(scene, camera, onFinish) {
      camera.position.set(0, 1.2, 5.2);
      camera.lookAt(0, 0.7, 0);
      const n = 14;
      const bars: THREE.Mesh[] = [];
      const vals: number[] = [];
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 1, 0.2),
          new THREE.MeshBasicMaterial({ color: 0x7aa2ff })
        );
        m.position.x = (i - (n - 1) / 2) * 0.3;
        scene.add(m);
        bars.push(m);
      }
      let i = 0;
      let j = 0;
      let cur = -1;
      let fr = 0;
      let done = false;
      const syncBars = () => {
        bars.forEach((m, k) => {
          m.scale.y = vals[k];
          m.position.y = vals[k] / 2;
          (m.material as THREE.MeshBasicMaterial).color.setHex(
            i >= n - 1 ? 0x9ee6b8 : k === cur || k === cur + 1 ? 0xff8fb1 : 0x7aa2ff
          );
        });
      };
      const shuffle = () => {
        vals.length = 0;
        for (let k = 0; k < n; k++) vals.push(0.3 + Math.random() * 1.6);
        i = 0;
        j = 0;
        cur = -1;
        done = false;
        syncBars();
      };
      shuffle();
      const step = () => {
        if (done) return;
        fr++;
        if (fr % 3 === 0) {
          if (i < n - 1) {
            if (vals[j] > vals[j + 1]) {
              const tmp = vals[j];
              vals[j] = vals[j + 1];
              vals[j + 1] = tmp;
            }
            cur = j;
            j++;
            if (j >= n - 1 - i) {
              j = 0;
              i++;
            }
          }
          if (i >= n - 1) {
            done = true;
            onFinish?.();
          }
        }
        syncBars();
      };
      return { step, reset: shuffle };
    },
  },
  {
    cid: 'wav',
    name: 'Wave interference',
    sub: 'Two sources, one pattern',
    build(scene, camera) {
      camera.position.set(0, 2.6, 4.2);
      camera.lookAt(0, 0, 0);
      const G = 38;
      const arr = new Float32Array(G * G * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x7aa2ff, size: 0.05 })));
      let t = 0;
      return () => {
        t += 0.07;
        let k = 0;
        for (let i = 0; i < G; i++) {
          for (let j = 0; j < G; j++) {
            const x = (i / (G - 1) - 0.5) * 4.4;
            const z = (j / (G - 1) - 0.5) * 4.4;
            const d1 = Math.hypot(x + 0.8, z);
            const d2 = Math.hypot(x - 0.8, z);
            arr[k++] = x;
            arr[k++] = 0.22 * (Math.sin(5 * d1 - t) + Math.sin(5 * d2 - t));
            arr[k++] = z;
          }
        }
        geo.attributes.position.needsUpdate = true;
      };
    },
  },
];

export interface SimCanvasProps {
  def: SimDef;
  running: boolean;
  onFinish?: () => void;
  resetRef?: React.MutableRefObject<(() => void) | null>;
  className?: string;
}

export function SimCanvas({
  def,
  running,
  onFinish,
  resetRef,
  className = 'w-full h-[150px] block bg-[#0f1320] rounded-[10px] touch-none',
}: SimCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runningRef = useRef(running);
  const onFinishRef = useRef(onFinish);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '250px' }
    );
    io.observe(canvas);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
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

    const built = def.build(scene, camera, () => {
      runningRef.current = false;
      onFinishRef.current?.();
    });
    const step = typeof built === 'function' ? built : built.step;
    if (resetRef) {
      resetRef.current = typeof built === 'function' ? null : built.reset ?? null;
    }
    let animId = 0;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      if (runningRef.current) step();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(animId);
      if (resetRef) resetRef.current = null;
      ro.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [def, inView, resetRef]);

  return <canvas ref={canvasRef} className={className} />;
}

export function SimCard({ def }: { def: SimDef }) {
  const { t, addToPlan, selectedPlanIds } = useAppState();
  const resetRef = useRef<(() => void) | null>(null);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);

  const concept = getConceptById(def.cid);
  const inPlan = selectedPlanIds.includes(def.cid);

  const toggleRun = () => {
    if (finished) {
      resetRef.current?.();
      setFinished(false);
      setRunning(true);
      return;
    }
    setRunning((prev) => !prev);
  };

  const handleAddToPlan = () => {
    addToPlan(def.cid);
    const el = document.getElementById('plan');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-4 flex flex-col shadow-2xs hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors">
      <SimCanvas
        def={def}
        running={running}
        resetRef={resetRef}
        onFinish={() => {
          setRunning(false);
          setFinished(true);
        }}
      />
      <div className="flex items-center justify-between gap-2 mt-3">
        <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">{def.name}</h3>
        {concept && (
          <Link
            href={concept.learnHref}
            className="text-xs font-medium text-brand-700 dark:text-[#7aa2ff] hover:underline flex-shrink-0"
          >
            {t('sim_concept')}
          </Link>
        )}
      </div>
      <div className="text-xs text-stone-600 dark:text-[#8b93a8] mt-1 flex-1">{def.sub}</div>
      <div className="flex flex-wrap gap-2 mt-3">
        <button
          type="button"
          onClick={toggleRun}
          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white dark:bg-[#7aa2ff] dark:text-[#0a0c13] cursor-pointer transition-colors"
        >
          {finished ? '↺ Replay' : running ? t('sim_pause') : t('sim_run')}
        </button>
        {concept && (
          <button
            type="button"
            onClick={handleAddToPlan}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-transparent text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 hover:bg-[#efe7d2] dark:hover:border-[#7aa2ff] dark:hover:bg-transparent cursor-pointer transition-colors"
          >
            {inPlan ? t('sim_in_plan') : t('add_to_plan')}
          </button>
        )}
        <Link
          href={`/simulate/${def.cid}`}
          className="px-3 py-1.5 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-transparent text-stone-700 dark:text-[#c9d1e6] hover:text-stone-900 dark:hover:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors"
        >
          Sandbox →
        </Link>
      </div>
    </div>
  );
}

export function SimulateSection() {
  const { t, isSignedIn, selectedPlanIds } = useAppState();
  const activeSimConcept =
    selectedPlanIds.map((id) => getConceptById(id)).find((c) => c?.hasSim) ??
    getConceptById('gd')!;

  return (
    <section
      id="simulate"
      className="py-14 sm:py-20 scroll-mt-[var(--header-height)] border-t border-[#e5ddc4] dark:border-[#1f2433]"
    >
      <div className="w-full max-w-[1180px] mx-auto px-5">
        <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2.5 text-stone-900 dark:text-[#e8ebf4]">
          {t('nav_sim')}
        </h2>
        <p className="text-stone-600 dark:text-[#8b93a8] mb-8 max-w-[620px]">{t('sim_p')}</p>

        {isSignedIn && (
          <div className="flex flex-wrap justify-between items-center gap-3 bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl px-4 py-3 mb-5 text-sm text-stone-600 dark:text-[#8b93a8]">
            <span>
              Resume: <b className="text-stone-900 dark:text-[#e8ebf4]">Gradient descent</b> · lr = 0.4
            </span>
            <Link
              href="/learn/math-foundations/calculus/gradient-descent"
              className="px-4 py-1.5 rounded-full font-semibold text-xs bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] transition-colors"
            >
              Resume
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SIM_DEFS.map((def) => (
            <SimCard key={def.cid} def={def} />
          ))}
        </div>
      </div>
    </section>
  );
}
