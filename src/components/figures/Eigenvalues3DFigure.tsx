'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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

export function Eigenvalues3DFigure() {
  const [l1, setL1] = useState(1.8);
  const [l2, setL2] = useState(0.9);
  const [l3, setL3] = useState(1.2);
  const [shear, setShear] = useState(0.5);
  const [showEig, setShowEig] = useState(true);
  const [showRefSphere, setShowRefSphere] = useState(true);

  const ellipsoidRef = useRef<THREE.Mesh | null>(null);
  const refSphereRef = useRef<THREE.Mesh | null>(null);
  const eigGroupRef = useRef<THREE.Group | null>(null);

  const det = l1 * l2 * l3;
  const trace = l1 + l2 + l3;

  const syncScene = useCallback(
    (a1: number, a2: number, a3: number, s: number, eigVis: boolean, refVis: boolean) => {
      if (ellipsoidRef.current) {
        const mat4 = new THREE.Matrix4().set(
          a1, s, 0, 0,
          0, a2, 0, 0,
          0, 0, a3, 0,
          0, 0, 0, 1
        );
        ellipsoidRef.current.matrixAutoUpdate = false;
        ellipsoidRef.current.matrix.copy(mat4);
      }
      if (refSphereRef.current) {
        refSphereRef.current.visible = refVis;
      }
      if (eigGroupRef.current) {
        eigGroupRef.current.visible = eigVis;
        while (eigGroupRef.current.children.length > 0) {
          const child = eigGroupRef.current.children[0];
          eigGroupRef.current.remove(child);
          if (child instanceof THREE.ArrowHelper) child.dispose();
        }
        // Eigenvector 1: (1, 0, 0)
        const v1 = new THREE.Vector3(1, 0, 0);
        // Eigenvector 2: (s, l2 - l1, 0) if l2 != l1 else (1, 0, 0)
        const v2 =
          Math.abs(a2 - a1) > 1e-3
            ? new THREE.Vector3(s, a2 - a1, 0).normalize()
            : new THREE.Vector3(0, 1, 0);
        // Eigenvector 3: (0, 0, 1)
        const v3 = new THREE.Vector3(0, 0, 1);

        const origin = new THREE.Vector3(0, 0, 0);
        eigGroupRef.current.add(
          new THREE.ArrowHelper(v1, origin, Math.max(0.5, Math.abs(a1) * 1.15), 0xef4444, 0.18, 0.1),
          new THREE.ArrowHelper(v2, origin, Math.max(0.5, Math.abs(a2) * 1.15), 0x22c55e, 0.18, 0.1),
          new THREE.ArrowHelper(v3, origin, Math.max(0.5, Math.abs(a3) * 1.15), 0xf97316, 0.18, 0.1)
        );
      }
    },
    []
  );

  const handleSetup = useCallback(
    (ctx: ThreeSceneContext) => {
      const grid = createReferenceGrid(6, 12);
      ctx.scene.add(grid);

      const sphereGeo = new THREE.SphereGeometry(1, 24, 18);
      const refMat = new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        wireframe: true,
        transparent: true,
        opacity: 0.25,
      });
      const refMesh = new THREE.Mesh(sphereGeo, refMat);
      refSphereRef.current = refMesh;
      ctx.scene.add(refMesh);

      const ellMat = new THREE.MeshStandardMaterial({
        color: 0x4f46e5,
        roughness: 0.45,
        metalness: 0.08,
        transparent: true,
        opacity: 0.55,
      });
      const ellMesh = new THREE.Mesh(sphereGeo, ellMat);
      ellipsoidRef.current = ellMesh;
      ctx.scene.add(ellMesh);

      const eigGroup = new THREE.Group();
      eigGroupRef.current = eigGroup;
      ctx.scene.add(eigGroup);

      syncScene(l1, l2, l3, shear, showEig, showRefSphere);

      return () => {
        disposeObject3D(grid);
        sphereGeo.dispose();
        refMat.dispose();
        ellMat.dispose();
        while (eigGroup.children.length > 0) {
          const child = eigGroup.children[0];
          eigGroup.remove(child);
          if (child instanceof THREE.ArrowHelper) child.dispose();
        }
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    syncScene(l1, l2, l3, shear, showEig, showRefSphere);
  }, [l1, l2, l3, shear, showEig, showRefSphere, syncScene]);

  const applyPreset = (a1: number, a2: number, a3: number, s: number) => {
    setL1(a1);
    setL2(a2);
    setL3(a3);
    setShear(s);
  };

  return (
    <FigureBox
      title="3D Linear Transformation & Eigenvector Directions"
      caption="A 3×3 matrix transforms the gray unit sphere into the indigo ellipsoid. The red, green, and orange arrows show the three eigenvector directions that stay invariant along their span."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'λ₁', value: l1.toFixed(2), color: '#f87171' },
            { label: 'λ₂', value: l2.toFixed(2), color: '#4ade80' },
            { label: 'λ₃', value: l3.toFixed(2), color: '#fb923c' },
            { label: 'Shear s', value: shear.toFixed(2), color: '#a5b4fc' },
            { label: 'det(A)', value: det.toFixed(2), color: '#38bdf8' },
            { label: 'tr(A)', value: trace.toFixed(2), color: '#facc15' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <Presets
            presets={[
              { label: '3D Stretch', onApply: () => applyPreset(1.8, 0.9, 1.2, 0) },
              { label: 'Shear + Scale', onApply: () => applyPreset(1.6, 0.8, 1.2, 0.8) },
              { label: 'Pancake', onApply: () => applyPreset(1.7, 0.35, 1.5, 0.2) },
              { label: 'Flatten (det=0)', onApply: () => applyPreset(1.5, 0.0, 1.2, 0.4) },
            ]}
            onReset={() => applyPreset(1.8, 0.9, 1.2, 0.5)}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Slider label="λ₁" value={l1} min={0.2} max={2.2} step={0.05} onChange={setL1} />
            <Slider label="λ₂" value={l2} min={0.0} max={2.2} step={0.05} onChange={setL2} />
            <Slider label="λ₃" value={l3} min={0.2} max={2.2} step={0.05} onChange={setL3} />
            <Slider label="Shear s" value={shear} min={-1.2} max={1.2} step={0.05} onChange={setShear} />
            <Toggle label="Eigenvectors" value={showEig} onChange={setShowEig} />
            <Toggle label="Unit Sphere" value={showRefSphere} onChange={setShowRefSphere} />
          </div>
        </div>
      }
    >
      <ThreeCanvas onSetup={handleSetup} cameraPosition={[4.2, 3.2, 4.4]} target={[0, 0, 0]} height={360} />
    </FigureBox>
  );
}
