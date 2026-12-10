'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { FigureBox } from '@/components/figures/FigureBox';
import {
  LiveValuesPanel,
  Presets,
  Slider,
  Toggle,
} from '@/components/figures/FigureControls';
import { ThreeCanvas, type ThreeSceneContext } from '@/components/figures/three/ThreeCanvas';
import {
  createReferenceGrid,
  createSurfaceGroup,
  disposeObject3D,
} from '@/components/figures/three/surface3d';

interface Point3D {
  x1: number;
  x2: number;
  y: number;
}

interface Tree2DNode {
  isLeaf: boolean;
  value: number;
  feature?: 'x1' | 'x2';
  threshold?: number;
  left?: Tree2DNode;
  right?: Tree2DNode;
}

type Preset3DId = 'saddle' | 'slope' | 'noisy' | 'shrinkage';

const DATASETS_3D: Record<Preset3DId, Point3D[]> = {
  saddle: [
    { x1: -1.6, x2: -1.6, y: 0.2 },
    { x1: -1.6, x2: 0.0, y: 1.5 },
    { x1: -1.6, x2: 1.6, y: 0.2 },
    { x1: -0.6, x2: -1.2, y: -0.7 },
    { x1: -0.6, x2: 0.5, y: 0.4 },
    { x1: 0.0, x2: -1.6, y: -1.3 },
    { x1: 0.0, x2: 0.0, y: 0.2 },
    { x1: 0.0, x2: 1.6, y: -1.3 },
    { x1: 0.6, x2: -0.5, y: 0.3 },
    { x1: 0.6, x2: 1.2, y: -0.7 },
    { x1: 1.6, x2: -1.6, y: 0.2 },
    { x1: 1.6, x2: 0.0, y: 1.5 },
    { x1: 1.6, x2: 1.6, y: 0.2 },
  ],
  slope: [
    { x1: -1.6, x2: -1.4, y: -1.5 },
    { x1: -1.2, x2: 0.8, y: -0.3 },
    { x1: -0.6, x2: -0.9, y: -0.8 },
    { x1: -0.2, x2: 1.4, y: 0.8 },
    { x1: 0.3, x2: -0.4, y: 0.1 },
    { x1: 0.8, x2: 1.1, y: 1.3 },
    { x1: 1.3, x2: -1.2, y: 0.4 },
    { x1: 1.6, x2: 1.5, y: 2.0 },
  ],
  noisy: [
    { x1: -1.6, x2: -1.2, y: -0.9 },
    { x1: -1.1, x2: 1.3, y: 1.7 },
    { x1: -0.7, x2: -0.5, y: 0.9 },
    { x1: -0.2, x2: 0.8, y: -0.6 },
    { x1: 0.2, x2: -1.4, y: 0.4 },
    { x1: 0.7, x2: 0.4, y: 1.9 },
    { x1: 1.2, x2: -0.9, y: -0.8 },
    { x1: 1.5, x2: 1.4, y: 1.4 },
    { x1: 0.0, x2: 0.0, y: -1.1 },
  ],
  shrinkage: [
    { x1: -1.6, x2: -1.5, y: -1.2 },
    { x1: -1.0, x2: 1.0, y: 0.4 },
    { x1: -0.5, x2: -0.7, y: -0.2 },
    { x1: 0.1, x2: 0.4, y: 0.6 },
    { x1: 0.7, x2: 1.4, y: 1.5 },
    { x1: 1.2, x2: -0.9, y: 0.6 },
    { x1: 1.6, x2: 1.3, y: 1.9 },
  ],
};

function mean(vals: number[]): number {
  return vals.length === 0 ? 0 : vals.reduce((s, v) => s + v, 0) / vals.length;
}

function sse(vals: number[]): number {
  if (vals.length === 0) return 0;
  const m = mean(vals);
  return vals.reduce((s, v) => s + (v - m) ** 2, 0);
}

interface Obs2D {
  x1: number;
  x2: number;
  r: number;
}

