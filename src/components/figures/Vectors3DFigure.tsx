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

export function Vectors3DFigure() {
  const [ux, setUx] = useState(1.6);
  const [uy, setUy] = useState(1.2);
  const [uz, setUz] = useState(0.6);
  const [vx, setVx] = useState(-0.6);
  const [vy, setVy] = useState(1.4);
  const [vz, setVz] = useState(1.5);
  const [showSum, setShowSum] = useState(true);
  const [showSpan, setShowSpan] = useState(true);

  const groupRef = useRef<THREE.Group | null>(null);

  const uVec = new THREE.Vector3(ux, uy, uz);
  const vVec = new THREE.Vector3(vx, vy, vz);
  const sumVec = uVec.clone().add(vVec);
  const crossVec = uVec.clone().cross(vVec);

  const syncVectors = useCallback(
    (u: THREE.Vector3, v: THREE.Vector3, sumVis: boolean, spanVis: boolean) => {
      const group = groupRef.current;
      if (!group) return;

      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        if (child instanceof THREE.ArrowHelper) child.dispose();
        else disposeObject3D(child);
      }

      const origin = new THREE.Vector3(0, 0, 0);
      if (u.length() > 0.05) {
        group.add(new THREE.ArrowHelper(u.clone().normalize(), origin, u.length(), 0x3b82f6, 0.2, 0.1));
      }
      if (v.length() > 0.05) {
        group.add(new THREE.ArrowHelper(v.clone().normalize(), origin, v.length(), 0xf97316, 0.2, 0.1));
      }
      const s = u.clone().add(v);
      if (sumVis && s.length() > 0.05) {
        group.add(new THREE.ArrowHelper(s.clone().normalize(), origin, s.length(), 0x22c55e, 0.22, 0.11));
      }

      if (spanVis) {
        // Parallelogram spanned by u and v
        const positions = new Float32Array([
          0, 0, 0,
          u.x, u.y, u.z,
          s.x, s.y, s.z,
          0, 0, 0,
          s.x, s.y, s.z,
          v.x, v.y, v.z,
        ]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.MeshBasicMaterial({
          color: 0x6366f1,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
        });
        group.add(new THREE.Mesh(geo, mat));
      }
    },
    []
  );

  const handleSetup = useCallback(
    (ctx: ThreeSceneContext) => {
      const grid = createReferenceGrid(6, 12);
      ctx.scene.add(grid);

      const group = new THREE.Group();
      groupRef.current = group;
      ctx.scene.add(group);

      syncVectors(new THREE.Vector3(ux, uy, uz), new THREE.Vector3(vx, vy, vz), showSum, showSpan);

      return () => {
        disposeObject3D(grid);
        disposeObject3D(group);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    syncVectors(new THREE.Vector3(ux, uy, uz), new THREE.Vector3(vx, vy, vz), showSum, showSpan);
  }, [ux, uy, uz, vx, vy, vz, showSum, showSpan, syncVectors]);

  const applyPreset = (a: [number, number, number], b: [number, number, number]) => {
    setUx(a[0]);
    setUy(a[1]);
    setUz(a[2]);
    setVx(b[0]);
    setVy(b[1]);
    setVz(b[2]);
  };

  return (
    <FigureBox
      title="3D Vectors, Addition & Spanned Parallelogram"
      caption="Blue (u) and orange (v) vectors span a 2D plane inside 3D space. The green arrow shows u + v."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: '‖u‖', value: uVec.length().toFixed(2), color: '#60a5fa' },
            { label: '‖v‖', value: vVec.length().toFixed(2), color: '#fb923c' },
            { label: '‖u+v‖', value: sumVec.length().toFixed(2), color: '#4ade80' },
            { label: '‖u×v‖', value: crossVec.length().toFixed(2), color: '#a5b4fc' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <Presets
            presets={[
              { label: '3D Diagonal', onApply: () => applyPreset([1.6, 1.2, 0.6], [-0.6, 1.4, 1.5]) },
              { label: 'Orthogonal', onApply: () => applyPreset([1.8, 0, 0], [0, 1.5, 0]) },
              { label: 'Collinear', onApply: () => applyPreset([1.2, 0.8, 0.4], [1.8, 1.2, 0.6]) },
              { label: '3D Basis', onApply: () => applyPreset([1.5, 0.2, 0.8], [0.2, 1.5, -0.6]) },
            ]}
            onReset={() => applyPreset([1.6, 1.2, 0.6], [-0.6, 1.4, 1.5])}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Slider label="uₓ" value={ux} min={-2} max={2} step={0.1} onChange={setUx} />
            <Slider label="uᵧ" value={uy} min={-2} max={2} step={0.1} onChange={setUy} />
            <Slider label="u_z" value={uz} min={-2} max={2} step={0.1} onChange={setUz} />
            <Slider label="vₓ" value={vx} min={-2} max={2} step={0.1} onChange={setVx} />
            <Slider label="vᵧ" value={vy} min={-2} max={2} step={0.1} onChange={setVy} />
            <Slider label="v_z" value={vz} min={-2} max={2} step={0.1} onChange={setVz} />
            <Toggle label="Show u+v" value={showSum} onChange={setShowSum} />
            <Toggle label="Spanned Plane" value={showSpan} onChange={setShowSpan} />
          </div>
        </div>
      }
    >
      <ThreeCanvas onSetup={handleSetup} cameraPosition={[4.8, 3.6, 4.8]} target={[0.4, 0.6, 0.4]} height={350} />
    </FigureBox>
  );
}
