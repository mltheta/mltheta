'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { FigureBox } from '@/components/figures/FigureBox';
import {
  LiveValuesPanel,
  Presets,
  Slider,
} from '@/components/figures/FigureControls';
import { ThreeCanvas, type ThreeSceneContext } from '@/components/figures/three/ThreeCanvas';
import { createReferenceGrid, disposeObject3D } from '@/components/figures/three/surface3d';

export function DotProduct3DFigure() {
  const [ax, setAx] = useState(2.0);
  const [ay, setAy] = useState(0.5);
  const [az, setAz] = useState(0.4);
  const [bx, setBx] = useState(1.1);
  const [by, setBy] = useState(1.4);
  const [bz, setBz] = useState(1.0);

  const groupRef = useRef<THREE.Group | null>(null);

  const aVec = new THREE.Vector3(ax, ay, az);
  const bVec = new THREE.Vector3(bx, by, bz);
  const dot = aVec.dot(bVec);
  const la = aVec.length();
  const lb = bVec.length();
  const cosTheta = la > 1e-4 && lb > 1e-4 ? Math.max(-1, Math.min(1, dot / (la * lb))) : 0;
  const angleDeg = (Math.acos(cosTheta) * 180) / Math.PI;
  const projLen = la > 1e-4 ? dot / la : 0;

  const syncScene = useCallback((a: THREE.Vector3, b: THREE.Vector3) => {
    const group = groupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if (child instanceof THREE.ArrowHelper) child.dispose();
      else disposeObject3D(child);
    }

    const origin = new THREE.Vector3(0, 0, 0);
    if (a.length() > 0.05) {
      group.add(new THREE.ArrowHelper(a.clone().normalize(), origin, a.length(), 0x3b82f6, 0.2, 0.1));
    }
    if (b.length() > 0.05) {
      group.add(new THREE.ArrowHelper(b.clone().normalize(), origin, b.length(), 0xf97316, 0.2, 0.1));
    }

    const lenSq = a.lengthSq();
    if (lenSq > 1e-4) {
      const k = a.dot(b) / lenSq;
      const proj = a.clone().multiplyScalar(k);

      // Projection vector along a
      if (proj.length() > 0.03) {
        group.add(
          new THREE.ArrowHelper(proj.clone().normalize(), origin, proj.length(), 0x22c55e, 0.16, 0.09)
        );
      }

      // Dashed perpendicular drop line from b tip to proj tip
      const dropGeo = new THREE.BufferGeometry().setFromPoints([b, proj]);
      const dropMat = new THREE.LineDashedMaterial({
        color: 0x64748b,
        dashSize: 0.12,
        gapSize: 0.08,
      });
      const dropLine = new THREE.Line(dropGeo, dropMat);
      dropLine.computeLineDistances();
      group.add(dropLine);
    }
  }, []);

  const handleSetup = useCallback(
    (ctx: ThreeSceneContext) => {
      const grid = createReferenceGrid(6, 12);
      ctx.scene.add(grid);

      const group = new THREE.Group();
      groupRef.current = group;
      ctx.scene.add(group);

      syncScene(new THREE.Vector3(ax, ay, az), new THREE.Vector3(bx, by, bz));

      return () => {
        disposeObject3D(grid);
        disposeObject3D(group);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    syncScene(new THREE.Vector3(ax, ay, az), new THREE.Vector3(bx, by, bz));
  }, [ax, ay, az, bx, by, bz, syncScene]);

  const applyPreset = (a: [number, number, number], b: [number, number, number]) => {
    setAx(a[0]);
    setAy(a[1]);
    setAz(a[2]);
    setBx(b[0]);
    setBy(b[1]);
    setBz(b[2]);
  };

  return (
    <FigureBox
      title="3D Dot Product & Orthogonal Projection"
      caption="The green arrow is the orthogonal projection of orange vector b onto blue vector a. When they meet at 90°, the projection shrinks to zero and a · b = 0."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'a · b', value: dot.toFixed(2), color: '#4ade80' },
            { label: 'Angle θ', value: `${angleDeg.toFixed(1)}°`, color: '#a5b4fc' },
            { label: '‖a‖', value: la.toFixed(2), color: '#60a5fa' },
            { label: '‖b‖', value: lb.toFixed(2), color: '#fb923c' },
            { label: 'Proj len', value: projLen.toFixed(2), color: '#4ade80' },
            { label: 'cos θ', value: cosTheta.toFixed(2), color: '#facc15' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <Presets
            presets={[
              { label: 'Acute 3D', onApply: () => applyPreset([2.0, 0.5, 0.4], [1.1, 1.4, 1.0]) },
              { label: 'Aligned (0°)', onApply: () => applyPreset([1.8, 0.9, 0.4], [1.2, 0.6, 0.27]) },
              { label: 'Orthogonal (90°)', onApply: () => applyPreset([1.8, 0, 0], [0, 1.4, 1.0]) },
              { label: 'Opposite (180°)', onApply: () => applyPreset([1.6, 0.8, 0.4], [-1.2, -0.6, -0.3]) },
            ]}
            onReset={() => applyPreset([2.0, 0.5, 0.4], [1.1, 1.4, 1.0])}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Slider label="aₓ" value={ax} min={-2.2} max={2.2} step={0.1} onChange={setAx} />
            <Slider label="aᵧ" value={ay} min={-2.2} max={2.2} step={0.1} onChange={setAy} />
            <Slider label="a_z" value={az} min={-2.2} max={2.2} step={0.1} onChange={setAz} />
            <Slider label="bₓ" value={bx} min={-2.2} max={2.2} step={0.1} onChange={setBx} />
            <Slider label="bᵧ" value={by} min={-2.2} max={2.2} step={0.1} onChange={setBy} />
            <Slider label="b_z" value={bz} min={-2.2} max={2.2} step={0.1} onChange={setBz} />
          </div>
        </div>
      }
    >
      <ThreeCanvas onSetup={handleSetup} cameraPosition={[4.6, 3.5, 4.6]} target={[0.4, 0.4, 0.2]} height={350} />
    </FigureBox>
  );
}
