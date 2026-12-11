'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { useAppState } from '@/components/layout/AppStateContext';
import { getConceptById, orderWithPrerequisites } from '@/lib/concepts';
import { useCompletedSlugs } from '@/lib/progress';
import {
  UNIVERSE_GALAXIES,
  UNIVERSE_STATS,
  type UniverseChapter,
  type UniverseGalaxy,
  type UniverseTopic,
} from '@/lib/universe';

type SelectedBody =
  | { kind: 'galaxy'; galaxy: UniverseGalaxy }
  | { kind: 'chapter'; galaxy: UniverseGalaxy; chapter: UniverseChapter }
  | { kind: 'topic'; galaxy: UniverseGalaxy; chapter: UniverseChapter; topic: UniverseTopic };

interface HoveredBody {
  kind: 'Galaxy' | 'Chapter' | 'Topic';
  title: string;
  subtitle: string;
  accent: string;
}

function makeSpriteLabel(text: string, color = '#e8ebf4', scaleX = 3.6) {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 72;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.font = '600 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const clipped = text.length > 28 ? `${text.slice(0, 26)}…` : text;
    const metrics = ctx.measureText(clipped);
    const pillW = Math.min(460, metrics.width + 36);
    const pillH = 44;
    const px = (480 - pillW) / 2;
    const py = (72 - pillH) / 2;

    ctx.fillStyle = 'rgba(10, 12, 19, 0.72)';
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 22);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.fillText(clipped, 240, 37);
  }
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scaleX, scaleX * (72 / 480), 1);
  return { sp, tex, mat };
}

