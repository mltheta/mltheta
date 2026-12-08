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

interface Sample3D {
  x: number;
  y: number;
  z: number;
  cls: 0 | 1;
}

const CLOUD_SEPARATED: Sample3D[] = [
  { x: -1.4, y: 0.6, z: -1.2, cls: 0 },
  { x: -1.1, y: 1.4, z: -0.6, cls: 0 },
  { x: -0.7, y: 0.4, z: -1.4, cls: 0 },
  { x: -1.6, y: 1.0, z: -0.3, cls: 0 },
  { x: -0.5, y: 1.6, z: -0.9, cls: 0 },
  { x: -0.9, y: 0.9, z: 0.2, cls: 0 },
  { x: 1.2, y: 1.2, z: 1.0, cls: 1 },
  { x: 0.8, y: 0.5, z: 1.4, cls: 1 },
  { x: 1.5, y: 1.6, z: 0.5, cls: 1 },
  { x: 0.6, y: 1.5, z: 0.9, cls: 1 },
  { x: 1.4, y: 0.4, z: 0.6, cls: 1 },
  { x: 0.4, y: 0.8, z: 1.6, cls: 1 },
];

const CLOUD_OVERLAPPING: Sample3D[] = [
  { x: -1.2, y: 0.7, z: -0.9, cls: 0 },
  { x: -0.6, y: 1.3, z: -0.3, cls: 0 },
  { x: 0.2, y: 0.9, z: -0.4, cls: 0 },
  { x: -0.3, y: 0.5, z: 0.6, cls: 0 },
  { x: -1.4, y: 1.2, z: 0.1, cls: 0 },
  { x: 0.5, y: 1.4, z: 0.2, cls: 0 },
  { x: 0.0, y: 1.1, z: 0.4, cls: 1 },
  { x: 0.9, y: 0.6, z: 0.9, cls: 1 },
  { x: -0.2, y: 1.5, z: 0.7, cls: 1 },
  { x: 1.2, y: 1.3, z: -0.2, cls: 1 },
  { x: 0.6, y: 0.4, z: 1.3, cls: 1 },
  { x: 1.4, y: 1.0, z: 0.8, cls: 1 },
];

