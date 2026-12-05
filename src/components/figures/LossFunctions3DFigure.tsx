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

type LossKind = 'mse' | 'mae' | 'huber';

const BASE_DATA: [number, number][] = [
  [-1.5, -1.2],
  [-0.5, -0.3],
  [0.4, 0.5],
  [1.2, 1.3],
  [1.8, 1.9],
];
const OUTLIER_POINT: [number, number] = [1.5, 5.2];

export function LossFunctions3DFigure() {
  const [lossKind, setLossKind] = useState<LossKind>('mse');
  const [withOutlier, setWithOutlier] = useState(false);
  const [showWireframe, setShowWireframe] = useState(true);
  const [w, setW] = useState(0.5);
  const [b, setB] = useState(0.4);

  const sceneCtxRef = useRef<ThreeSceneContext | null>(null);
  const surfaceGroupRef = useRef<THREE.Group | null>(null);
  const markerRef = useRef<THREE.Mesh | null>(null);

  const data = useMemo(
    () => (withOutlier ? [...BASE_DATA, OUTLIER_POINT] : BASE_DATA),
    [withOutlier]
  );

  const evalLoss = useCallback(
    (ww: number, bb: number) => {
      let total = 0;
      const delta = 1.0;
      for (const [x, y] of data) {
        const err = ww * x + bb - y;
        if (lossKind === 'mse') {
          total += err * err;
        } else if (lossKind === 'mae') {
          total += Math.abs(err);
        } else {
          const absErr = Math.abs(err);
          total += absErr <= delta ? 0.5 * err * err : delta * (absErr - 0.5 * delta);
        }
      }
      return total / data.length;
    },
    [data, lossKind]
  );

  const currentLoss = evalLoss(w, b);
  const eps = 0.005;
  const dw = (evalLoss(w + eps, b) - evalLoss(w - eps, b)) / (2 * eps);
  const db = (evalLoss(w, b + eps) - evalLoss(w, b - eps)) / (2 * eps);

  const heightScale = 0.36;

  const rebuildSurface = useCallback(
    (ctx: ThreeSceneContext, wireframe: boolean) => {
      if (surfaceGroupRef.current) {
        ctx.scene.remove(surfaceGroupRef.current);
        disposeObject3D(surfaceGroupRef.current);
      }
      const group = createSurfaceGroup({
        fn: evalLoss,
        xRange: [-1.0, 2.8],
        yRange: [-1.6, 2.2],
        segments: 50,
        heightScale,
        maxHeight: 9,
        wireframe,
      });
      surfaceGroupRef.current = group;
      ctx.scene.add(group);
    },
    [evalLoss]
  );

  const handleSetup = useCallback(
    (ctx: ThreeSceneContext) => {
      sceneCtxRef.current = ctx;
      const grid = createReferenceGrid(6, 12);
      ctx.scene.add(grid);

      rebuildSurface(ctx, showWireframe);

      const markerGeo = new THREE.SphereGeometry(0.09, 20, 20);
      const markerMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0x9a3412,
        emissiveIntensity: 0.35,
      });
      const marker = new THREE.Mesh(markerGeo, markerMat);
      markerRef.current = marker;
      ctx.scene.add(marker);

      const y = Math.min(9, evalLoss(w, b)) * heightScale + 0.08;
      marker.position.set(w, y, b);

      return () => {
        if (surfaceGroupRef.current) disposeObject3D(surfaceGroupRef.current);
        disposeObject3D(grid);
        markerGeo.dispose();
        markerMat.dispose();
        sceneCtxRef.current = null;
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    rebuildSurface(ctx, showWireframe);
  }, [showWireframe, rebuildSurface]);

  useEffect(() => {
    if (!markerRef.current) return;
    const y = Math.min(9, currentLoss) * heightScale + 0.08;
    markerRef.current.position.set(w, y, b);
  }, [w, b, currentLoss]);

  return (
    <FigureBox
      title="3D Loss Surface L(w, b) — MSE vs. MAE vs. Huber"
      caption="Orbit to compare the smooth paraboloid of MSE, the sharp V-cone of MAE, and the hybrid Huber surface. Toggle 'Add Outlier' to see how MSE's surface steepens dramatically."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'Loss', value: lossKind.toUpperCase(), color: '#a5b4fc' },
            { label: 'w', value: w.toFixed(2), color: '#fb923c' },
            { label: 'b', value: b.toFixed(2), color: '#fb923c' },
            { label: 'L(w,b)', value: currentLoss.toFixed(3), color: '#38bdf8' },
            { label: '∂L/∂w', value: dw.toFixed(2), color: '#f87171' },
            { label: '∂L/∂b', value: db.toFixed(2), color: '#f87171' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <Presets
            presets={[
              { label: 'MSE (L2)', onApply: () => setLossKind('mse') },
              { label: 'MAE (L1)', onApply: () => setLossKind('mae') },
              { label: 'Huber', onApply: () => setLossKind('huber') },
            ]}
            onReset={() => {
              setLossKind('mse');
              setWithOutlier(false);
              setW(0.5);
              setB(0.4);
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Slider label="Slope w" value={w} min={-0.8} max={2.6} step={0.05} onChange={setW} />
            <Slider label="Intercept b" value={b} min={-1.4} max={2.0} step={0.05} onChange={setB} />
            <Toggle label="Add Outlier" value={withOutlier} onChange={setWithOutlier} />
            <Toggle label="Wireframe" value={showWireframe} onChange={setShowWireframe} />
          </div>
        </div>
      }
    >
      <ThreeCanvas onSetup={handleSetup} cameraPosition={[5.2, 4.0, 5.2]} target={[0.9, 1.0, 0.3]} height={360} />
    </FigureBox>
  );
}
