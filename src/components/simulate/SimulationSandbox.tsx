'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { SIMULATIONS, type SimulationId } from '@/lib/simulations';
import { getConceptById, SUBJECTS } from '@/lib/concepts';
import { useAppState } from '@/components/layout/AppStateContext';

interface SimulationSandboxProps {
  simId: SimulationId;
  embed?: boolean;
}

export function SimulationSandbox({ simId, embed = false }: SimulationSandboxProps) {
  const sim = SIMULATIONS[simId];
  const concept = getConceptById(sim.conceptId);
  const { addToPlan, selectedPlanIds } = useAppState();
  const inPlan = selectedPlanIds.includes(sim.conceptId);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runningRef = useRef(true);
  const paramRef = useRef(sim.paramDefault);
  const resetFnRef = useRef<() => void>(() => {});

  const [running, setRunning] = useState(true);
  const [param, setParam] = useState(sim.paramDefault);
  const [readout, setReadout] = useState('');
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  const copyEmbedCode = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://ml204.online';
    const snippet = `<iframe src="${origin}/embed/simulate/${simId}" width="100%" height="420" style="border:0;border-radius:16px;" loading="lazy"></iframe>`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedEmbed(true);
      setTimeout(() => setCopiedEmbed(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  useEffect(() => {
    paramRef.current = param;
  }, [param]);

  useEffect(() => {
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
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);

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

    let step = () => {};
    let frameCount = 0;

    if (simId === 'gd') {
      camera.position.set(0, 3.0, 4.8);
      camera.lookAt(0, 0.2, 0);
      const f = (x: number, z: number) =>
        (x * x + z * z) * 0.22 + 0.1 * Math.sin(3 * x) * Math.cos(3 * z);
      const g = new THREE.PlaneGeometry(4.6, 4.6, 36, 36);
      g.rotateX(-Math.PI / 2);
      const posAttr = g.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        posAttr.setY(i, f(posAttr.getX(i), posAttr.getZ(i)));
      }
      scene.add(
        new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({ color: 0x7aa2ff, wireframe: true, transparent: true, opacity: 0.45 })
        )
      );
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 18, 18),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      scene.add(ball);

      let x = 1.8;
      let z = 0.6;
      const reset = () => {
        const a = Math.random() * Math.PI * 2;
        x = Math.cos(a) * 1.9;
        z = Math.sin(a) * 1.9;
      };
      reset();
      resetFnRef.current = reset;

      step = () => {
        const e = 0.001;
        const gx = (f(x + e, z) - f(x - e, z)) / (2 * e);
        const gz = (f(x, z + e) - f(x, z - e)) / (2 * e);
        const lr = paramRef.current;
        if (Math.hypot(gx, gz) >= 0.015) {
          x = Math.max(-2.2, Math.min(2.2, x - lr * gx));
          z = Math.max(-2.2, Math.min(2.2, z - lr * gz));
        }
        const loss = f(x, z);
        ball.position.set(x, loss + 0.13, z);
        if (frameCount % 5 === 0) {
          setReadout(`w₁ = ${x.toFixed(2)} · w₂ = ${z.toFixed(2)} · Loss = ${loss.toFixed(3)}`);
        }
      };
    } else if (simId === 'orb') {
      camera.position.set(-0.6, 2.8, 4.6);
      camera.lookAt(-0.4, 0, 0);
      scene.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 20, 20),
          new THREE.MeshBasicMaterial({ color: 0xffc86b })
        )
      );
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      scene.add(planet);

      const N = 160;
      const arr = new Float32Array(N * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      scene.add(
        new THREE.Line(
          geo,
          new THREE.LineBasicMaterial({ color: 0x7aa2ff, transparent: true, opacity: 0.7 })
        )
      );

      let a = 0;
      const reset = () => {
        a = 0;
        arr.fill(0);
        geo.attributes.position.needsUpdate = true;
      };
      resetFnRef.current = reset;

      step = () => {
        const e = paramRef.current;
        const A = 1.65;
        const B = A * Math.sqrt(Math.max(0.05, 1 - e * e));
        const C = A * e;
        const x = A * Math.cos(a) - C;
        const z = B * Math.sin(a);
        const r = Math.max(0.25, Math.hypot(x, z));
        a += 0.045 / (r * r);
        planet.position.set(x, 0, z);
        arr.copyWithin(0, 3);
        arr[(N - 1) * 3] = x;
        arr[(N - 1) * 3 + 1] = 0;
        arr[(N - 1) * 3 + 2] = z;
        geo.attributes.position.needsUpdate = true;
        if (frameCount % 6 === 0) {
          setReadout(`r = ${r.toFixed(2)} · e = ${e.toFixed(2)} · v ∝ ${(1 / r).toFixed(2)}`);
        }
      };
    } else if (simId === 'sort') {
      camera.position.set(0, 1.2, 5.4);
      camera.lookAt(0, 0.7, 0);
      const n = 16;
      const bars: THREE.Mesh[] = [];
      const vals: number[] = [];
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 1, 0.2),
          new THREE.MeshBasicMaterial({ color: 0x7aa2ff })
        );
        m.position.x = (i - (n - 1) / 2) * 0.28;
        scene.add(m);
        bars.push(m);
      }

      let i = 0;
      let j = 0;
      let cur = -1;
      let swaps = 0;
      const shuffle = () => {
        vals.length = 0;
        for (let k = 0; k < n; k++) vals.push(0.25 + Math.random() * 1.65);
        i = 0;
        j = 0;
        cur = -1;
        swaps = 0;
      };
      shuffle();
      resetFnRef.current = shuffle;

      step = () => {
        const interval = Math.max(1, 11 - Math.round(paramRef.current));
        if (frameCount % interval === 0 && i < n - 1) {
          if (vals[j] > vals[j + 1]) {
            const tmp = vals[j];
            vals[j] = vals[j + 1];
            vals[j + 1] = tmp;
            swaps++;
          }
          cur = j;
          j++;
          if (j >= n - 1 - i) {
            j = 0;
            i++;
          }
          setReadout(i >= n - 1 ? `Sorted! Total swaps: ${swaps}` : `Pass ${i + 1}/${n - 1} · Swaps: ${swaps}`);
        }
        bars.forEach((m, k) => {
          m.scale.y = vals[k];
          m.position.y = vals[k] / 2;
          (m.material as THREE.MeshBasicMaterial).color.setHex(
            i >= n - 1 ? 0x9ee6b8 : k === cur || k === cur + 1 ? 0xff8fb1 : 0x7aa2ff
          );
        });
      };
    } else {
      camera.position.set(0, 2.7, 4.4);
      camera.lookAt(0, 0, 0);
      const G = 42;
      const arr = new Float32Array(G * G * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x7aa2ff, size: 0.05 })));

      let t = 0;
      resetFnRef.current = () => {
        t = 0;
      };

      step = () => {
        t += 0.07;
        const freq = paramRef.current;
        let k = 0;
        for (let i = 0; i < G; i++) {
          for (let j = 0; j < G; j++) {
            const x = (i / (G - 1) - 0.5) * 4.6;
            const z = (j / (G - 1) - 0.5) * 4.6;
            const d1 = Math.hypot(x + 0.85, z);
            const d2 = Math.hypot(x - 0.85, z);
            arr[k++] = x;
            arr[k++] = 0.22 * (Math.sin(freq * d1 - t) + Math.sin(freq * d2 - t));
            arr[k++] = z;
          }
        }
        geo.attributes.position.needsUpdate = true;
        if (frameCount % 6 === 0) {
          setReadout(`k = ${freq.toFixed(1)} · t = ${t.toFixed(1)}s`);
        }
      };
    }

    let animId = 0;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      frameCount++;
      if (runningRef.current) step();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(animId);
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
  }, [simId]);

  const toggleRun = () => {
    runningRef.current = !runningRef.current;
    setRunning(runningRef.current);
  };

  return (
    <div className={embed ? 'p-3 bg-[#0a0c13] text-[#e8ebf4] min-h-screen' : 'py-12 sm:py-16'}>
      <div className={embed ? 'w-full' : 'w-full max-w-[1100px] mx-auto px-5'}>
        {!embed && (
          <div className="mb-6">
            <div className="flex items-center gap-2 text-xs text-[#8b93a8] mb-2">
              <Link href="/" className="hover:text-[#7aa2ff]">Home</Link>
              <span>/</span>
              <Link href="/simulate" className="hover:text-[#7aa2ff]">Simulate</Link>
              <span>/</span>
              <span className="text-[#e8ebf4]">{sim.name}</span>
            </div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-[clamp(26px,4vw,40px)] font-extrabold text-[#e8ebf4] tracking-tight">
                    {sim.name}
                  </h1>
                  {concept && (
                    <span
                      className="px-2.5 py-0.5 rounded-full text-xs font-semibold border"
                      style={{
                        borderColor: SUBJECTS[concept.subject].css,
                        color: SUBJECTS[concept.subject].css,
                      }}
                    >
                      {concept.subject}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#8b93a8] mt-1 max-w-2xl">{sim.description}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyEmbedCode}
                  className="px-4 py-2 rounded-full text-xs font-semibold border border-[#1f2433] text-[#8b93a8] hover:text-[#e8ebf4] hover:border-[#7aa2ff] cursor-pointer transition-colors"
                >
                  {copiedEmbed ? '✓ Copied iframe' : '</> Copy embed code'}
                </button>
                <button
                  type="button"
                  onClick={() => addToPlan(sim.conceptId)}
                  className="px-4 py-2 rounded-full text-xs font-semibold border border-[#1f2433] text-[#e8ebf4] hover:border-[#7aa2ff] cursor-pointer transition-colors"
                >
                  {inPlan ? '✓ In study plan' : '+ Add to plan'}
                </button>
                {concept && (
                  <Link
                    href={concept.learnHref}
                    className="px-4 py-2 rounded-full text-xs font-semibold bg-[#7aa2ff] text-[#0a0c13] transition-colors"
                  >
                    Read concept →
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Sandbox Canvas + Controls */}
        <div className="bg-[#10131d] border border-[#1f2433] rounded-2xl overflow-hidden">
          <canvas
            ref={canvasRef}
            className={`w-full block bg-[#0b0e17] touch-none ${embed ? 'h-[280px]' : 'h-[360px] sm:h-[440px]'}`}
          />

          <div className="p-4 sm:p-5 border-t border-[#1f2433] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleRun}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#7aa2ff] text-[#0a0c13] cursor-pointer"
                >
                  {running ? '⏸ Pause' : '▶ Run'}
                </button>
                <button
                  type="button"
                  onClick={() => resetFnRef.current()}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold border border-[#1f2433] text-[#e8ebf4] hover:border-[#7aa2ff] cursor-pointer"
                >
                  ↺ Reset
                </button>
              </div>

              {readout && (
                <div className="text-xs font-mono text-[#7aa2ff] tabular-nums">{readout}</div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <label className="text-xs text-[#8b93a8] flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>{sim.paramLabel}</span>
                  <b className="text-[#e8ebf4] font-mono">{param}</b>
                </div>
                <input
                  type="range"
                  min={sim.paramMin}
                  max={sim.paramMax}
                  step={sim.paramStep}
                  value={param}
                  onChange={(e) => setParam(parseFloat(e.target.value))}
                  className="w-full accent-[#7aa2ff] cursor-pointer"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                {sim.presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setParam(p.value)}
                    className={`px-3 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                      param === p.value
                        ? 'bg-[#7aa2ff]/20 border-[#7aa2ff] text-[#7aa2ff] font-semibold'
                        : 'border-[#1f2433] text-[#8b93a8] hover:text-[#e8ebf4]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
