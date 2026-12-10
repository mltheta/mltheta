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

interface ClassPoint3D {
  x1: number;
  x2: number;
  label: 0 | 1;
}

type DatasetId = 'standard' | 'tilted';

const DATASETS: Record<DatasetId, ClassPoint3D[]> = {
  standard: [
    { x1: -1.6, x2: -1.4, label: 0 },
    { x1: -1.2, x2: -0.5, label: 0 },
    { x1: -0.7, x2: -1.2, label: 0 },
    { x1: -0.4, x2: 0.2, label: 0 },
    { x1: -1.5, x2: 0.6, label: 0 },
    { x1: 0.1, x2: -0.9, label: 0 },
    { x1: 0.5, x2: 0.9, label: 1 },
    { x1: 0.9, x2: -0.1, label: 1 },
    { x1: 1.3, x2: 0.6, label: 1 },
    { x1: 1.6, x2: 1.4, label: 1 },
    { x1: 0.2, x2: 1.5, label: 1 },
    { x1: 1.4, x2: -0.8, label: 1 },
  ],
  tilted: [
    { x1: -1.5, x2: 1.4, label: 0 },
    { x1: -1.1, x2: 0.7, label: 0 },
    { x1: -0.4, x2: 1.3, label: 0 },
    { x1: -0.8, x2: -0.2, label: 0 },
    { x1: 0.1, x2: 1.1, label: 0 },
    { x1: -1.6, x2: 0.1, label: 0 },
    { x1: 0.5, x2: -0.7, label: 1 },
    { x1: 1.2, x2: -1.3, label: 1 },
    { x1: 1.5, x2: -0.2, label: 1 },
    { x1: 0.9, x2: 0.2, label: 1 },
    { x1: 1.6, x2: -1.5, label: 1 },
    { x1: 0.0, x2: -1.2, label: 1 },
  ],
};

function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

/**
 * Clips the line w1*x1 + w2*x2 + b = 0 to the square [-D, D]^2.
 */
function clipDecisionLine(
  w1: number,
  w2: number,
  b: number,
  D: number
): [[number, number], [number, number]] | null {
  const hits: [number, number][] = [];
  const eps = 1e-6;

  if (Math.abs(w2) > eps) {
    for (const x1 of [-D, D]) {
      const x2 = -(w1 * x1 + b) / w2;
      if (x2 >= -D - eps && x2 <= D + eps) {
        hits.push([x1, Math.max(-D, Math.min(D, x2))]);
      }
    }
  }
  if (Math.abs(w1) > eps) {
    for (const x2 of [-D, D]) {
      const x1 = -(w2 * x2 + b) / w1;
      if (x1 >= -D - eps && x1 <= D + eps) {
        hits.push([Math.max(-D, Math.min(D, x1)), x2]);
      }
    }
  }

  // Deduplicate near-identical corner hits
  const unique: [number, number][] = [];
  for (const h of hits) {
    if (!unique.some((u) => Math.hypot(u[0] - h[0], u[1] - h[1]) < 1e-3)) {
      unique.push(h);
    }
  }
  if (unique.length < 2) return null;
  return [unique[0], unique[1]];
}

function fitLogisticGD(pts: ClassPoint3D[]): [number, number, number] {
  let w1 = 0.5;
  let w2 = 0.5;
  let b = 0;
  const lr = 0.25;
  const n = pts.length;
  for (let step = 0; step < 250; step++) {
    let gw1 = 0;
    let gw2 = 0;
    let gb = 0;
    for (const p of pts) {
      const pred = sigmoid(w1 * p.x1 + w2 * p.x2 + b);
      const err = pred - p.label;
      gw1 += err * p.x1;
      gw2 += err * p.x2;
      gb += err;
    }
    w1 -= (lr * gw1) / n;
    w2 -= (lr * gw2) / n;
    b -= (lr * gb) / n;
  }
  return [
    Math.max(-3.5, Math.min(3.5, Number(w1.toFixed(2)))),
    Math.max(-3.5, Math.min(3.5, Number(w2.toFixed(2)))),
    Math.max(-2.5, Math.min(2.5, Number(b.toFixed(2)))),
  ];
}