function fitTree2D(obs: Obs2D[], depth: number, maxDepth: number): Tree2DNode {
  const value = mean(obs.map((o) => o.r));
  if (depth >= maxDepth || obs.length < 2) {
    return { isLeaf: true, value };
  }

  let bestSSE = sse(obs.map((o) => o.r));
  let bestFeature: 'x1' | 'x2' | null = null;
  let bestThreshold = 0;
  let bestLeft: Obs2D[] = [];
  let bestRight: Obs2D[] = [];

  for (const feature of ['x1', 'x2'] as const) {
    const sorted = [...obs].sort((a, b) => a[feature] - b[feature]);
    for (let i = 0; i < sorted.length - 1; i++) {
      if (Math.abs(sorted[i + 1][feature] - sorted[i][feature]) < 1e-6) continue;
      const t = (sorted[i][feature] + sorted[i + 1][feature]) / 2;
      const left = sorted.slice(0, i + 1);
      const right = sorted.slice(i + 1);
      const splitSSE = sse(left.map((o) => o.r)) + sse(right.map((o) => o.r));
      if (splitSSE < bestSSE - 1e-9) {
        bestSSE = splitSSE;
        bestFeature = feature;
        bestThreshold = t;
        bestLeft = left;
        bestRight = right;
      }
    }
  }

  if (!bestFeature) return { isLeaf: true, value };

  return {
    isLeaf: false,
    value,
    feature: bestFeature,
    threshold: bestThreshold,
    left: fitTree2D(bestLeft, depth + 1, maxDepth),
    right: fitTree2D(bestRight, depth + 1, maxDepth),
  };
}

function predictTree2D(node: Tree2DNode, x1: number, x2: number): number {
  if (node.isLeaf || !node.feature || node.threshold === undefined) return node.value;
  const val = node.feature === 'x1' ? x1 : x2;
  return val <= node.threshold ? predictTree2D(node.left!, x1, x2) : predictTree2D(node.right!, x1, x2);
}

