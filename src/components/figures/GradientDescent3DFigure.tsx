'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { FigureBox } from '@/components/figures/FigureBox';
import {
  LiveValuesPanel,
  PlayControls,
  Presets,
  Slider,
  Toggle,
} from '@/components/figures/FigureControls';
import { ThreeCanvas, type ThreeSceneContext } from '@/components/figures/three/ThreeCanvas';
import {
  createReferenceGrid,
  createSurfaceGroup,
  createTrailLine,
  disposeObject3D,
} from '@/components/figures/three/surface3d';

type LandscapeId = 'bowl' | 'ravine' | 'saddle' | 'valleys';

interface LandscapeConfig {
  id: LandscapeId;
  label: string;
  fn: (w1: number, w2: number) => number;
  grad: (w1: number, w2: number) => [number, number];
  start: [number, number];
  defaultLr: number;
  heightScale: number;
}

const LANDSCAPES: Record<LandscapeId, LandscapeConfig> = {
  bowl: {
    id: 'bowl',
    label: 'Convex Bowl',
    fn: (w1, w2) => 0.5 * (w1 * w1 + w2 * w2),
    grad: (w1, w2) => [w1, w2],
    start: [-2.0, 1.8],
    defaultLr: 0.15,
    heightScale: 0.52,
  },
  ravine: {
    id: 'ravine',
    label: 'Steep Ravine',
    fn: (w1, w2) => 0.15 * w1 * w1 + 1.4 * w2 * w2,
    grad: (w1, w2) => [0.3 * w1, 2.8 * w2],
    start: [-2.1, 1.45],
    defaultLr: 0.25,
    heightScale: 0.42,
  },
  saddle: {
    id: 'saddle',
    label: 'Saddle Point',
    fn: (w1, w2) =>
      0.35 * w1 * w1 - 0.35 * w2 * w2 + 0.08 * (w1 ** 4 + w2 ** 4) + 1.2,
    grad: (w1, w2) => [
      0.7 * w1 + 0.32 * w1 ** 3,
      -0.7 * w2 + 0.32 * w2 ** 3,
    ],
    start: [-1.9, 0.25],
    defaultLr: 0.15,
    heightScale: 0.5,
  },
  valleys: {
    id: 'valleys',
    label: 'Two Valleys',
    fn: (w1, w2) =>
      0.35 * (w1 * w1 - 1.4) ** 2 + 0.5 * w2 * w2 + 0.15 * w1 + 0.3,
    grad: (w1, w2) => [
      1.4 * w1 * (w1 * w1 - 1.4) + 0.15,
      w2,
    ],
    start: [0.15, 1.8],
    defaultLr: 0.12,
    heightScale: 0.5,
  },
};

const DOMAIN_RANGE: [number, number] = [-2.4, 2.4];
const BALL_RADIUS = 0.09;
const MAX_HISTORY = 250;

