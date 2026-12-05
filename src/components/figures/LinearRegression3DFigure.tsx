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
import { createReferenceGrid, disposeObject3D } from '@/components/figures/three/surface3d';

interface Point3D {
  x1: number;
  x2: number;
  y: number;
}

const DATASETS: Record<'clean' | 'tilted' | 'noisy', Point3D[]> = {
  clean: [
    { x1: -1.8, x2: -1.5, y: -1.2 },
    { x1: -1.2, x2: 1.0, y: 0.1 },
    { x1: -0.6, x2: -0.8, y: -0.1 },
    { x1: 0.0, x2: 0.2, y: 0.7 },
    { x1: 0.6, x2: 1.4, y: 1.7 },
    { x1: 1.2, x2: -1.0, y: 0.8 },
    { x1: 1.6, x2: 0.8, y: 2.0 },
    { x1: 1.9, x2: 1.7, y: 2.6 },
  ],
  tilted: [
    { x1: -1.8, x2: 1.5, y: 1.8 },
    { x1: -1.1, x2: 0.6, y: 1.0 },
    { x1: -0.5, x2: -1.2, y: -0.8 },
    { x1: 0.2, x2: 1.3, y: 1.4 },
    { x1: 0.8, x2: -0.5, y: 0.0 },
    { x1: 1.4, x2: 0.9, y: 1.0 },
    { x1: 1.8, x2: -1.4, y: -1.1 },
  ],
  noisy: [
    { x1: -1.7, x2: -1.2, y: -0.4 },
    { x1: -1.0, x2: 1.3, y: 0.9 },
    { x1: -0.4, x2: -0.7, y: 0.5 },
    { x1: 0.1, x2: 0.5, y: 0.2 },
    { x1: 0.7, x2: 1.6, y: 2.4 },
    { x1: 1.3, x2: -1.1, y: 0.3 },
    { x1: 1.8, x2: 1.2, y: 1.9 },
  ],
};

function fitSimplePlane(pts: Point3D[]): [number, number, number] {
  // Solve 3x3 normal equations for y = w1*x1 + w2*x2 + b
  let s11 = 0, s12 = 0, s1b = 0, s22 = 0, s2b = 0, sbb = pts.length;
  let t1 = 0, t2 = 0, tb = 0;
  for (const p of pts) {
    s11 += p.x1 * p.x1;
    s12 += p.x1 * p.x2;
    s1b += p.x1;
    s22 += p.x2 * p.x2;
    s2b += p.x2;
    t1 += p.x1 * p.y;
    t2 += p.x2 * p.y;
    tb += p.y;
  }
  const m = new THREE.Matrix3().set(s11, s12, s1b, s12, s22, s2b, s1b, s2b, sbb);
  const det = m.determinant();
  if (Math.abs(det) < 1e-6) return [0.6, 0.5, 0.5];
  const inv = m.clone().invert();
  const res = new THREE.Vector3(t1, t2, tb).applyMatrix3(inv);
  return [res.x, res.y, res.z];
}