export function GradientBoosting3DFigure() {
  const [presetId, setPresetId] = useState<Preset3DId>('saddle');
  const [stages, setStages] = useState<number>(6);
  const [lr, setLr] = useState<number>(0.35);
  const [maxDepth, setMaxDepth] = useState<number>(2);
  const [showResiduals, setShowResiduals] = useState<boolean>(true);

  const points = DATASETS_3D[presetId];
  const dynamicGroupRef = useRef<THREE.Group | null>(null);

  const model = useMemo(() => {
    const f0 = mean(points.map((p) => p.y));
    let preds = points.map(() => f0);
    const trees: Tree2DNode[] = [];

    for (let m = 0; m < stages; m++) {
      const obs: Obs2D[] = points.map((p, i) => ({
        x1: p.x1,
        x2: p.x2,
        r: p.y - preds[i],
      }));
      const tree = fitTree2D(obs, 0, maxDepth);
      trees.push(tree);
      preds = points.map((p, i) => preds[i] + lr * predictTree2D(tree, p.x1, p.x2));
    }

    const mse = mean(points.map((p, i) => (p.y - preds[i]) ** 2));
    const meanAbsR = mean(points.map((p, i) => Math.abs(p.y - preds[i])));

    const predict = (x1: number, x2: number) => {
      let y = f0;
      for (const t of trees) y += lr * predictTree2D(t, x1, x2);
      return y;
    };

    return { f0, mse, meanAbsR, predict };
  }, [points, stages, lr, maxDepth]);

  const yScale = 0.8;

  const syncScene = useCallback(
    (pts: Point3D[], predictFn: (x1: number, x2: number) => number, residualsVis: boolean) => {
      const group = dynamicGroupRef.current;
      if (!group) return;

      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        disposeObject3D(child);
      }

      const surface = createSurfaceGroup({
        fn: (x1, x2) => predictFn(x1, x2) + 1.8,
        xRange: [-2.0, 2.0],
        yRange: [-2.0, 2.0],
        segments: 44,
        heightScale: yScale,
        maxHeight: 5.0,
        wireframe: true,
      });
      surface.position.y = -1.8 * yScale;
      group.add(surface);

      const sphereGeo = new THREE.SphereGeometry(0.085, 16, 16);
      const sphereMat = new THREE.MeshStandardMaterial({ color: 0xf97316 });
      const resPosMat = new THREE.LineBasicMaterial({ color: 0x10b981 });
      const resNegMat = new THREE.LineBasicMaterial({ color: 0xef4444 });

      for (const p of pts) {
        const py = p.y * yScale;
        const predY = predictFn(p.x1, p.x2) * yScale;
        const m = new THREE.Mesh(sphereGeo, sphereMat);
        m.position.set(p.x1, py, p.x2);
        group.add(m);

        if (residualsVis) {
          const lineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(p.x1, py, p.x2),
            new THREE.Vector3(p.x1, predY, p.x2),
          ]);
          group.add(new THREE.Line(lineGeo, p.y >= predictFn(p.x1, p.x2) ? resPosMat : resNegMat));
        }
      }
    },
    []
  );

  const handleSetup = useCallback(
    (ctx: ThreeSceneContext) => {
      const grid = createReferenceGrid(5.0, 10);
      grid.position.y = -1.55;
      ctx.scene.add(grid);

      const dyn = new THREE.Group();
      dynamicGroupRef.current = dyn;
      ctx.scene.add(dyn);

      syncScene(points, model.predict, showResiduals);

      return () => {
        disposeObject3D(grid);
        disposeObject3D(dyn);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    syncScene(points, model.predict, showResiduals);
  }, [points, model, showResiduals, syncScene]);

  return (
    <FigureBox
      title="3D Gradient Boosting Surface: Stage-Wise Terraces Fₘ(x₁, x₂)"
      caption="Orbit to see how sequential axis-aligned decision trees build a 3D stepped surface Fₘ(x₁, x₂) that bends toward the orange targets, shrinking positive (green) and negative (red) residuals at each boosting round."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'Stages m', value: `${stages}`, color: '#a5b4fc' },
            { label: 'η', value: lr.toFixed(2), color: '#7dd3fc' },
            { label: 'Depth', value: `${maxDepth}`, color: '#c4b5fd' },
            { label: 'MSE', value: model.mse.toFixed(3), color: '#fbbf24' },
            { label: 'Mean |rᵢ|', value: model.meanAbsR.toFixed(3), color: '#34d399' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <Presets
            presets={[
              {
                label: 'Smooth Saddle',
                onApply: () => {
                  setPresetId('saddle');
                  setStages(8);
                  setLr(0.3);
                  setMaxDepth(2);
                },
              },
              {
                label: 'Diagonal Slope',
                onApply: () => {
                  setPresetId('slope');
                  setStages(6);
                  setLr(0.4);
                  setMaxDepth(1);
                },
              },
              {
                label: 'Noisy Overfit',
                onApply: () => {
                  setPresetId('noisy');
                  setStages(18);
                  setLr(0.85);
                  setMaxDepth(3);
                },
              },
              {
                label: 'Tiny Shrinkage',
                onApply: () => {
                  setPresetId('shrinkage');
                  setStages(12);
                  setLr(0.1);
                  setMaxDepth(2);
                },
              },
            ]}
            onReset={() => {
              setPresetId('saddle');
              setStages(6);
              setLr(0.35);
              setMaxDepth(2);
              setShowResiduals(true);
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Slider
              label="Stages (m)"
              value={stages}
              min={0}
              max={20}
              step={1}
              formatValue={(v) => `${Math.round(v)}`}
              onChange={(v) => setStages(Math.round(v))}
            />
            <Slider
              label="Learning Rate (η)"
              value={lr}
              min={0.05}
              max={1.0}
              step={0.05}
              onChange={(v) => setLr(Math.round(v * 20) / 20)}
            />
            <Slider
              label="Max Depth"
              value={maxDepth}
              min={1}
              max={3}
              step={1}
              formatValue={(v) => `${Math.round(v)}`}
              onChange={(v) => setMaxDepth(Math.round(v))}
            />
            <Toggle label="Residuals" value={showResiduals} onChange={setShowResiduals} />
          </div>
        </div>
      }
    >
      <ThreeCanvas
        onSetup={handleSetup}
        cameraPosition={[4.6, 3.6, 4.6]}
        target={[0, 0.1, 0]}
        height={360}
      />
    </FigureBox>
  );
}
