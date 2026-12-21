'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { createReferenceGrid, disposeObject3D } from '@/components/figures/three/surface3d';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

type DatasetPresetId = 'three-blobs' | 'four-blobs' | 'bad-init' | 'elongated';
type StepPhase = 'init' | 'assigned' | 'updated' | 'converged';

const CLUSTER_COLORS = [
  0x4f46e5, // indigo
  0xf97316, // orange
  0x10b981, // emerald
  0xe11d48, // rose
  0x0ea5e9, // sky
];

const CLUSTER_HEX_STR = ['#818cf8', '#fb923c', '#34d399', '#fb7185', '#38bdf8'];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateClusterDataset(preset: DatasetPresetId): Vec3[] {
  const rng = mulberry32(
    preset === 'three-blobs'
      ? 101
      : preset === 'four-blobs'
      ? 202
      : preset === 'bad-init'
      ? 303
      : 404
  );

  const gaussian = () => {
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  const makeBlob = (cx: number, cy: number, cz: number, count: number, sx: number, sy: number, sz: number) => {
    const pts: Vec3[] = [];
    for (let i = 0; i < count; i++) {
      pts.push({
        x: cx + gaussian() * sx,
        y: cy + gaussian() * sy,
        z: cz + gaussian() * sz,
      });
    }
    return pts;
  };

  if (preset === 'four-blobs') {
    return [
      ...makeBlob(-1.4, 0.9, -1.2, 11, 0.34, 0.32, 0.34),
      ...makeBlob(1.4, 1.1, -1.1, 11, 0.34, 0.32, 0.34),
      ...makeBlob(-1.2, 0.7, 1.3, 11, 0.34, 0.32, 0.34),
      ...makeBlob(1.3, 1.4, 1.2, 11, 0.34, 0.32, 0.34),
    ];
  }

  if (preset === 'elongated') {
    return [
      ...makeBlob(-1.3, 0.8, 0.0, 14, 0.22, 0.24, 0.95),
      ...makeBlob(0.0, 1.4, 0.1, 14, 0.22, 0.24, 0.95),
      ...makeBlob(1.3, 0.9, -0.1, 14, 0.22, 0.24, 0.95),
    ];
  }

  // three-blobs and bad-init share 3 clear 3D clusters
  return [
    ...makeBlob(-1.35, 0.85, -1.0, 13, 0.36, 0.34, 0.36),
    ...makeBlob(1.35, 1.15, -0.7, 13, 0.36, 0.34, 0.36),
    ...makeBlob(0.0, 1.65, 1.35, 13, 0.36, 0.34, 0.36),
  ];
}

function buildInitialCentroids(
  preset: DatasetPresetId,
  k: number,
  seedOffset: number
): Vec3[] {
  if (preset === 'bad-init' && seedOffset === 0) {
    // Deliberately bunch initial centroids near one corner to illustrate local-optimum trapping
    const bad: Vec3[] = [
      { x: -1.65, y: 0.7, z: -1.2 },
      { x: -1.1, y: 0.95, z: -0.8 },
      { x: -1.45, y: 1.2, z: -1.3 },
      { x: -0.9, y: 0.65, z: -1.1 },
      { x: -1.25, y: 1.4, z: -0.7 },
    ];
    return bad.slice(0, k);
  }

  const rng = mulberry32(77 + k * 19 + seedOffset * 53);
  const centroids: Vec3[] = [];
  for (let i = 0; i < k; i++) {
    const angle = (2 * Math.PI * i) / k + rng() * 0.45;
    const radius = 0.9 + rng() * 0.7;
    centroids.push({
      x: Math.cos(angle) * radius,
      y: 0.55 + rng() * 1.1,
      z: Math.sin(angle) * radius,
    });
  }
  return centroids;
}

function distSq(a: Vec3, b: Vec3): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
}

function computeInertia(points: Vec3[], centroids: Vec3[], assignments: number[]): number {
  if (centroids.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const cIdx = assignments[i];
    if (cIdx >= 0 && cIdx < centroids.length) {
      total += distSq(points[i], centroids[cIdx]);
    } else {
      // Before first assignment, compute distance to nearest centroid
      let best = Infinity;
      for (const c of centroids) {
        const d = distSq(points[i], c);
        if (d < best) best = d;
      }
      total += best;
    }
  }
  return total;
}