export function LogisticRegression3DFigure() {
  const [datasetId, setDatasetId] = useState<DatasetId>('standard');
  const [w1, setW1] = useState<number>(1.8);
  const [w2, setW2] = useState<number>(1.5);
  const [b, setB] = useState<number>(-0.2);
  const [showBoundary, setShowBoundary] = useState<boolean>(true);
  const [showDrops, setShowDrops] = useState<boolean>(true);

  const points = DATASETS[datasetId];
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const yScale = 1.85;
  const DOMAIN = 2.2;

  const { bceLoss, accuracy } = useMemo(() => {
    let totalLoss = 0;
    let correct = 0;
    for (const p of points) {
      const prob = Math.min(1 - 1e-7, Math.max(1e-7, sigmoid(w1 * p.x1 + w2 * p.x2 + b)));
      totalLoss += -(p.label * Math.log(prob) + (1 - p.label) * Math.log(1 - prob));
      if ((prob >= 0.5 ? 1 : 0) === p.label) correct++;
    }
    return {
      bceLoss: totalLoss / points.length,
      accuracy: (correct / points.length) * 100,
    };
  }, [points, w1, w2, b]);

  const syncScene = useCallback(
    (
      pts: ClassPoint3D[],
      cw1: number,
      cw2: number,
      cb: number,
      boundaryVis: boolean,
      dropsVis: boolean
    ) => {
      const group = dynamicGroupRef.current;
      if (!group) return;

      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        disposeObject3D(child);
      }

      // 1. Sigmoid probability surface P(y=1 | x1, x2)
      const surface = createSurfaceGroup({
        fn: (x1, x2) => sigmoid(cw1 * x1 + cw2 * x2 + cb),
        xRange: [-DOMAIN, DOMAIN],
        yRange: [-DOMAIN, DOMAIN],
        segments: 50,
        heightScale: yScale,
        maxHeight: 1.2,
        wireframe: true,
      });
      group.add(surface);

      // 2. P = 0.5 boundary contour & translucent threshold plane
      if (boundaryVis) {
        const halfPlaneGeo = new THREE.PlaneGeometry(DOMAIN * 2, DOMAIN * 2);
        const halfPlaneMat = new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.08,
          side: THREE.DoubleSide,
        });
        const halfPlane = new THREE.Mesh(halfPlaneGeo, halfPlaneMat);
        halfPlane.rotation.x = -Math.PI / 2;
        halfPlane.position.y = 0.5 * yScale;
        group.add(halfPlane);

        const seg = clipDecisionLine(cw1, cw2, cb, DOMAIN);
        if (seg) {
          const [pA, pB] = seg;
          const start3 = new THREE.Vector3(pA[0], 0.5 * yScale + 0.012, pA[1]);
          const end3 = new THREE.Vector3(pB[0], 0.5 * yScale + 0.012, pB[1]);
          const dir = new THREE.Vector3().subVectors(end3, start3);
          const len = dir.length();
          if (len > 1e-4) {
            const tubeGeo = new THREE.CylinderGeometry(0.028, 0.028, len, 10);
            const tubeMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
            const tube = new THREE.Mesh(tubeGeo, tubeMat);
            tube.position.copy(start3).addScaledVector(dir, 0.5);
            tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
            group.add(tube);

            // Floor projection of w1*x1 + w2*x2 + b = 0
            const floorGeo = new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(pA[0], 0.012, pA[1]),
              new THREE.Vector3(pB[0], 0.012, pB[1]),
            ]);
            group.add(
              new THREE.Line(
                floorGeo,
                new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.65 })
              )
            );
          }
        }
      }

      // 3. Class 0 (y=0) & Class 1 (y=1) 3D points + probability drops
      const sphereGeo = new THREE.SphereGeometry(0.085, 16, 16);
      const class0Mat = new THREE.MeshStandardMaterial({ color: 0x2563eb });
      const class1Mat = new THREE.MeshStandardMaterial({ color: 0xe11d48 });
      const okDropMat = new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.7 });
      const badDropMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.9 });

      for (const p of pts) {
        const py = p.label * yScale;
        const prob = sigmoid(cw1 * p.x1 + cw2 * p.x2 + cb);
        const surfY = prob * yScale;
        const sphere = new THREE.Mesh(sphereGeo, p.label === 1 ? class1Mat : class0Mat);
        sphere.position.set(p.x1, py, p.x2);
        group.add(sphere);

        if (dropsVis) {
          const isCorrect = (prob >= 0.5 ? 1 : 0) === p.label;
          const dropGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(p.x1, py, p.x2),
            new THREE.Vector3(p.x1, surfY, p.x2),
          ]);
          group.add(new THREE.Line(dropGeo, isCorrect ? okDropMat : badDropMat));
        }
      }
    },
    []
  );

  const handleSetup = useCallback(
    (ctx: ThreeSceneContext) => {
      const grid = createReferenceGrid(5.2, 10);
      ctx.scene.add(grid);

      const dyn = new THREE.Group();
      dynamicGroupRef.current = dyn;
      ctx.scene.add(dyn);

      syncScene(points, w1, w2, b, showBoundary, showDrops);

      return () => {
        disposeObject3D(grid);
        disposeObject3D(dyn);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    syncScene(points, w1, w2, b, showBoundary, showDrops);
  }, [points, w1, w2, b, showBoundary, showDrops, syncScene]);

  return (
    <FigureBox
      title="3D Sigmoid Probability Surface: P(y = 1 | x₁, x₂) = σ(w₁x₁ + w₂x₂ + b)"
      caption="Orbit to see how two features form a smooth 3D probability ramp from 0 (blue points) to 1 (red points). The emerald line marks the P = 0.5 decision boundary where w₁x₁ + w₂x₂ + b = 0."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'w₁', value: w1.toFixed(2), color: '#a5b4fc' },
            { label: 'w₂', value: w2.toFixed(2), color: '#a5b4fc' },
            { label: 'b', value: b.toFixed(2), color: '#a5b4fc' },
            { label: 'BCE Loss', value: bceLoss.toFixed(3), color: '#fbbf24' },
            { label: 'Accuracy', value: `${accuracy.toFixed(0)}%`, color: '#34d399' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <Presets
            presets={[
              {
                label: 'Sharp Boundary',
                onApply: () => {
                  setDatasetId('standard');
                  setW1(2.8);
                  setW2(2.4);
                  setB(-0.2);
                },
              },
              {
                label: 'Soft Margin',
                onApply: () => {
                  setDatasetId('standard');
                  setW1(0.65);
                  setW2(0.55);
                  setB(0.0);
                },
              },
              {
                label: 'Tilted',
                onApply: () => {
                  setDatasetId('tilted');
                  setW1(2.0);
                  setW2(-1.7);
                  setB(0.2);
                },
              },
              {
                label: 'Auto-Fit BCE',
                onApply: () => {
                  const [fw1, fw2, fb] = fitLogisticGD(points);
                  setW1(fw1);
                  setW2(fw2);
                  setB(fb);
                },
              },
            ]}
            onReset={() => {
              setDatasetId('standard');
              setW1(1.8);
              setW2(1.5);
              setB(-0.2);
              setShowBoundary(true);
              setShowDrops(true);
            }}
          />

          <div className="flex flex-wrap items-center gap-3">
            <Slider label="w₁" value={w1} min={-3.5} max={3.5} step={0.1} onChange={setW1} />
            <Slider label="w₂" value={w2} min={-3.5} max={3.5} step={0.1} onChange={setW2} />
            <Slider label="b" value={b} min={-2.5} max={2.5} step={0.1} onChange={setB} />
            <Toggle label="P = 0.5 Boundary" value={showBoundary} onChange={setShowBoundary} />
            <Toggle label="Error Drops" value={showDrops} onChange={setShowDrops} />
          </div>
        </div>
      }
    >
      <ThreeCanvas
        onSetup={handleSetup}
        cameraPosition={[4.8, 3.6, 4.8]}
        target={[0, 0.75, 0]}
        height={360}
      />
    </FigureBox>
  );
}