export function KNN3DFigure() {
  const [cloudId, setCloudId] = useState<'separated' | 'overlapping'>('overlapping');
  const samples = cloudId === 'separated' ? CLOUD_SEPARATED : CLOUD_OVERLAPPING;

  const [k, setK] = useState(3);
  const [qx, setQx] = useState(0.0);
  const [qy, setQy] = useState(1.0);
  const [qz, setQz] = useState(0.1);
  const [showSphere, setShowSphere] = useState(true);

  const dynamicGroupRef = useRef<THREE.Group | null>(null);

  const { neighbors, radius, predClass, votes0, votes1 } = useMemo(() => {
    const withDist = samples
      .map((s) => ({
        s,
        dist: Math.hypot(s.x - qx, s.y - qy, s.z - qz),
      }))
      .sort((a, b) => a.dist - b.dist);

    const topK = withDist.slice(0, k);
    const v0 = topK.filter((n) => n.s.cls === 0).length;
    const v1 = topK.length - v0;
    return {
      neighbors: topK,
      radius: topK[topK.length - 1]?.dist ?? 0.5,
      predClass: v1 > v0 ? 1 : 0,
      votes0: v0,
      votes1: v1,
    };
  }, [samples, k, qx, qy, qz]);

  const syncScene = useCallback(
    (
      pts: Sample3D[],
      query: [number, number, number],
      topK: { s: Sample3D; dist: number }[],
      rad: number,
      pred: number,
      sphereVis: boolean
    ) => {
      const group = dynamicGroupRef.current;
      if (!group) return;

      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        disposeObject3D(child);
      }

      const ptGeo = new THREE.SphereGeometry(0.085, 16, 16);
      const mat0 = new THREE.MeshStandardMaterial({ color: 0x3b82f6 });
      const mat1 = new THREE.MeshStandardMaterial({ color: 0xf97316 });

      for (const p of pts) {
        const m = new THREE.Mesh(ptGeo, p.cls === 0 ? mat0 : mat1);
        m.position.set(p.x, p.y, p.z);
        group.add(m);
      }

      // Query point
      const qGeo = new THREE.SphereGeometry(0.11, 20, 20);
      const qMat = new THREE.MeshStandardMaterial({
        color: pred === 0 ? 0x60a5fa : 0xfb923c,
        emissive: pred === 0 ? 0x1d4ed8 : 0xc2410c,
        emissiveIntensity: 0.45,
      });
      const qMesh = new THREE.Mesh(qGeo, qMat);
      qMesh.position.set(query[0], query[1], query[2]);
      group.add(qMesh);

      // Lines to k nearest neighbors
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.85,
      });
      const qVec = new THREE.Vector3(query[0], query[1], query[2]);
      for (const n of topK) {
        const lGeo = new THREE.BufferGeometry().setFromPoints([
          qVec,
          new THREE.Vector3(n.s.x, n.s.y, n.s.z),
        ]);
        group.add(new THREE.Line(lGeo, lineMat));
      }

      // Bounding k-NN sphere
      if (sphereVis) {
        const sphGeo = new THREE.SphereGeometry(Math.max(0.15, rad), 24, 18);
        const sphMat = new THREE.MeshBasicMaterial({
          color: pred === 0 ? 0x3b82f6 : 0xf97316,
          wireframe: true,
          transparent: true,
          opacity: 0.2,
        });
        const sph = new THREE.Mesh(sphGeo, sphMat);
        sph.position.copy(qVec);
        group.add(sph);
      }
    },
    []
  );

  const handleSetup = useCallback(
    (ctx: ThreeSceneContext) => {
      const grid = createReferenceGrid(5, 10);
      ctx.scene.add(grid);

      const dyn = new THREE.Group();
      dynamicGroupRef.current = dyn;
      ctx.scene.add(dyn);

      syncScene(samples, [qx, qy, qz], neighbors, radius, predClass, showSphere);

      return () => {
        disposeObject3D(grid);
        disposeObject3D(dyn);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    syncScene(samples, [qx, qy, qz], neighbors, radius, predClass, showSphere);
  }, [samples, qx, qy, qz, neighbors, radius, predClass, showSphere, syncScene]);

  return (
    <FigureBox
      title="3D Feature Space — k-Nearest Neighbors Sphere"
      caption="Move the query point (x₁, x₂, x₃) or change k to watch the 3D neighborhood sphere expand until it encloses k neighbors and votes on the predicted class."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'k', value: k, color: '#a5b4fc' },
            {
              label: 'Prediction',
              value: predClass === 0 ? 'Blue (0)' : 'Orange (1)',
              color: predClass === 0 ? '#60a5fa' : '#fb923c',
            },
            { label: 'Blue Votes', value: votes0, color: '#60a5fa' },
            { label: 'Orange Votes', value: votes1, color: '#fb923c' },
            { label: 'Radius r', value: radius.toFixed(2), color: '#34d399' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <Presets
            presets={[
              {
                label: 'Overlapping Clouds',
                onApply: () => {
                  setCloudId('overlapping');
                  setQx(0.0);
                  setQy(1.0);
                  setQz(0.1);
                },
              },
              {
                label: 'Separated Clouds',
                onApply: () => {
                  setCloudId('separated');
                  setQx(0.0);
                  setQy(1.0);
                  setQz(0.0);
                },
              },
              {
                label: 'Boundary Query',
                onApply: () => {
                  setCloudId('overlapping');
                  setQx(0.1);
                  setQy(0.95);
                  setQz(0.2);
                },
              },
            ]}
            onReset={() => {
              setCloudId('overlapping');
              setK(3);
              setQx(0.0);
              setQy(1.0);
              setQz(0.1);
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Slider label="Neighbors k" value={k} min={1} max={9} step={2} formatValue={(v) => String(v)} onChange={setK} />
            <Slider label="Query x₁" value={qx} min={-1.5} max={1.5} step={0.1} onChange={setQx} />
            <Slider label="Query x₂" value={qy} min={0.2} max={1.8} step={0.1} onChange={setQy} />
            <Slider label="Query x₃" value={qz} min={-1.5} max={1.5} step={0.1} onChange={setQz} />
            <Toggle label="k-Sphere" value={showSphere} onChange={setShowSphere} />
          </div>
        </div>
      }
    >
      <ThreeCanvas onSetup={handleSetup} cameraPosition={[4.2, 3.2, 4.2]} target={[0, 0.9, 0]} height={360} />
    </FigureBox>
  );
}
