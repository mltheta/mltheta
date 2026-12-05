'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { useAppState } from '@/components/layout/AppStateContext';
import {
  CONCEPTS,
  CONCEPT_LINKS,
  SUBJECTS,
  getConceptById,
  orderWithPrerequisites,
  type SubjectId,
} from '@/lib/concepts';
import { useCompletedSlugs } from '@/lib/progress';

interface SelectedNodeInfo {
  id: string;
  name: string;
  sub: SubjectId;
  pre: string[];
  next: string[];
  href: string;
}

function makeSpriteLabel(text: string, color = '#cfd5e6') {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.font = '600 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(text, 160, 42);
  }
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(3, 0.6, 1);
  return { sp, tex, mat };
}

const SUBJECT_HREFS: Record<SubjectId, string> = {
  Math: '/learn/math-foundations',
  AI: '/learn/classical-ml',
  CS: '/learn/programming-and-tools',
  Physics: '/simulate',
};

function SubjectCard({ subjectId }: { subjectId: SubjectId }) {
  const meta = SUBJECTS[subjectId];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [inView, setInView] = useState(false);
  const count = CONCEPTS.filter((c) => c.subject === subjectId).length;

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
    camera.position.z = 4.5;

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

    let geo: THREE.BufferGeometry;
    if (subjectId === 'Math') geo = new THREE.IcosahedronGeometry(1.3, 1);
    else if (subjectId === 'AI') geo = new THREE.OctahedronGeometry(1.5, 1);
    else if (subjectId === 'CS') geo = new THREE.BoxGeometry(1.8, 1.8, 1.8, 2, 2, 2);
    else geo = new THREE.TorusGeometry(1.1, 0.4, 12, 32);

    const mat = new THREE.MeshBasicMaterial({ color: meta.colorHex, wireframe: true });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    let animId = 0;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      mesh.rotation.y += 0.01;
      mesh.rotation.x += 0.006;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, [meta.colorHex, subjectId, inView]);

  return (
    <a
      href="#map3d-box"
      className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl overflow-hidden hover:-translate-y-1 hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-all block shadow-2xs"
    >
      <canvas ref={canvasRef} className="w-full h-[120px] block bg-[#0f1320]" />
      <div className="p-3.5">
        <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">{meta.id}</h3>
        <small className="text-xs text-stone-600 dark:text-[#8b93a8]">{count} concepts</small>
        <div>
          <span
            className="inline-block mt-1.5 text-xs px-2.5 py-0.5 rounded-full border"
            style={{ borderColor: meta.css, color: meta.css }}
          >
            {meta.level}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function LearnSection() {
  const { lang, t, isSignedIn, selectedPlanIds } = useAppState();
  const completedSlugs = useCompletedSlugs();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const resetRef = useRef<() => void>(() => {});
  const selectNodeRef = useRef<(id: string) => void>(() => {});
  const [selected, setSelected] = useState<SelectedNodeInfo | null>(null);

  const orderedPlan = orderWithPrerequisites(selectedPlanIds);
  const doneInPlan = orderedPlan.filter((id) => {
    const c = getConceptById(id);
    return c?.tocSlug ? completedSlugs.has(c.tocSlug) : false;
  }).length;
  const planPct = orderedPlan.length > 0 ? Math.round((doneInPlan / orderedPlan.length) * 100) : 0;
  const nextId =
    orderedPlan.find((id) => {
      const c = getConceptById(id);
      return !c?.tocSlug || !completedSlugs.has(c.tocSlug);
    }) ?? orderedPlan[0];
  const nextConcept = (nextId ? getConceptById(nextId) : null) ?? getConceptById('bp')!;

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
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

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

    const disposables: { dispose: () => void }[] = [];
    const meshes: THREE.Mesh[] = [];
    const cnt: Record<string, number> = {};
    const byId: Record<
      string,
      {
        p: THREE.Vector3;
        m: THREE.Mesh;
        name: string;
        sub: SubjectId;
        href: string;
        pre: string[];
        next: string[];
        haloMat: THREE.MeshBasicMaterial;
        halo: THREE.Mesh;
      }
    > = {};

    CONCEPTS.forEach((concept, i) => {
      const k = (cnt[concept.subject] = (cnt[concept.subject] || 0) + 1);
      const S = SUBJECTS[concept.subject];
      const a = k * 2.4 + i;
      const rad = 1.2 + (((k * 37) % 10) / 10) * 2;
      const p = new THREE.Vector3(
        S.clusterPos[0] + Math.cos(a) * rad,
        S.clusterPos[1] + Math.sin(a * 1.3) * 1.6,
        S.clusterPos[2] + Math.sin(a) * rad
      );

      const nodeGeo = new THREE.SphereGeometry(0.28, 20, 20);
      const nodeMat = new THREE.MeshBasicMaterial({ color: S.colorHex });
      const m = new THREE.Mesh(nodeGeo, nodeMat);
      m.position.copy(p);
      m.userData = { id: concept.id };
      scene.add(m);
      meshes.push(m);
      disposables.push(nodeGeo, nodeMat);

      const haloGeo = new THREE.SphereGeometry(0.5, 16, 16);
      const haloMat = new THREE.MeshBasicMaterial({
        color: S.colorHex,
        transparent: true,
        opacity: 0.12,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.copy(p);
      scene.add(halo);
      disposables.push(haloGeo, haloMat);

      const { sp, tex, mat } = makeSpriteLabel(concept.name);
      sp.position.copy(p).add(new THREE.Vector3(0, 0.7, 0));
      scene.add(sp);
      disposables.push(tex, mat);

      byId[concept.id] = {
        p,
        m,
        name: concept.name,
        sub: concept.subject,
        href: concept.learnHref,
        pre: [],
        next: [],
        haloMat,
        halo,
      };
    });

    CONCEPT_LINKS.forEach(([a, b]) => {
      if (!byId[a] || !byId[b]) return;
      byId[b].pre.push(byId[a].name);
      byId[a].next.push(byId[b].name);
      const lineGeo = new THREE.BufferGeometry().setFromPoints([byId[a].p, byId[b].p]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x4a5478,
        transparent: true,
        opacity: 0.55,
      });
      scene.add(new THREE.Line(lineGeo, lineMat));
      disposables.push(lineGeo, lineMat);
    });

    // Highlight root nodes with no prerequisites
    Object.values(byId)
      .filter((n) => n.pre.length === 0)
      .forEach((n) => {
        n.haloMat.opacity = 0.3;
        n.halo.scale.setScalar(1.4);
      });

    // Background starfield
    const sp: number[] = [];
    for (let i = 0; i < 300; i++) {
      sp.push((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const starMat = new THREE.PointsMaterial({ color: 0x6a7399, size: 0.06 });
    scene.add(new THREE.Points(starGeo, starMat));
    disposables.push(starGeo, starMat);

    const cam = {
      th: 0.6,
      ph: 1.25,
      r: 15,
      gth: 0.6,
      gph: 1.25,
      gr: 15,
      t: new THREE.Vector3(),
      gt: new THREE.Vector3(),
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let auto = !reducedMotion;

    const selectNode = (id: string) => {
      const n = byId[id];
      if (!n) return;
      cam.gt.copy(n.p);
      cam.gr = 5;
      auto = false;
      Object.entries(byId).forEach(([k, v]) => v.m.scale.setScalar(k === id ? 1.6 : 1));
      setSelected({
        id,
        name: n.name,
        sub: n.sub,
        pre: n.pre,
        next: n.next,
        href: n.href,
      });
    };
    selectNodeRef.current = selectNode;

    resetRef.current = () => {
      cam.gt.set(0, 0, 0);
      cam.gr = 15;
      auto = !reducedMotion;
      setSelected(null);
      Object.values(byId).forEach((v) => v.m.scale.setScalar(1));
    };

    let down = false;
    let lx = 0;
    let ly = 0;
    let moved = 0;

    const onDown = (e: PointerEvent) => {
      down = true;
      lx = e.clientX;
      ly = e.clientY;
      moved = 0;
      if (e.pointerType === 'mouse') {
        canvas.setPointerCapture(e.pointerId);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      cam.gth -= dx * 0.006;
      cam.gph = Math.max(0.3, Math.min(2.8, cam.gph - dy * 0.006));
      auto = false;
    };
    const onUp = (e: PointerEvent) => {
      if (down && moved < 5) {
        const b = canvas.getBoundingClientRect();
        const m = new THREE.Vector2(
          ((e.clientX - b.left) / b.width) * 2 - 1,
          -((e.clientY - b.top) / b.height) * 2 + 1
        );
        const rc = new THREE.Raycaster();
        rc.setFromCamera(m, camera);
        const hit = rc.intersectObjects(meshes)[0];
        if (hit?.object?.userData?.id) {
          selectNode(hit.object.userData.id);
        }
      }
      down = false;
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    let animId = 0;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      if (auto) cam.gth += 0.0025;
      cam.th += (cam.gth - cam.th) * 0.08;
      cam.ph += (cam.gph - cam.ph) * 0.08;
      cam.r += (cam.gr - cam.r) * 0.06;
      cam.t.lerp(cam.gt, 0.06);
      camera.position.set(
        cam.t.x + cam.r * Math.sin(cam.ph) * Math.cos(cam.th),
        cam.t.y + cam.r * Math.cos(cam.ph),
        cam.t.z + cam.r * Math.sin(cam.ph) * Math.sin(cam.th)
      );
      camera.lookAt(cam.t);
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
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <section id="learn" className="py-14 sm:py-20 scroll-mt-[var(--header-height)] border-t border-[#e5ddc4] dark:border-[#1f2433]">
      <div className="w-full max-w-[1180px] mx-auto px-5">
        <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2.5 text-stone-900 dark:text-[#e8ebf4]">
          {t('nav_learn')}
        </h2>
        <p className="text-stone-600 dark:text-[#8b93a8] mb-8 max-w-[620px]">{t('map_p')}</p>

        {isSignedIn && (
          <div className="flex flex-wrap justify-between items-center gap-3 bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl px-4 py-3 mb-5 text-sm text-stone-600 dark:text-[#8b93a8]">
            <span>
              Continue reading: <b className="text-stone-900 dark:text-[#e8ebf4]">Backprop</b> (60%) · Suggested next:{' '}
              <b className="text-stone-900 dark:text-[#e8ebf4]">Attention</b>
            </span>
            <Link
              href="/learn"
              className="px-4 py-1.5 rounded-full font-semibold text-xs bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] transition-colors"
            >
              {t('cont')}
            </Link>
          </div>
        )}

        {/* 3D Concept Map */}
        <div
          id="map3d-box"
          className="scroll-mt-[calc(var(--header-height)+16px)] relative border border-[#dbd1b5] dark:border-[#1f2433] rounded-[20px] overflow-hidden shadow-sm"
          style={{ background: 'radial-gradient(ellipse at center, #12172a, #080a11)' }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-[340px] sm:h-[min(70vh,580px)] block cursor-grab active:cursor-grabbing touch-pan-y lg:touch-none"
          />

          {/* Legend & Zoom out bar */}
          <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex gap-1.5 sm:gap-2 flex-wrap text-xs">
              {Object.values(SUBJECTS).map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1.5 bg-[#0a0c13]/80 px-2.5 py-1 rounded-full border border-[#1f2433] text-[#e8ebf4]"
                >
                  <i className="w-2 h-2 rounded-full" style={{ background: s.css }} />
                  {s.id}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => resetRef.current()}
              className="pointer-events-auto shrink-0 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-xs font-semibold border border-[#1f2433] bg-[#0a0c13]/80 text-[#e8ebf4] hover:border-[#7aa2ff] cursor-pointer transition-colors whitespace-nowrap"
            >
              {t('zoom_out')}
            </button>
          </div>

          {/* Inspector panel */}
          {selected && (
            <div className="absolute right-3.5 bottom-3.5 w-[min(280px,calc(100%-28px))] bg-[#10131d]/92 border border-[#1f2433] rounded-[14px] p-4 backdrop-blur-md">
              <h4 className="text-base font-bold text-[#e8ebf4]">{selected.name}</h4>
              <small className="text-xs text-[#8b93a8] block mt-0.5 mb-2">{selected.sub}</small>
              <p className="text-xs text-[#8b93a8] mb-3 leading-relaxed">
                {lang === 'bn' ? 'আগে: ' : 'Before: '}
                <b className="text-[#e8ebf4]">
                  {selected.pre.length
                    ? selected.pre.join(', ')
                    : lang === 'bn'
                    ? 'কিছু না, এখান থেকে শুরু'
                    : 'None, start here'}
                </b>
                <br />
                {lang === 'bn' ? 'পরে: ' : 'After: '}
                <b className="text-[#e8ebf4]">
                  {selected.next.length ? selected.next.join(', ') : '—'}
                </b>
              </p>
              <Link
                href={selected.href}
                className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-semibold bg-[#7aa2ff] text-[#0a0c13]"
              >
                {t('open_scene')}
              </Link>
            </div>
          )}
        </div>

        {/* Accessible Concept Index for Keyboard & Mobile */}
        <div
          aria-label="Concept map index"
          className="mt-3 flex flex-wrap gap-1.5 items-center"
        >
          <span className="text-xs text-[#8b93a8] mr-1">Jump to concept:</span>
          {CONCEPTS.map((c) => {
            const isSel = selected?.id === c.id;
            const color = SUBJECTS[c.subject].css;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectNodeRef.current(c.id)}
                style={{
                  borderColor: isSel ? color : '#1f2433',
                  backgroundColor: isSel ? `${color}22` : '#10131d',
                  color: isSel ? color : '#8b93a8',
                }}
                className="px-2.5 py-1 rounded-full border text-xs hover:text-[#e8ebf4] transition-colors cursor-pointer"
              >
                {lang === 'bn' ? c.nameBn : c.name}
              </button>
            );
          })}
        </div>

        {/* Subjects */}
        <h3 className="text-xl font-bold text-stone-900 dark:text-[#e8ebf4] mt-10 mb-4">{t('subj_h')}</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {(['Math', 'AI', 'CS', 'Physics'] as SubjectId[]).map((sid) => (
            <SubjectCard key={sid} subjectId={sid} />
          ))}
        </div>
      </div>
    </section>
  );
}