export function LearnSection() {
  const { t, isSignedIn, selectedPlanIds } = useAppState();
  const completedSlugs = useCompletedSlugs();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const resetRef = useRef<() => void>(() => {});
  const selectGalaxyRef = useRef<(galaxyId: string) => void>(() => {});
  const selectChapterRef = useRef<(chapterId: string) => void>(() => {});
  const selectTopicRef = useRef<(topicId: string) => void>(() => {});
  const completedSetRef = useRef<Set<string>>(completedSlugs);

  const [selected, setSelected] = useState<SelectedBody | null>(null);
  const [hovered, setHovered] = useState<HoveredBody | null>(null);

  useEffect(() => {
    completedSetRef.current = completedSlugs;
  }, [completedSlugs]);

  const orderedPlan = orderWithPrerequisites(selectedPlanIds);
  const doneInPlan = orderedPlan.filter((id) => {
    const c = getConceptById(id);
    return c?.tocSlug ? completedSlugs.has(c.tocSlug) : false;
  }).length;
  const planPct = orderedPlan.length > 0 ? Math.round((doneInPlan / orderedPlan.length) * 100) : 0;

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
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 260);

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
    const pickables: THREE.Mesh[] = [];

    // Shared geometries to keep GPU footprint lightweight across all 158 planets
    const galaxyCoreGeo = new THREE.SphereGeometry(0.68, 22, 22);
    const galaxyHaloGeo = new THREE.SphereGeometry(1.35, 18, 18);
    const chapterStarGeo = new THREE.SphereGeometry(0.24, 16, 16);
    const chapterHaloGeo = new THREE.SphereGeometry(0.42, 14, 14);
    const planetGeo = new THREE.SphereGeometry(1, 14, 14);
    const doneRingGeo = new THREE.RingGeometry(1.45, 1.85, 24);
    doneRingGeo.rotateX(Math.PI / 2);
    disposables.push(
      galaxyCoreGeo,
      galaxyHaloGeo,
      chapterStarGeo,
      chapterHaloGeo,
      planetGeo,
      doneRingGeo
    );

    // Universe center beacon
    const centerBeaconGeo = new THREE.OctahedronGeometry(0.45, 1);
    const centerBeaconMat = new THREE.MeshBasicMaterial({
      color: 0x7aa2ff,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const centerBeacon = new THREE.Mesh(centerBeaconGeo, centerBeaconMat);
    scene.add(centerBeacon);
    disposables.push(centerBeaconGeo, centerBeaconMat);

    // Background deep-space starfield
    const starPositions: number[] = [];
    for (let i = 0; i < 650; i++) {
      starPositions.push(
        (Math.random() - 0.5) * 110,
        (Math.random() - 0.5) * 80,
        (Math.random() - 0.5) * 110
      );
    }
    const starFieldGeo = new THREE.BufferGeometry();
    starFieldGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    const starFieldMat = new THREE.PointsMaterial({
      color: 0x8b95bf,
      size: 0.09,
      transparent: true,
      opacity: 0.75,
    });
    scene.add(new THREE.Points(starFieldGeo, starFieldMat));
    disposables.push(starFieldGeo, starFieldMat);

    // Connect the 7 Galaxies along the curriculum path
    const galaxyPathPoints = UNIVERSE_GALAXIES.map((g) => new THREE.Vector3(...g.pos));
    const galaxyPathGeo = new THREE.BufferGeometry().setFromPoints(galaxyPathPoints);
    const galaxyPathMat = new THREE.LineBasicMaterial({
      color: 0x3b4870,
      transparent: true,
      opacity: 0.4,
    });
    scene.add(new THREE.Line(galaxyPathGeo, galaxyPathMat));
    disposables.push(galaxyPathGeo, galaxyPathMat);

    const galaxyNodes: Record<
      string,
      {
        galaxy: UniverseGalaxy;
        pos: THREE.Vector3;
        core: THREE.Mesh;
        haloMat: THREE.MeshBasicMaterial;
      }
    > = {};

    const chapterNodes: Record<
      string,
      {
        galaxy: UniverseGalaxy;
        chapter: UniverseChapter;
        pos: THREE.Vector3;
        star: THREE.Mesh;
        label: THREE.Sprite;
      }
    > = {};

    const topicNodes: Record<
      string,
      {
        galaxy: UniverseGalaxy;
        chapter: UniverseChapter;
        topic: UniverseTopic;
        mesh: THREE.Mesh;
        mat: THREE.MeshBasicMaterial;
        doneRing: THREE.Mesh;
        center: THREE.Vector3;
        angle: number;
        label: THREE.Sprite;
      }
    > = {};

    const doneRingMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    disposables.push(doneRingMat);

    for (const galaxy of UNIVERSE_GALAXIES) {
      const gPos = new THREE.Vector3(...galaxy.pos);

      const coreMat = new THREE.MeshBasicMaterial({ color: galaxy.colorHex });
      const core = new THREE.Mesh(galaxyCoreGeo, coreMat);
      core.position.copy(gPos);
      core.userData = {
        kind: 'galaxy',
        galaxyId: galaxy.id,
        title: `Part ${galaxy.part.number}: ${galaxy.part.title}`,
        subtitle: `${galaxy.chapters.length} chapters · ${galaxy.topicCount} topics`,
        accent: galaxy.accent,
      };
      scene.add(core);
      pickables.push(core);
      disposables.push(coreMat);

      const haloMat = new THREE.MeshBasicMaterial({
        color: galaxy.colorHex,
        transparent: true,
        opacity: 0.16,
      });
      const halo = new THREE.Mesh(galaxyHaloGeo, haloMat);
      halo.position.copy(gPos);
      scene.add(halo);
      disposables.push(haloMat);

      // Galactic ring + dust cloud
      const gRingGeo = new THREE.RingGeometry(
        galaxy.ringRadius - 0.04,
        galaxy.ringRadius + 0.04,
        64
      );
      gRingGeo.rotateX(Math.PI / 2);
      const gRingMat = new THREE.MeshBasicMaterial({
        color: galaxy.colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.22,
      });
      const gRing = new THREE.Mesh(gRingGeo, gRingMat);
      gRing.position.copy(gPos);
      gRing.rotation.set(galaxy.tiltX, 0, galaxy.tiltZ);
      scene.add(gRing);
      disposables.push(gRingGeo, gRingMat);

      // Galactic dust stars around the galaxy core
      const dustPos: number[] = [];
      for (let d = 0; d < 28; d++) {
        const a = (d / 28) * Math.PI * 2 + galaxy.part.number;
        const r = 1.1 + ((d * 17) % 10) * 0.28;
        dustPos.push(
          gPos.x + Math.cos(a) * r,
          gPos.y + (((d * 13) % 7) - 3) * 0.18,
          gPos.z + Math.sin(a) * r
        );
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dustPos, 3));
      const dustMat = new THREE.PointsMaterial({
        color: galaxy.colorHex,
        size: 0.08,
        transparent: true,
        opacity: 0.55,
      });
      scene.add(new THREE.Points(dustGeo, dustMat));
      disposables.push(dustGeo, dustMat);

      // Galaxy Label
      const { sp: gLabel, tex: gTex, mat: gLabelMat } = makeSpriteLabel(
        `${galaxy.part.number}. ${galaxy.part.title}`,
        '#f1f5f9',
        4.4
      );
      gLabel.position.copy(gPos).add(new THREE.Vector3(0, 1.55, 0));
      scene.add(gLabel);
      disposables.push(gTex, gLabelMat);

      galaxyNodes[galaxy.id] = { galaxy, pos: gPos, core, haloMat };

      // Chapters (Star Systems) inside this Galaxy
      for (const chapter of galaxy.chapters) {
        const cPos = new THREE.Vector3(...chapter.pos);

        // Galactic arm line from galaxy core to chapter star
        const armGeo = new THREE.BufferGeometry().setFromPoints([gPos, cPos]);
        const armMat = new THREE.LineBasicMaterial({
          color: galaxy.colorHex,
          transparent: true,
          opacity: 0.25,
        });
        scene.add(new THREE.Line(armGeo, armMat));
        disposables.push(armGeo, armMat);

        const starMat = new THREE.MeshBasicMaterial({ color: galaxy.colorHex });
        const star = new THREE.Mesh(chapterStarGeo, starMat);
        star.position.copy(cPos);
        star.userData = {
          kind: 'chapter',
          galaxyId: galaxy.id,
          chapterId: chapter.id,
          title: chapter.chapter.title,
          subtitle: `${galaxy.part.title} · ${chapter.topics.length} topics`,
          accent: galaxy.accent,
        };
        scene.add(star);
        pickables.push(star);
        disposables.push(starMat);

        const cHaloMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.14,
        });
        const cHalo = new THREE.Mesh(chapterHaloGeo, cHaloMat);
        cHalo.position.copy(cPos);
        scene.add(cHalo);
        disposables.push(cHaloMat);

        // Orbital ring for topic planets around this chapter star
        const orbGeo = new THREE.RingGeometry(
          chapter.orbitRingRadius - 0.014,
          chapter.orbitRingRadius + 0.014,
          36
        );
        orbGeo.rotateX(Math.PI / 2);
        const orbMat = new THREE.MeshBasicMaterial({
          color: galaxy.colorHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.2,
        });
        const orb = new THREE.Mesh(orbGeo, orbMat);
        orb.position.copy(cPos);
        scene.add(orb);
        disposables.push(orbGeo, orbMat);

        const { sp: cLabel, tex: cTex, mat: cLabelMat } = makeSpriteLabel(
          chapter.chapter.title,
          '#e2e8f0',
          2.6
        );
        cLabel.position.copy(cPos).add(new THREE.Vector3(0, 0.58, 0));
        cLabel.visible = false;
        scene.add(cLabel);
        disposables.push(cTex, cLabelMat);

        chapterNodes[chapter.id] = { galaxy, chapter, pos: cPos, star, label: cLabel };

        // Topics (Planets) orbiting this Chapter star
        for (const topic of chapter.topics) {
          const pMat = new THREE.MeshBasicMaterial({
            color: topic.isLive ? galaxy.colorHex : 0x94a3b8,
            transparent: !topic.isLive,
            opacity: topic.isLive ? 1 : 0.52,
          });
          const planet = new THREE.Mesh(planetGeo, pMat);
          const baseScale = topic.isLive ? 0.115 : 0.085;
          planet.scale.setScalar(baseScale);
          planet.userData = {
            kind: 'topic',
            galaxyId: galaxy.id,
            chapterId: chapter.id,
            topicId: topic.id,
            title: topic.sub.title,
            subtitle: `${chapter.chapter.title} · ${topic.isLive ? 'Live' : 'Coming soon'}`,
            accent: galaxy.accent,
          };

          const px = cPos.x + Math.cos(topic.orbitAngle) * topic.orbitRadius;
          const pz = cPos.z + Math.sin(topic.orbitAngle) * topic.orbitRadius;
          const py = cPos.y + Math.sin(topic.orbitTilt) * Math.cos(topic.orbitAngle) * 0.22;
          planet.position.set(px, py, pz);
          scene.add(planet);
          pickables.push(planet);
          disposables.push(pMat);

          const doneRing = new THREE.Mesh(doneRingGeo, doneRingMat);
          doneRing.scale.setScalar(baseScale * 1.15);
          doneRing.position.copy(planet.position);
          doneRing.visible = completedSetRef.current.has(topic.id);
          scene.add(doneRing);

          const { sp: tLabel, tex: tTex, mat: tLabelMat } = makeSpriteLabel(
            topic.sub.title,
            topic.isLive ? '#ffffff' : '#cbd5e1',
            1.95
          );
          tLabel.position.copy(planet.position).add(new THREE.Vector3(0, 0.26, 0));
          tLabel.visible = false;
          scene.add(tLabel);
          disposables.push(tTex, tLabelMat);

          topicNodes[topic.id] = {
            galaxy,
            chapter,
            topic,
            mesh: planet,
            mat: pMat,
            doneRing,
            center: cPos,
            angle: topic.orbitAngle,
            label: tLabel,
          };
        }
      }
    }

    const cam = {
      th: 0.75,
      ph: 1.12,
      r: 25,
      gth: 0.75,
      gph: 1.12,
      gr: 25,
      t: new THREE.Vector3(),
      gt: new THREE.Vector3(),
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let autoOrbit = !reducedMotion;
    let trackedTopicId: string | null = null;

    const updateVisibility = (activeGalaxyId: string | null, activeChapterId: string | null) => {
      Object.values(galaxyNodes).forEach((g) => {
        const focused = !activeGalaxyId || g.galaxy.id === activeGalaxyId;
        g.haloMat.opacity = focused ? (activeGalaxyId === g.galaxy.id ? 0.28 : 0.16) : 0.06;
        g.core.scale.setScalar(activeGalaxyId === g.galaxy.id && !activeChapterId ? 1.25 : 1);
      });
      Object.values(chapterNodes).forEach((c) => {
        c.label.visible = activeGalaxyId === c.galaxy.id && !activeChapterId;
        c.star.scale.setScalar(activeChapterId === c.chapter.id ? 1.35 : 1);
      });
      Object.values(topicNodes).forEach((tp) => {
        tp.label.visible = activeChapterId === tp.chapter.id;
      });
    };

    const selectGalaxy = (galaxyId: string) => {
      const g = galaxyNodes[galaxyId];
      if (!g) return;
      trackedTopicId = null;
      cam.gt.copy(g.pos);
      cam.gr = 8.4;
      autoOrbit = false;
      updateVisibility(galaxyId, null);
      setSelected({ kind: 'galaxy', galaxy: g.galaxy });
    };

    const selectChapter = (chapterId: string) => {
      const ch = chapterNodes[chapterId];
      if (!ch) return;
      trackedTopicId = null;
      cam.gt.copy(ch.pos);
      cam.gr = 3.5;
      autoOrbit = false;
      updateVisibility(ch.galaxy.id, chapterId);
      setSelected({ kind: 'chapter', galaxy: ch.galaxy, chapter: ch.chapter });
    };

    const selectTopic = (topicId: string) => {
      const tp = topicNodes[topicId];
      if (!tp) return;
      trackedTopicId = topicId;
      cam.gt.copy(tp.mesh.position);
      cam.gr = 2.0;
      autoOrbit = false;
      updateVisibility(tp.galaxy.id, tp.chapter.id);
      setSelected({
        kind: 'topic',
        galaxy: tp.galaxy,
        chapter: tp.chapter,
        topic: tp.topic,
      });
    };

    selectGalaxyRef.current = selectGalaxy;
    selectChapterRef.current = selectChapter;
    selectTopicRef.current = selectTopic;

    resetRef.current = () => {
      trackedTopicId = null;
      cam.gt.set(0, 0, 0);
      cam.gr = 25;
      autoOrbit = !reducedMotion;
      updateVisibility(null, null);
      setSelected(null);
    };

    let down = false;
    let lx = 0;
    let ly = 0;
    let moved = 0;
    const rc = new THREE.Raycaster();

    const pickAt = (clientX: number, clientY: number) => {
      const b = canvas.getBoundingClientRect();
      const m = new THREE.Vector2(
        ((clientX - b.left) / b.width) * 2 - 1,
        -((clientY - b.top) / b.height) * 2 + 1
      );
      rc.setFromCamera(m, camera);
      return rc.intersectObjects(pickables, false)[0]?.object ?? null;
    };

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
      if (down) {
        const dx = e.clientX - lx;
        const dy = e.clientY - ly;
        lx = e.clientX;
        ly = e.clientY;
        moved += Math.abs(dx) + Math.abs(dy);
        cam.gth -= dx * 0.006;
        cam.gph = Math.max(0.28, Math.min(2.85, cam.gph - dy * 0.006));
        autoOrbit = false;
        return;
      }

      if (e.pointerType === 'mouse') {
        const hit = pickAt(e.clientX, e.clientY);
        if (hit?.userData?.kind) {
          canvas.style.cursor = 'pointer';
          const ud = hit.userData as {
            kind: 'galaxy' | 'chapter' | 'topic';
            title: string;
            subtitle: string;
            accent: string;
          };
          setHovered({
            kind: ud.kind === 'galaxy' ? 'Galaxy' : ud.kind === 'chapter' ? 'Chapter' : 'Topic',
            title: ud.title,
            subtitle: ud.subtitle,
            accent: ud.accent,
          });
        } else {
          canvas.style.cursor = 'grab';
          setHovered(null);
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      if (down && moved < 6) {
        const hit = pickAt(e.clientX, e.clientY);
        const ud = hit?.userData as
          | { kind?: string; galaxyId?: string; chapterId?: string; topicId?: string }
          | undefined;
        if (ud?.kind === 'galaxy' && ud.galaxyId) {
          selectGalaxy(ud.galaxyId);
        } else if (ud?.kind === 'chapter' && ud.chapterId) {
          selectChapter(ud.chapterId);
        } else if (ud?.kind === 'topic' && ud.topicId) {
          selectTopic(ud.topicId);
        }
      }
      down = false;
    };

    const onLeave = () => {
      setHovered(null);
      canvas.style.cursor = 'grab';
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onLeave);

    let animId = 0;
    const loop = () => {
      animId = requestAnimationFrame(loop);

      if (!reducedMotion) {
        centerBeacon.rotation.y += 0.005;
        centerBeacon.rotation.x += 0.003;

        Object.entries(topicNodes).forEach(([id, tp]) => {
          // Pause orbit of the currently locked topic so camera stays steady on it
          if (id !== trackedTopicId) {
            tp.angle += tp.topic.orbitSpeed;
          }
          const px = tp.center.x + Math.cos(tp.angle) * tp.topic.orbitRadius;
          const pz = tp.center.z + Math.sin(tp.angle) * tp.topic.orbitRadius;
          const py =
            tp.center.y + Math.sin(tp.topic.orbitTilt) * Math.cos(tp.angle) * 0.22;
          tp.mesh.position.set(px, py, pz);
          tp.doneRing.position.set(px, py, pz);
          tp.label.position.set(px, py + 0.26, pz);
        });
      }

      // Sync completion rings with latest user progress
      const doneSet = completedSetRef.current;
      Object.entries(topicNodes).forEach(([id, tp]) => {
        const isDone = doneSet.has(id);
        tp.doneRing.visible = isDone;
        const baseScale = tp.topic.isLive ? 0.115 : 0.085;
        tp.mesh.scale.setScalar(id === trackedTopicId ? baseScale * 1.45 : baseScale);
      });

      if (trackedTopicId && topicNodes[trackedTopicId]) {
        cam.gt.copy(topicNodes[trackedTopicId].mesh.position);
      }

      if (autoOrbit) cam.gth += 0.0018;
      cam.th += (cam.gth - cam.th) * 0.08;
      cam.ph += (cam.gph - cam.ph) * 0.08;
      cam.r += (cam.gr - cam.r) * 0.065;
      cam.t.lerp(cam.gt, 0.065);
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
      canvas.removeEventListener('pointerleave', onLeave);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  const activeGalaxy = selected?.galaxy ?? null;
  const activeChapter =
    selected?.kind === 'chapter' || selected?.kind === 'topic' ? selected.chapter : null;
  const activeTopic = selected?.kind === 'topic' ? selected.topic : null;

  return (
    <section
      id="learn"
      className="py-14 sm:py-20 scroll-mt-[var(--header-height)] border-t border-[#e5ddc4] dark:border-[#1f2433]"
    >
      <div className="w-full max-w-[1180px] mx-auto px-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2 text-stone-900 dark:text-[#e8ebf4]">
              {t('nav_learn')}
            </h2>
            <p className="text-stone-600 dark:text-[#8b93a8] max-w-[650px]">{t('map_p')}</p>
          </div>
          <Link
            href="/learn"
            className="self-start sm:self-auto px-4 py-2 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors shrink-0"
          >
            Browse full directory →
          </Link>
        </div>

        {isSignedIn && (
          <div className="flex flex-wrap justify-between items-center gap-3 bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl px-4 py-3 mb-5 text-sm text-stone-600 dark:text-[#8b93a8]">
            <span>
              Study plan progress:{' '}
              <b className="text-stone-900 dark:text-[#e8ebf4]">
                {doneInPlan}/{orderedPlan.length} ({planPct}%)
              </b>
            </span>
            <Link
              href="/learn"
              className="px-4 py-1.5 rounded-full font-semibold text-xs bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] transition-colors"
            >
              {t('cont')}
            </Link>
          </div>
        )}

        {/* 3D Curriculum Universe */}
        <div
          id="map3d-box"
          className="scroll-mt-[calc(var(--header-height)+16px)] relative border border-[#dbd1b5] dark:border-[#1f2433] rounded-[20px] overflow-hidden shadow-sm"
          style={{
            background:
              'radial-gradient(ellipse at center, #11162b 0%, #070910 70%, #04050a 100%)',
          }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-[380px] sm:h-[min(72vh,600px)] block cursor-grab active:cursor-grabbing touch-pan-y lg:touch-none"
          />

          {/* Cosmic Breadcrumb & Zoom Bar */}
          <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => resetRef.current()}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                  !selected
                    ? 'bg-[#7aa2ff] text-[#0a0c13] border-[#7aa2ff] font-semibold'
                    : 'bg-[#0a0c13]/85 text-[#e8ebf4] border-[#1f2433] hover:border-[#7aa2ff]'
                }`}
              >
                <span>🌌 Universe</span>
                <span className="opacity-75">
                  ({UNIVERSE_STATS.galaxyCount} · {UNIVERSE_STATS.chapterCount} ·{' '}
                  {UNIVERSE_STATS.topicCount})
                </span>
              </button>

              {activeGalaxy && (
                <>
                  <span className="text-[#5c6480]">/</span>
                  <button
                    type="button"
                    onClick={() => selectGalaxyRef.current(activeGalaxy.id)}
                    style={{
                      borderColor: !activeChapter ? activeGalaxy.accent : '#1f2433',
                      color: !activeChapter ? activeGalaxy.accent : '#e8ebf4',
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-[#0a0c13]/85 hover:opacity-90 transition-colors cursor-pointer font-medium"
                  >
                    <span>{activeGalaxy.part.icon}</span>
                    <span className="truncate max-w-[160px]">{activeGalaxy.part.title}</span>
                  </button>
                </>
              )}

              {activeChapter && (
                <>
                  <span className="text-[#5c6480]">/</span>
                  <button
                    type="button"
                    onClick={() => selectChapterRef.current(activeChapter.id)}
                    style={{
                      borderColor: !activeTopic ? activeChapter.accent : '#1f2433',
                      color: !activeTopic ? activeChapter.accent : '#e8ebf4',
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-[#0a0c13]/85 hover:opacity-90 transition-colors cursor-pointer font-medium"
                  >
                    <span className="truncate max-w-[160px]">{activeChapter.chapter.title}</span>
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => resetRef.current()}
              className="pointer-events-auto shrink-0 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-xs font-semibold border border-[#1f2433] bg-[#0a0c13]/85 text-[#e8ebf4] hover:border-[#7aa2ff] cursor-pointer transition-colors whitespace-nowrap"
            >
              {t('zoom_out')}
            </button>
          </div>

          {/* Hover Tooltip */}
          {hovered && (
            <div className="pointer-events-none hidden sm:flex items-center gap-2 absolute left-3.5 bottom-3.5 bg-[#0a0c13]/88 border border-[#1f2433] rounded-xl px-3 py-2 backdrop-blur-md">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: hovered.accent }}
              />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#8b93a8]">
                  {hovered.kind}
                </div>
                <div className="text-xs font-semibold text-[#e8ebf4] truncate max-w-[240px]">
                  {hovered.title}
                </div>
                <div className="text-[11px] text-[#8b93a8] truncate max-w-[240px]">
                  {hovered.subtitle}
                </div>
              </div>
            </div>
          )}

          {/* Cosmic Inspector Panel */}
          {selected && (
            <div className="absolute right-3.5 bottom-3.5 w-[min(315px,calc(100%-28px))] max-h-[calc(100%-70px)] overflow-y-auto bg-[#10131d]/94 border border-[#1f2433] rounded-[16px] p-4 backdrop-blur-md shadow-xl">
              {selected.kind === 'galaxy' && (
                <div className="space-y-3">
                  <div>
                    <div
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: selected.galaxy.accent }}
                    >
                      {selected.galaxy.part.icon} Galaxy · Part {selected.galaxy.part.number}
                    </div>
                    <h4 className="text-base font-bold text-[#e8ebf4] mt-0.5">
                      {selected.galaxy.part.title}
                    </h4>
                    <p className="text-xs text-[#8b93a8] mt-0.5">
                      {selected.galaxy.chapters.length} star systems (chapters) ·{' '}
                      {selected.galaxy.topicCount} planets (topics)
                    </p>
                  </div>

                  <div className="space-y-1 max-h-[155px] overflow-y-auto pr-1">
                    {selected.galaxy.chapters.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => selectChapterRef.current(ch.id)}
                        className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#0b0e17]/80 hover:bg-[#161c2e] border border-[#1f2433] text-xs text-[#e8ebf4] transition-colors cursor-pointer"
                      >
                        <span className="truncate">{ch.chapter.title}</span>
                        <span className="text-[11px] text-[#8b93a8] shrink-0 tabular-nums">
                          {ch.topics.length}
                        </span>
                      </button>
                    ))}
                  </div>

                  <Link
                    href={selected.galaxy.href}
                    className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-semibold text-[#0a0c13]"
                    style={{ backgroundColor: selected.galaxy.accent }}
                  >
                    Explore Part {selected.galaxy.part.number} →
                  </Link>
                </div>
              )}

              {selected.kind === 'chapter' && (
                <div className="space-y-3">
                  <div>
                    <div
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: selected.chapter.accent }}
                    >
                      ★ Star System · Part {selected.galaxy.part.number}
                    </div>
                    <h4 className="text-base font-bold text-[#e8ebf4] mt-0.5">
                      {selected.chapter.chapter.title}
                    </h4>
                    <p className="text-xs text-[#8b93a8] mt-0.5">
                      {selected.chapter.topics.length} topic planets orbiting
                    </p>
                  </div>

                  <div className="space-y-1 max-h-[165px] overflow-y-auto pr-1">
                    {selected.chapter.topics.map((tp) => {
                      const isDone = completedSlugs.has(tp.id);
                      return (
                        <button
                          key={tp.id}
                          type="button"
                          onClick={() => selectTopicRef.current(tp.id)}
                          className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#0b0e17]/80 hover:bg-[#161c2e] border border-[#1f2433] text-xs text-[#e8ebf4] transition-colors cursor-pointer"
                        >
                          <span className="truncate">{tp.sub.title}</span>
                          <span className="text-[10px] shrink-0">
                            {isDone ? '✅' : tp.isLive ? '●' : '○'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <Link
                    href={selected.chapter.href}
                    className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-semibold text-[#0a0c13]"
                    style={{ backgroundColor: selected.chapter.accent }}
                  >
                    Open Chapter →
                  </Link>
                </div>
              )}

              {selected.kind === 'topic' && (
                <div className="space-y-3">
                  <div>
                    <div
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: selected.topic.accent }}
                    >
                      🪐 Planet · {selected.chapter.chapter.title}
                    </div>
                    <h4 className="text-base font-bold text-[#e8ebf4] mt-0.5 leading-snug">
                      {selected.topic.sub.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-[#8b93a8]">
                      <span>~{selected.topic.sub.estimatedMinutes ?? 7} min</span>
                      <span>·</span>
                      <span>{selected.topic.isLive ? 'Live lesson' : 'Upcoming lesson'}</span>
                      {completedSlugs.has(selected.topic.id) && (
                        <>
                          <span>·</span>
                          <span className="text-emerald-400 font-semibold">✓ Completed</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={selected.topic.href}
                      className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-semibold text-[#0a0c13]"
                      style={{ backgroundColor: selected.topic.accent }}
                    >
                      {t('open_scene')} →
                    </Link>
                    <button
                      type="button"
                      onClick={() => selectChapterRef.current(selected.chapter.id)}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold border border-[#1f2433] text-[#c9d1e6] hover:border-[#7aa2ff] cursor-pointer"
                    >
                      Back to system
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Accessible Cosmic Navigator (Galaxies -> Chapters -> Topics) */}
        <div aria-label="Curriculum universe navigator" className="mt-3.5 space-y-2">
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-xs text-stone-600 dark:text-[#8b93a8] mr-1">
              Jump to galaxy:
            </span>
            <button
              type="button"
              onClick={() => resetRef.current()}
              className={`px-2.5 py-1 rounded-full border text-xs transition-colors cursor-pointer ${
                !selected
                  ? 'bg-stone-900 text-white border-stone-900 dark:bg-[#7aa2ff] dark:text-[#0a0c13] dark:border-[#7aa2ff] font-semibold'
                  : 'bg-[#fcfaf3] dark:bg-[#10131d] border-[#dbd1b5] dark:border-[#1f2433] text-stone-700 dark:text-[#8b93a8] hover:border-brand-400'
              }`}
            >
              🌌 All ({UNIVERSE_STATS.topicCount})
            </button>
            {UNIVERSE_GALAXIES.map((g) => {
              const isSel = activeGalaxy?.id === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => selectGalaxyRef.current(g.id)}
                  style={
                    isSel
                      ? {
                          borderColor: g.accent,
                          backgroundColor: `${g.accent}22`,
                          color: g.accent,
                        }
                      : undefined
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs transition-colors cursor-pointer ${
                    isSel
                      ? 'font-semibold'
                      : 'bg-[#fcfaf3] dark:bg-[#10131d] border-[#dbd1b5] dark:border-[#1f2433] text-stone-700 dark:text-[#8b93a8] hover:text-stone-900 dark:hover:text-[#e8ebf4]'
                  }`}
                >
                  <i className="w-2 h-2 rounded-full" style={{ backgroundColor: g.accent }} />
                  <span>
                    {g.part.number}. {g.part.title}
                  </span>
                </button>
              );
            })}
          </div>

          {activeGalaxy && (
            <div className="flex flex-wrap gap-1.5 items-center pl-1">
              <span className="text-xs text-stone-500 dark:text-[#8b93a8] mr-1">Chapters:</span>
              {activeGalaxy.chapters.map((ch) => {
                const isSel = activeChapter?.id === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => selectChapterRef.current(ch.id)}
                    className={`px-2.5 py-1 rounded-full border text-xs transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-stone-900 text-white border-stone-900 dark:bg-[#e8ebf4] dark:text-[#0a0c13] dark:border-[#e8ebf4] font-semibold'
                        : 'bg-[#fcfaf3] dark:bg-[#10131d] border-[#dbd1b5] dark:border-[#1f2433] text-stone-700 dark:text-[#8b93a8] hover:border-brand-400'
                    }`}
                  >
                    {ch.chapter.title} ({ch.topics.length})
                  </button>
                );
              })}
            </div>
          )}

          {activeChapter && (
            <div className="flex flex-wrap gap-1.5 items-center pl-1">
              <span className="text-xs text-stone-500 dark:text-[#8b93a8] mr-1">Topics:</span>
              {activeChapter.topics.map((tp) => {
                const isSel = activeTopic?.id === tp.id;
                return (
                  <button
                    key={tp.id}
                    type="button"
                    onClick={() => selectTopicRef.current(tp.id)}
                    style={
                      isSel
                        ? {
                            borderColor: tp.accent,
                            backgroundColor: `${tp.accent}26`,
                            color: tp.accent,
                          }
                        : undefined
                    }
                    className={`px-2.5 py-1 rounded-full border text-xs transition-colors cursor-pointer ${
                      isSel
                        ? 'font-semibold'
                        : 'bg-[#fcfaf3] dark:bg-[#10131d] border-[#dbd1b5] dark:border-[#1f2433] text-stone-700 dark:text-[#8b93a8] hover:border-brand-400'
                    }`}
                  >
                    {tp.sub.title}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