export function GradientDescent3DFigure() {
  const [landscapeId, setLandscapeId] = useState<LandscapeId>('ravine');
  const landscape = LANDSCAPES[landscapeId];

  const [pos, setPos] = useState<[number, number]>(landscape.start);
  const [lr, setLr] = useState<number>(landscape.defaultLr);
  const [playing, setPlaying] = useState(false);
  const [steps, setSteps] = useState(0);
  const [showWireframe, setShowWireframe] = useState(true);
  const [showGradient, setShowGradient] = useState(true);
  const [history, setHistory] = useState<[number, number][]>([landscape.start]);

  // Refs to imperative Three.js objects
  const sceneCtxRef = useRef<ThreeSceneContext | null>(null);
  const surfaceGroupRef = useRef<THREE.Group | null>(null);
  const ballRef = useRef<THREE.Mesh | null>(null);
  const arrowRef = useRef<THREE.ArrowHelper | null>(null);
  const trailUpdateRef = useRef<((pts: [number, number, number][]) => void) | null>(null);

  const [w1, w2] = pos;
  const currentLoss = landscape.fn(w1, w2);
  const [g1, g2] = landscape.grad(w1, w2);

  const toScenePoint = useCallback(
    (x: number, z: number, cfg: LandscapeConfig): [number, number, number] => {
      const clampedY = Math.min(8, cfg.fn(x, z)) * cfg.heightScale;
      return [x, clampedY + BALL_RADIUS * 0.85, z];
    },
    []
  );

  // Build / rebuild surface when landscape or wireframe changes
  const rebuildSurface = useCallback(
    (ctx: ThreeSceneContext, cfg: LandscapeConfig, wireframe: boolean) => {
      if (surfaceGroupRef.current) {
        ctx.scene.remove(surfaceGroupRef.current);
        disposeObject3D(surfaceGroupRef.current);
      }
      const group = createSurfaceGroup({
        fn: cfg.fn,
        xRange: DOMAIN_RANGE,
        yRange: DOMAIN_RANGE,
        segments: 56,
        heightScale: cfg.heightScale,
        maxHeight: 8,
        wireframe,
      });
      surfaceGroupRef.current = group;
      ctx.scene.add(group);
    },
    []
  );

  // Sync ball, trail, and -gradient arrow whenever state updates
  const syncMarkers = useCallback(
    (
      curPos: [number, number],
      curHist: [number, number][],
      cfg: LandscapeConfig,
      gradVisible: boolean
    ) => {
      const [bx, by, bz] = toScenePoint(curPos[0], curPos[1], cfg);
      if (ballRef.current) {
        ballRef.current.position.set(bx, by, bz);
      }
      if (trailUpdateRef.current) {
        const pts = curHist.map(([hx, hz]) => {
          const [px, py, pz] = toScenePoint(hx, hz, cfg);
          return [px, py + 0.01, pz] as [number, number, number];
        });
        trailUpdateRef.current(pts);
      }
      if (arrowRef.current) {
        const [dx, dz] = cfg.grad(curPos[0], curPos[1]);
        const dir = new THREE.Vector3(-dx, 0, -dz);
        const len = dir.length();
        arrowRef.current.visible = gradVisible && len > 0.02;
        if (arrowRef.current.visible) {
          dir.normalize();
          arrowRef.current.position.set(bx, by + 0.02, bz);
          arrowRef.current.setDirection(dir);
          const arrowLen = Math.min(1.1, Math.max(0.2, len * 0.35));
          arrowRef.current.setLength(arrowLen, 0.16, 0.09);
        }
      }
    },
    [toScenePoint]
  );

  const handleSetup = useCallback(
    (ctx: ThreeSceneContext) => {
      sceneCtxRef.current = ctx;

      const grid = createReferenceGrid(5.4, 12);
      ctx.scene.add(grid);

      rebuildSurface(ctx, landscape, showWireframe);

      const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 24, 24);
      const ballMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0x9a3412,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.1,
      });
      const ball = new THREE.Mesh(ballGeo, ballMat);
      ballRef.current = ball;
      ctx.scene.add(ball);

      const trail = createTrailLine(MAX_HISTORY, 0xf97316);
      trailUpdateRef.current = trail.updatePoints;
      ctx.scene.add(trail.line);

      const arrow = new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 0, 0),
        0.5,
        0xef4444,
        0.16,
        0.09
      );
      arrowRef.current = arrow;
      ctx.scene.add(arrow);

      syncMarkers(pos, history, landscape, showGradient);

      return () => {
        if (surfaceGroupRef.current) disposeObject3D(surfaceGroupRef.current);
        disposeObject3D(grid);
        ballGeo.dispose();
        ballMat.dispose();
        trail.line.geometry.dispose();
        (trail.line.material as THREE.Material).dispose();
        arrow.dispose();
        sceneCtxRef.current = null;
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Rebuild surface when preset or wireframe toggles
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    rebuildSurface(ctx, landscape, showWireframe);
  }, [landscape, showWireframe, rebuildSurface]);

  // Update markers when position, history, or gradient toggle changes
  useEffect(() => {
    syncMarkers(pos, history, landscape, showGradient);
  }, [pos, history, landscape, showGradient, syncMarkers]);

  const stepOnce = useCallback(() => {
    setPos((prev) => {
      const [px, pz] = prev;
      const [gx, gz] = landscape.grad(px, pz);
      const nx = Math.max(-3.2, Math.min(3.2, px - lr * gx));
      const nz = Math.max(-3.2, Math.min(3.2, pz - lr * gz));
      if (Math.hypot(nx - px, nz - pz) < 1e-4) {
        setPlaying(false);
        return prev;
      }
      const next: [number, number] = [nx, nz];
      setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), next]);
      setSteps((s) => s + 1);
      return next;
    });
  }, [landscape, lr]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(stepOnce, 140);
    return () => clearTimeout(timer);
  }, [playing, pos, stepOnce]);

  const selectLandscape = (id: LandscapeId, customLr?: number) => {
    const cfg = LANDSCAPES[id];
    setPlaying(false);
    setLandscapeId(id);
    setPos(cfg.start);
    setHistory([cfg.start]);
    setSteps(0);
    setLr(customLr ?? cfg.defaultLr);
  };

  const handleReset = () => {
    setPlaying(false);
    setPos(landscape.start);
    setHistory([landscape.start]);
    setSteps(0);
  };

  return (
    <FigureBox
      title="3D Loss Landscape — Gradient Descent in 2 Parameters"
      caption="Orbit the 3D surface to see how two weights (w₁, w₂) descend together. Try Steep Ravine and raise α to watch zig-zagging, or Saddle Point to see how gradients flatten near a saddle."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'w₁', value: w1.toFixed(3), color: '#fb923c' },
            { label: 'w₂', value: w2.toFixed(3), color: '#fb923c' },
            { label: 'Loss', value: currentLoss.toFixed(3), color: '#a5b4fc' },
            { label: '∂L/∂w₁', value: g1.toFixed(3), color: '#f87171' },
            { label: '∂L/∂w₂', value: g2.toFixed(3), color: '#f87171' },
            { label: 'Steps', value: steps, color: '#34d399' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <Presets
            presets={[
              { label: 'Convex Bowl', onApply: () => selectLandscape('bowl') },
              { label: 'Steep Ravine', onApply: () => selectLandscape('ravine') },
              { label: 'Saddle Point', onApply: () => selectLandscape('saddle') },
              { label: 'Two Valleys', onApply: () => selectLandscape('valleys') },
            ]}
            onReset={handleReset}
            onBreakIt={() => selectLandscape('ravine', 0.68)}
          />
          <div className="flex flex-wrap items-center gap-3">
            <PlayControls
              playing={playing}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onStep={stepOnce}
              onReset={handleReset}
            />
            <Slider
              label="Learning rate α"
              value={lr}
              min={0.02}
              max={0.72}
              step={0.01}
              onChange={(v) => {
                setPlaying(false);
                setLr(v);
              }}
            />
            <Toggle
              label="Wireframe"
              value={showWireframe}
              onChange={setShowWireframe}
            />
            <Toggle
              label="-∇L Arrow"
              value={showGradient}
              onChange={setShowGradient}
            />
          </div>
        </div>
      }
    >
      <ThreeCanvas onSetup={handleSetup} height={370} />
    </FigureBox>
  );
}