export function LinearRegression3DFigure() {
  const [datasetId, setDatasetId] = useState<'clean' | 'tilted' | 'noisy'>('clean');
  const points = DATASETS[datasetId];

  const [w1, setW1] = useState(0.7);
  const [w2, setW2] = useState(0.5);
  const [b, setB] = useState(0.6);
  const [showResiduals, setShowResiduals] = useState(true);

  const dynamicGroupRef = useRef<THREE.Group | null>(null);

  const { mse, r2 } = useMemo(() => {
    const meanY = points.reduce((s, p) => s + p.y, 0) / points.length;
    let ssRes = 0;
    let ssTot = 0;
    for (const p of points) {
      const pred = w1 * p.x1 + w2 * p.x2 + b;
      ssRes += (p.y - pred) ** 2;
      ssTot += (p.y - meanY) ** 2;
    }
    return {
      mse: ssRes / points.length,
      r2: ssTot > 1e-6 ? 1 - ssRes / ssTot : 1,
    };
  }, [points, w1, w2, b]);

  const yScale = 0.7;

  const syncScene = useCallback(
    (pts: Point3D[], cw1: number, cw2: number, cb: number, residualsVis: boolean) => {
      const group = dynamicGroupRef.current;
      if (!group) return;

      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        disposeObject3D(child);
      }

      // Plane corners over [-2.2, 2.2]^2
      const D = 2.2;
      const corner = (x1: number, x2: number) =>
        new THREE.Vector3(x1, (cw1 * x1 + cw2 * x2 + cb) * yScale, x2);
      const c00 = corner(-D, -D);
      const c10 = corner(D, -D);
      const c01 = corner(-D, D);
      const c11 = corner(D, D);

      const planeGeo = new THREE.BufferGeometry().setFromPoints([
        c00, c01, c10,
        c10, c01, c11,
      ]);
      planeGeo.computeVertexNormals();
      const planeMat = new THREE.MeshStandardMaterial({
        color: 0x4f46e5,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      });
      group.add(new THREE.Mesh(planeGeo, planeMat));

      // Data points & residual lines
      const sphereGeo = new THREE.SphereGeometry(0.085, 16, 16);
      const sphereMat = new THREE.MeshStandardMaterial({ color: 0xf97316 });
      const resMat = new THREE.LineBasicMaterial({ color: 0xef4444 });

      for (const p of pts) {
        const py = p.y * yScale;
        const predY = (cw1 * p.x1 + cw2 * p.x2 + cb) * yScale;
        const m = new THREE.Mesh(sphereGeo, sphereMat);
        m.position.set(p.x1, py, p.x2);
        group.add(m);

        if (residualsVis) {
          const lineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(p.x1, py, p.x2),
            new THREE.Vector3(p.x1, predY, p.x2),
          ]);
          group.add(new THREE.Line(lineGeo, resMat));
        }
      }
    },
    []
  );

  const handleSetup = useCallback(
    (ctx: ThreeSceneContext) => {
      const grid = createReferenceGrid(5.4, 12);
      ctx.scene.add(grid);

      const dyn = new THREE.Group();
      dynamicGroupRef.current = dyn;
      ctx.scene.add(dyn);

      syncScene(points, w1, w2, b, showResiduals);

      return () => {
        disposeObject3D(grid);
        disposeObject3D(dyn);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    syncScene(points, w1, w2, b, showResiduals);
  }, [points, w1, w2, b, showResiduals, syncScene]);

  const snapToOls = (pts: Point3D[] = points) => {
    const [ow1, ow2, ob] = fitSimplePlane(pts);
    setW1(Number(ow1.toFixed(2)));
    setW2(Number(ow2.toFixed(2)));
    setB(Number(ob.toFixed(2)));
  };

  return (
    <FigureBox
      title="3D Multiple Linear Regression Plane: ŷ = w₁x₁ + w₂x₂ + b"
      caption="Orbit to see how two features (x₁, x₂) define a 2D regression plane in 3D space. Adjust w₁, w₂, and b or click 'Snap to OLS' to minimize the red vertical residuals."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'w₁', value: w1.toFixed(2), color: '#a5b4fc' },
            { label: 'w₂', value: w2.toFixed(2), color: '#a5b4fc' },
            { label: 'b', value: b.toFixed(2), color: '#a5b4fc' },
            { label: 'MSE', value: mse.toFixed(3), color: '#f87171' },
            { label: 'R²', value: r2.toFixed(3), color: '#34d399' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <Presets
            presets={[
              {
                label: 'Clean Plane',
                onApply: () => {
                  setDatasetId('clean');
                  snapToOls(DATASETS.clean);
                },
              },
              {
                label: 'Tilted Plane',
                onApply: () => {
                  setDatasetId('tilted');
                  snapToOls(DATASETS.tilted);
                },
              },
              {
                label: 'Noisy Data',
                onApply: () => {
                  setDatasetId('noisy');
                  snapToOls(DATASETS.noisy);
                },
              },
              {
                label: 'Snap to OLS',
                onApply: () => snapToOls(),
              },
            ]}
            onReset={() => {
              setDatasetId('clean');
              setW1(0.7);
              setW2(0.5);
              setB(0.6);
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Slider label="w₁" value={w1} min={-1.5} max={1.5} step={0.05} onChange={setW1} />
            <Slider label="w₂" value={w2} min={-1.5} max={1.5} step={0.05} onChange={setW2} />
            <Slider label="b" value={b} min={-1.5} max={1.5} step={0.05} onChange={setB} />
            <Toggle label="Residuals" value={showResiduals} onChange={setShowResiduals} />
          </div>
        </div>
      }
    >
      <ThreeCanvas onSetup={handleSetup} cameraPosition={[4.8, 3.6, 4.8]} target={[0, 0.4, 0]} height={360} />
    </FigureBox>
  );
}