export function KMeans3DFigure() {
  const [presetId, setPresetId] = useState<DatasetPresetId>('three-blobs');
  const [k, setK] = useState<number>(3);
  const [seedOffset, setSeedOffset] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [showLinks, setShowLinks] = useState<boolean>(true);
  const [showTrails, setShowTrails] = useState<boolean>(true);

  const points = useMemo(() => generateClusterDataset(presetId), [presetId]);

  const [centroids, setCentroids] = useState<Vec3[]>(() =>
    buildInitialCentroids('three-blobs', 3, 0)
  );
  const [trails, setTrails] = useState<Vec3[][]>(() =>
    buildInitialCentroids('three-blobs', 3, 0).map((c) => [c])
  );
  const [assignments, setAssignments] = useState<number[]>(() => {
    const pts = generateClusterDataset('three-blobs');
    const initC = buildInitialCentroids('three-blobs', 3, 0);
    return pts.map((p) => {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < initC.length; c++) {
        const d = distSq(p, initC[c]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }
      return bestIdx;
    });
  });
  const [iteration, setIteration] = useState<number>(0);
  const [phase, setPhase] = useState<StepPhase>('assigned');

  const dynamicGroupRef = useRef<THREE.Group | null>(null);

  const resetRun = useCallback(
    (nextPreset: DatasetPresetId, nextK: number, nextSeed: number) => {
      const nextPts = generateClusterDataset(nextPreset);
      const initC = buildInitialCentroids(nextPreset, nextK, nextSeed);
      setPlaying(false);
      setCentroids(initC);
      setTrails(initC.map((c) => [c]));
      setAssignments(new Array(nextPts.length).fill(-1));
      setIteration(0);
      setPhase('init');
    },
    []
  );

  const stepLloyd = useCallback(() => {
    if (phase === 'converged') {
      setPlaying(false);
      return;
    }

    if (phase === 'init' || phase === 'updated') {
      // Phase 1: Assign each point to nearest centroid
      const nextAssign = points.map((p) => {
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let c = 0; c < centroids.length; c++) {
          const d = distSq(p, centroids[c]);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = c;
          }
        }
        return bestIdx;
      });

      const changed = nextAssign.some((a, i) => a !== assignments[i]);
      setAssignments(nextAssign);
      if (!changed && iteration > 0) {
        setPhase('converged');
        setPlaying(false);
      } else {
        setPhase('assigned');
      }
      return;
    }

    // Phase 2: Move each centroid to the mean of its assigned points
    const nextCentroids = centroids.map((oldC, cIdx) => {
      let sx = 0;
      let sy = 0;
      let sz = 0;
      let count = 0;
      for (let i = 0; i < points.length; i++) {
        if (assignments[i] === cIdx) {
          sx += points[i].x;
          sy += points[i].y;
          sz += points[i].z;
          count++;
        }
      }
      if (count === 0) return oldC;
      return { x: sx / count, y: sy / count, z: sz / count };
    });

    const maxMove = nextCentroids.reduce(
      (mx, c, idx) => Math.max(mx, distSq(c, centroids[idx])),
      0
    );

    setCentroids(nextCentroids);
    setTrails((prev) =>
      nextCentroids.map((c, idx) => [...(prev[idx] ?? []), c])
    );
    setIteration((it) => it + 1);

    if (maxMove < 1e-6) {
      setPhase('converged');
      setPlaying(false);
    } else {
      setPhase('updated');
    }
  }, [phase, points, centroids, assignments, iteration]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      stepLloyd();
    }, 750);
    return () => window.clearInterval(timer);
  }, [playing, stepLloyd]);

  const inertia = useMemo(
    () => computeInertia(points, centroids, assignments),
    [points, centroids, assignments]
  );

  const syncScene = useCallback(
    (
      pts: Vec3[],
      curCentroids: Vec3[],
      curAssign: number[],
      curTrails: Vec3[][],
      linksVis: boolean,
      trailsVis: boolean
    ) => {
      const group = dynamicGroupRef.current;
      if (!group) return;

      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        disposeObject3D(child);
      }

      const ptGeo = new THREE.SphereGeometry(0.068, 14, 14);
      const neutralMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.45,
      });
      const clusterMats = CLUSTER_COLORS.map(
        (hex) =>
          new THREE.MeshStandardMaterial({
            color: hex,
            roughness: 0.4,
          })
      );

      // Data points + optional assignment lines
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const cIdx = curAssign[i];
        const mat = cIdx >= 0 && cIdx < clusterMats.length ? clusterMats[cIdx] : neutralMat;
        const sphere = new THREE.Mesh(ptGeo, mat);
        sphere.position.set(p.x, p.y, p.z);
        group.add(sphere);

        if (linksVis && cIdx >= 0 && cIdx < curCentroids.length) {
          const target = curCentroids[cIdx];
          const lineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(p.x, p.y, p.z),
            new THREE.Vector3(target.x, target.y, target.z),
          ]);
          const lineMat = new THREE.LineBasicMaterial({
            color: CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length],
            transparent: true,
            opacity: 0.35,
          });
          group.add(new THREE.Line(lineGeo, lineMat));
        }
      }

      // Centroids + optional trails
      const centroidGeo = new THREE.OctahedronGeometry(0.16, 0);
      const ringGeo = new THREE.TorusGeometry(0.22, 0.022, 10, 24);

      for (let cIdx = 0; cIdx < curCentroids.length; cIdx++) {
        const c = curCentroids[cIdx];
        const hex = CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length];
        const cMat = new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.35,
          roughness: 0.25,
          metalness: 0.15,
        });
        const diamond = new THREE.Mesh(centroidGeo, cMat);
        diamond.position.set(c.x, c.y, c.z);
        group.add(diamond);

        const halo = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.set(c.x, c.y, c.z);
        group.add(halo);

        if (trailsVis && curTrails[cIdx] && curTrails[cIdx].length > 1) {
          const trailPts = curTrails[cIdx].map((t) => new THREE.Vector3(t.x, t.y, t.z));
          const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPts);
          const trailMat = new THREE.LineBasicMaterial({ color: hex });
          group.add(new THREE.Line(trailGeo, trailMat));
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

      syncScene(points, centroids, assignments, trails, showLinks, showTrails);

      return () => {
        disposeObject3D(grid);
        disposeObject3D(dyn);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    syncScene(points, centroids, assignments, trails, showLinks, showTrails);
  }, [points, centroids, assignments, trails, showLinks, showTrails, syncScene]);

  const phaseLabel =
    phase === 'init'
      ? 'Initialized'
      : phase === 'assigned'
      ? 'Points Assigned'
      : phase === 'updated'
      ? 'Centroids Moved'
      : 'Converged';

  return (
    <FigureBox
      title="3D k-Means Clustering: Centroid Assignment & Convergence"
      caption="Orbit the 3D feature space and press Step or Play to watch Lloyd's algorithm alternate between assigning points to their nearest centroid (diamonds) and moving centroids to cluster means. Compare 'Bad Init' to see local-optima sensitivity."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'Clusters (k)', value: k, color: CLUSTER_HEX_STR[(k - 1) % CLUSTER_HEX_STR.length] },
            { label: 'Iteration', value: iteration, color: '#a5b4fc' },
            { label: 'Inertia (WCSS)', value: inertia.toFixed(2), color: '#fbbf24' },
            { label: 'Phase', value: phaseLabel, color: phase === 'converged' ? '#34d399' : '#7dd3fc' },
          ]}
        />
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PlayControls
              playing={playing}
              onPlay={() => {
                if (phase === 'converged') {
                  resetRun(presetId, k, seedOffset);
                  setPlaying(true);
                } else {
                  setPlaying(true);
                }
              }}
              onPause={() => setPlaying(false)}
              onStep={stepLloyd}
              onReset={() => resetRun(presetId, k, seedOffset)}
            />

            <button
              type="button"
              onClick={() => {
                const nextSeed = seedOffset + 1;
                setSeedOffset(nextSeed);
                resetRun(presetId, k, nextSeed);
              }}
              className="preset-btn text-xs"
            >
              🎲 Randomize Init
            </button>
          </div>

          <Presets
            presets={[
              {
                label: '3 Clusters',
                onApply: () => {
                  setPresetId('three-blobs');
                  setK(3);
                  setSeedOffset(0);
                  resetRun('three-blobs', 3, 0);
                },
              },
              {
                label: '4 Clusters',
                onApply: () => {
                  setPresetId('four-blobs');
                  setK(4);
                  setSeedOffset(0);
                  resetRun('four-blobs', 4, 0);
                },
              },
              {
                label: 'Bad Init (Local Opt)',
                onApply: () => {
                  setPresetId('bad-init');
                  setK(3);
                  setSeedOffset(0);
                  resetRun('bad-init', 3, 0);
                },
              },
              {
                label: 'Elongated Blobs',
                onApply: () => {
                  setPresetId('elongated');
                  setK(3);
                  setSeedOffset(0);
                  resetRun('elongated', 3, 0);
                },
              },
            ]}
            onReset={() => {
              setPresetId('three-blobs');
              setK(3);
              setSeedOffset(0);
              resetRun('three-blobs', 3, 0);
            }}
          />

          <div className="flex flex-wrap items-center gap-3">
            <Slider
              label="Number of Clusters (k)"
              value={k}
              min={2}
              max={5}
              step={1}
              formatValue={(v) => `${Math.round(v)}`}
              onChange={(v) => {
                const nextK = Math.round(v);
                setK(nextK);
                resetRun(presetId, nextK, seedOffset);
              }}
            />
            <Toggle label="Assignment Lines" value={showLinks} onChange={setShowLinks} />
            <Toggle label="Centroid Trails" value={showTrails} onChange={setShowTrails} />
          </div>
        </div>
      }
    >
      <ThreeCanvas
        onSetup={handleSetup}
        cameraPosition={[4.6, 3.8, 4.6]}
        target={[0, 0.85, 0]}
        height={370}
      />
    </FigureBox>
  );
}
