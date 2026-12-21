'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import {
  LiveValuesPanel,
  PlayControls,
  Presets,
  Slider,
  Toggle,
} from '@/components/figures/FigureControls';

interface Point2D {
  id: number;
  x: number;
  y: number;
  label?: string;
}

interface Centroid2D {
  x: number;
  y: number;
}

type PresetId = 'tshirt' | 'customers' | 'bad-init' | 'rings';
type StepPhase = 'init' | 'assigned' | 'updated' | 'converged';

interface PresetConfig {
  id: PresetId;
  label: string;
  xLabel: string;
  yLabel: string;
  xUnit: string;
  yUnit: string;
  xDomain: [number, number];
  yDomain: [number, number];
  defaultK: number;
  clusterNames?: string[];
  points: Point2D[];
  initialCentroids: Centroid2D[];
}

const CLUSTER_COLORS = [
  '#4f46e5', // indigo
  '#ea580c', // orange
  '#059669', // emerald
  '#e11d48', // rose
  '#0284c7', // sky
];

const CLUSTER_TINTS = [
  'rgba(79, 70, 229, 0.11)',
  'rgba(234, 88, 12, 0.11)',
  'rgba(5, 150, 105, 0.11)',
  'rgba(225, 29, 72, 0.11)',
  'rgba(2, 132, 199, 0.11)',
];

const CLUSTER_LIGHT_HEX = ['#818cf8', '#fb923c', '#34d399', '#fb7185', '#38bdf8'];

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

function buildRingsPreset(): Point2D[] {
  const pts: Point2D[] = [];
  let id = 1;
  for (let i = 0; i < 14; i++) {
    const a = (2 * Math.PI * i) / 14;
    pts.push({
      id: id++,
      x: 5 + Math.cos(a) * 1.15,
      y: 5 + Math.sin(a) * 1.15,
    });
  }
  for (let i = 0; i < 22; i++) {
    const a = (2 * Math.PI * i) / 22 + 0.12;
    pts.push({
      id: id++,
      x: 5 + Math.cos(a) * 3.4,
      y: 5 + Math.sin(a) * 3.4,
    });
  }
  return pts;
}

const PRESETS: Record<PresetId, PresetConfig> = {
  tshirt: {
    id: 'tshirt',
    label: 'T-Shirt Sizing (3 Sizes)',
    xLabel: 'Height (cm)',
    yLabel: 'Weight (kg)',
    xUnit: ' cm',
    yUnit: ' kg',
    xDomain: [150, 195],
    yDomain: [45, 95],
    defaultK: 3,
    clusterNames: ['Small (S)', 'Medium (M)', 'Large (L)', 'XL', 'XXL'],
    // Includes the exact 9 named shoppers from the lesson motivating table plus 9 nearby shoppers
    points: [
      { id: 1, x: 156, y: 52, label: 'Amina' },
      { id: 2, x: 160, y: 55, label: 'Rafi' },
      { id: 3, x: 158, y: 50, label: 'Nadia' },
      { id: 4, x: 162, y: 57 },
      { id: 5, x: 155, y: 54 },
      { id: 6, x: 161, y: 51 },
      { id: 7, x: 170, y: 68, label: 'Tariq' },
      { id: 8, x: 173, y: 72, label: 'Maya' },
      { id: 9, x: 175, y: 70, label: 'Sadia' },
      { id: 10, x: 169, y: 73 },
      { id: 11, x: 174, y: 66 },
      { id: 12, x: 172, y: 75 },
      { id: 13, x: 184, y: 84, label: 'Imran' },
      { id: 14, x: 187, y: 88, label: 'Kamal' },
      { id: 15, x: 189, y: 85, label: 'Farhan' },
      { id: 16, x: 183, y: 89 },
      { id: 17, x: 188, y: 82 },
      { id: 18, x: 185, y: 86 },
    ],
    // Deliberately slightly off-center so beginners can watch the 2-step dance converge cleanly!
    initialCentroids: [
      { x: 163, y: 63 },
      { x: 177, y: 62 },
      { x: 179, y: 80 },
    ],
  },
  customers: {
    id: 'customers',
    label: 'Coffee Shop Customers',
    xLabel: 'Visits per Month',
    yLabel: 'Avg. Spend ($)',
    xUnit: ' visits',
    yUnit: '$',
    xDomain: [0, 30],
    yDomain: [0, 32],
    defaultK: 3,
    clusterNames: ['Casual', 'Regulars', 'VIP Fans', 'Group 4', 'Group 5'],
    points: [
      { id: 1, x: 3, y: 6 }, { id: 2, x: 5, y: 8 }, { id: 3, x: 4, y: 11 },
      { id: 4, x: 7, y: 7 }, { id: 5, x: 6, y: 5 }, { id: 6, x: 8, y: 10 },
      { id: 7, x: 14, y: 16 }, { id: 8, x: 16, y: 14 }, { id: 9, x: 15, y: 19 },
      { id: 10, x: 18, y: 17 }, { id: 11, x: 13, y: 18 }, { id: 12, x: 17, y: 15 },
      { id: 13, x: 24, y: 24 }, { id: 14, x: 26, y: 27 }, { id: 15, x: 23, y: 28 },
      { id: 16, x: 27, y: 25 }, { id: 17, x: 25, y: 22 }, { id: 18, x: 28, y: 29 },
    ],
    initialCentroids: [
      { x: 11, y: 10 },
      { x: 19, y: 12 },
      { x: 16, y: 25 },
    ],
  },
  'bad-init': {
    id: 'bad-init',
    label: 'Bad Init (Local Trap)',
    xLabel: 'Feature 1',
    yLabel: 'Feature 2',
    xUnit: '',
    yUnit: '',
    xDomain: [0, 10],
    yDomain: [0, 10],
    defaultK: 3,
    points: [
      // Left blob
      { id: 1, x: 1.8, y: 5.0 }, { id: 2, x: 2.2, y: 5.6 }, { id: 3, x: 2.5, y: 4.5 },
      { id: 4, x: 1.6, y: 4.3 }, { id: 5, x: 2.4, y: 5.2 }, { id: 6, x: 2.0, y: 6.0 },
      // Top-right blob
      { id: 7, x: 7.4, y: 7.8 }, { id: 8, x: 8.1, y: 8.2 }, { id: 9, x: 7.8, y: 7.2 },
      { id: 10, x: 8.5, y: 7.6 }, { id: 11, x: 7.2, y: 8.4 }, { id: 12, x: 8.0, y: 7.7 },
      // Bottom-right blob
      { id: 13, x: 7.5, y: 2.2 }, { id: 14, x: 8.2, y: 2.6 }, { id: 15, x: 7.7, y: 1.7 },
      { id: 16, x: 8.4, y: 1.9 }, { id: 17, x: 7.1, y: 2.5 }, { id: 18, x: 8.0, y: 2.1 },
    ],
    // Two centroids jammed inside left blob -> splits left blob and merges both right blobs!
    initialCentroids: [
      { x: 1.7, y: 5.9 },
      { x: 2.1, y: 4.1 },
      { x: 7.6, y: 5.0 },
    ],
  },
  rings: {
    id: 'rings',
    label: 'Rings (k-Means Limit)',
    xLabel: 'Feature 1',
    yLabel: 'Feature 2',
    xUnit: '',
    yUnit: '',
    xDomain: [0, 10],
    yDomain: [0, 10],
    defaultK: 2,
    points: buildRingsPreset(),
    initialCentroids: [
      { x: 3.4, y: 5.2 },
      { x: 6.6, y: 4.8 },
    ],
  },
};

function makeInitialCentroids(preset: PresetConfig, k: number, seedOffset: number): Centroid2D[] {
  if (seedOffset === 0 && k === preset.initialCentroids.length) {
    return preset.initialCentroids.map((c) => ({ ...c }));
  }
  const rng = mulberry32(41 + k * 23 + seedOffset * 67 + preset.id.length * 13);
  const [x0, x1] = preset.xDomain;
  const [y0, y1] = preset.yDomain;
  const padX = (x1 - x0) * 0.14;
  const padY = (y1 - y0) * 0.14;
  const out: Centroid2D[] = [];
  for (let i = 0; i < k; i++) {
    out.push({
      x: x0 + padX + rng() * (x1 - x0 - 2 * padX),
      y: y0 + padY + rng() * (y1 - y0 - 2 * padY),
    });
  }
  return out;
}

/**
 * Normalized squared distance in [0,1]x[0,1] domain space so presets with
 * different axis spans (e.g. Height 150-195 vs Weight 45-95) behave cleanly,
 * while also letting us display plain-English Euclidean distance in data units.
 */
function distSqRaw(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

function assignPoints(points: Point2D[], centroids: Centroid2D[]): number[] {
  return points.map((p) => {
    let bestIdx = 0;
    let bestD = Infinity;
    for (let c = 0; c < centroids.length; c++) {
      const d = distSqRaw(p, centroids[c]);
      if (d < bestD) {
        bestD = d;
        bestIdx = c;
      }
    }
    return bestIdx;
  });
}

function computeWcss(points: Point2D[], centroids: Centroid2D[], assignments: number[]): number {
  if (centroids.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const idx = assignments[i];
    if (idx >= 0 && idx < centroids.length) {
      sum += distSqRaw(points[i], centroids[idx]);
    } else {
      let best = Infinity;
      for (const c of centroids) {
        best = Math.min(best, distSqRaw(points[i], c));
      }
      sum += best;
    }
  }
  return sum;
}

/**
 * Exact Sutherland-Hodgman half-plane clipping for crisp 2D Voronoi cells in pixel coordinates.
 */
function computeVoronoiPolygon(
  targetIdx: number,
  pxCentroids: { x: number; y: number }[],
  width: number,
  height: number
): [number, number][] {
  let poly: [number, number][] = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  const ci = pxCentroids[targetIdx];

  for (let j = 0; j < pxCentroids.length; j++) {
    if (j === targetIdx) continue;
    const cj = pxCentroids[j];
    const mx = (ci.x + cj.x) / 2;
    const my = (ci.y + cj.y) / 2;
    // Normal pointing from cj toward ci (keep half-plane closer to ci)
    const nx = ci.x - cj.x;
    const ny = ci.y - cj.y;

    const inside = (pt: [number, number]) => (pt[0] - mx) * nx + (pt[1] - my) * ny >= 0;

    const nextPoly: [number, number][] = [];
    for (let e = 0; e < poly.length; e++) {
      const a = poly[e];
      const b = poly[(e + 1) % poly.length];
      const aIn = inside(a);
      const bIn = inside(b);
      if (aIn && bIn) {
        nextPoly.push(b);
      } else if (aIn && !bIn) {
        const da = (a[0] - mx) * nx + (a[1] - my) * ny;
        const db = (b[0] - mx) * nx + (b[1] - my) * ny;
        const t = da / (da - db);
        nextPoly.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      } else if (!aIn && bIn) {
        const da = (a[0] - mx) * nx + (a[1] - my) * ny;
        const db = (b[0] - mx) * nx + (b[1] - my) * ny;
        const t = da / (da - db);
        nextPoly.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        nextPoly.push(b);
      }
    }
    poly = nextPoly;
    if (poly.length === 0) break;
  }

  return poly;
}

export function KMeansFigure() {
  const svgRef = useRef<SVGSVGElement>(null);

  const [presetId, setPresetId] = useState<PresetId>('tshirt');
  const [k, setK] = useState<number>(PRESETS.tshirt.defaultK);
  const [seedOffset, setSeedOffset] = useState<number>(0);

  const [points, setPoints] = useState<Point2D[]>(() =>
    PRESETS.tshirt.points.map((p) => ({ ...p }))
  );
  const [centroids, setCentroids] = useState<Centroid2D[]>(() =>
    makeInitialCentroids(PRESETS.tshirt, PRESETS.tshirt.defaultK, 0)
  );
  const [trails, setTrails] = useState<Centroid2D[][]>(() =>
    makeInitialCentroids(PRESETS.tshirt, PRESETS.tshirt.defaultK, 0).map((c) => [c])
  );
  // Start with initial assignment already visible so first-time readers immediately see clusters!
  const [assignments, setAssignments] = useState<number[]>(() =>
    assignPoints(
      PRESETS.tshirt.points,
      makeInitialCentroids(PRESETS.tshirt, PRESETS.tshirt.defaultK, 0)
    )
  );
  const [iteration, setIteration] = useState<number>(0);
  const [phase, setPhase] = useState<StepPhase>('assigned');
  const [playing, setPlaying] = useState<boolean>(false);

  const [showVoronoi, setShowVoronoi] = useState<boolean>(true);
  const [showLinks, setShowLinks] = useState<boolean>(true);
  const [showTrails, setShowTrails] = useState<boolean>(true);
  const [selectedPointId, setSelectedPointId] = useState<number | null>(7); // Tariq highlighted on load

  const preset = PRESETS[presetId];

  const resetRun = useCallback(
    (nextPresetId: PresetId, nextK: number, nextSeed: number, autoAssign = true) => {
      const cfg = PRESETS[nextPresetId];
      const nextPts = cfg.points.map((p) => ({ ...p }));
      const initC = makeInitialCentroids(cfg, nextK, nextSeed);
      setPlaying(false);
      setPoints(nextPts);
      setCentroids(initC);
      setTrails(initC.map((c) => [c]));
      setAssignments(
        autoAssign ? assignPoints(nextPts, initC) : new Array(nextPts.length).fill(-1)
      );
      setIteration(0);
      setPhase(autoAssign ? 'assigned' : 'init');
      setSelectedPointId(nextPresetId === 'tshirt' ? 7 : null);
    },
    []
  );

  const stepLloyd = useCallback(() => {
    if (phase === 'converged') {
      setPlaying(false);
      return;
    }

    if (phase === 'init' || phase === 'updated') {
      const nextAssign = assignPoints(points, centroids);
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

    // Move each centroid to the average (x, y) of its assigned points
    const nextCentroids = centroids.map((oldC, cIdx) => {
      let sx = 0;
      let sy = 0;
      let count = 0;
      for (let i = 0; i < points.length; i++) {
        if (assignments[i] === cIdx) {
          sx += points[i].x;
          sy += points[i].y;
          count++;
        }
      }
      if (count === 0) return oldC;
      return { x: sx / count, y: sy / count };
    });

    const maxMoveSq = nextCentroids.reduce(
      (mx, c, idx) => Math.max(mx, distSqRaw(c, centroids[idx])),
      0
    );

    setCentroids(nextCentroids);
    setTrails((prev) => nextCentroids.map((c, idx) => [...(prev[idx] ?? []), c]));
    setIteration((it) => it + 1);

    if (maxMoveSq < 1e-4) {
      setPhase('converged');
      setPlaying(false);
    } else {
      setPhase('updated');
    }
  }, [phase, points, centroids, assignments, iteration]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      stepLloyd();
    }, 850);
    return () => window.clearInterval(id);
  }, [playing, stepLloyd]);

  const wcss = useMemo(
    () => computeWcss(points, centroids, assignments),
    [points, centroids, assignments]
  );

  const selectedInfo = useMemo(() => {
    if (selectedPointId == null) return null;
    const idx = points.findIndex((p) => p.id === selectedPointId);
    if (idx < 0) return null;
    const pt = points[idx];
    const dists = centroids.map((c, cIdx) => ({
      cIdx,
      dist: Math.sqrt(distSqRaw(pt, c)),
    }));
    const assigned = assignments[idx];
    return { pt, dists, assigned };
  }, [selectedPointId, points, centroids, assignments]);

  // Render D3 SVG
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const W = 640;
    const H = 370;
    const margin = { top: 20, right: 24, bottom: 48, left: 56 };
    const iW = W - margin.left - margin.right;
    const iH = H - margin.top - margin.bottom;

    const xScale = d3.scaleLinear().domain(preset.xDomain).range([0, iW]);
    const yScale = d3.scaleLinear().domain(preset.yDomain).range([iH, 0]);

    svg.selectAll('*').remove();

    const defs = svg.append('defs');
    defs
      .append('clipPath')
      .attr('id', 'kmeans-2d-plot-clip')
      .append('rect')
      .attr('width', iW)
      .attr('height', iH);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Plot background
    g.append('rect')
      .attr('width', iW)
      .attr('height', iH)
      .attr('rx', 6)
      .attr('fill', '#ffffff')
      .attr('stroke', '#e2e8f0');

    const plotArea = g.append('g').attr('clip-path', 'url(#kmeans-2d-plot-clip)');

    // 1. Shaded Voronoi regions
    if (showVoronoi && centroids.length > 0) {
      const pxCentroids = centroids.map((c) => ({ x: xScale(c.x), y: yScale(c.y) }));
      pxCentroids.forEach((_, idx) => {
        const poly = computeVoronoiPolygon(idx, pxCentroids, iW, iH);
        if (poly.length < 3) return;
        plotArea
          .append('polygon')
          .attr('points', poly.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '))
          .attr('fill', CLUSTER_TINTS[idx % CLUSTER_TINTS.length])
          .attr('stroke', CLUSTER_COLORS[idx % CLUSTER_COLORS.length])
          .attr('stroke-opacity', 0.35)
          .attr('stroke-width', 1.4)
          .attr('stroke-dasharray', '5,4');
      });
    }

    // 2. Subtle grid lines
    g.append('g')
      .attr('transform', `translate(0,${iH})`)
      .call(d3.axisBottom(xScale).ticks(6).tickSize(-iH).tickFormat(() => ''))
      .call((sel) => sel.select('.domain').remove())
      .call((sel) => sel.selectAll('line').attr('stroke', '#e2e8f0').attr('stroke-opacity', 0.65));

    g.append('g')
      .call(d3.axisLeft(yScale).ticks(5).tickSize(-iW).tickFormat(() => ''))
      .call((sel) => sel.select('.domain').remove())
      .call((sel) => sel.selectAll('line').attr('stroke', '#e2e8f0').attr('stroke-opacity', 0.65));

    // 3. Axes
    g.append('g')
      .attr('transform', `translate(0,${iH})`)
      .call(d3.axisBottom(xScale).ticks(6))
      .call((sel) => sel.select('.domain').attr('stroke', '#94a3b8'))
      .call((sel) => sel.selectAll('text').attr('fill', '#475569').attr('font-size', 11));

    g.append('g')
      .call(d3.axisLeft(yScale).ticks(5))
      .call((sel) => sel.select('.domain').attr('stroke', '#94a3b8'))
      .call((sel) => sel.selectAll('text').attr('fill', '#475569').attr('font-size', 11));

    // Axis titles
    g.append('text')
      .attr('x', iW / 2)
      .attr('y', iH + 38)
      .attr('text-anchor', 'middle')
      .attr('fill', '#334155')
      .attr('font-size', 12)
      .attr('font-weight', 600)
      .text(preset.xLabel);

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -iH / 2)
      .attr('y', -42)
      .attr('text-anchor', 'middle')
      .attr('fill', '#334155')
      .attr('font-size', 12)
      .attr('font-weight', 600)
      .text(preset.yLabel);

    // 4. Assignment links from each point to its centroid
    if (showLinks) {
      points.forEach((p, idx) => {
        const cIdx = assignments[idx];
        if (cIdx < 0 || cIdx >= centroids.length) return;
        const c = centroids[cIdx];
        const isSelected = p.id === selectedPointId;
        plotArea
          .append('line')
          .attr('x1', xScale(p.x))
          .attr('y1', yScale(p.y))
          .attr('x2', xScale(c.x))
          .attr('y2', yScale(c.y))
          .attr('stroke', CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length])
          .attr('stroke-width', isSelected ? 2.4 : 1.2)
          .attr('stroke-opacity', isSelected ? 0.9 : 0.38)
          .attr('stroke-dasharray', isSelected ? 'none' : '3,3');
      });
    }

    // 5. Centroid movement trails
    if (showTrails) {
      trails.forEach((pathPts, cIdx) => {
        if (pathPts.length < 2) return;
        const lineGen = d3
          .line<Centroid2D>()
          .x((d) => xScale(d.x))
          .y((d) => yScale(d.y));

        plotArea
          .append('path')
          .datum(pathPts)
          .attr('d', lineGen)
          .attr('fill', 'none')
          .attr('stroke', CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length])
          .attr('stroke-width', 2.4)
          .attr('stroke-opacity', 0.75);

        pathPts.slice(0, -1).forEach((pt) => {
          plotArea
            .append('circle')
            .attr('cx', xScale(pt.x))
            .attr('cy', yScale(pt.y))
            .attr('r', 3.5)
            .attr('fill', '#ffffff')
            .attr('stroke', CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length])
            .attr('stroke-width', 1.8);
        });
      });
    }

    // 6. Draggable data points
    const ptDrag = d3
      .drag<SVGCircleElement, Point2D>()
      .on('drag', function (event, d) {
        const [xMin, xMax] = preset.xDomain;
        const [yMin, yMax] = preset.yDomain;
        const nx = Math.max(xMin + 0.2, Math.min(xMax - 0.2, xScale.invert(event.x)));
        const ny = Math.max(yMin + 0.2, Math.min(yMax - 0.2, yScale.invert(event.y)));

        setPlaying(false);
        setSelectedPointId(d.id);
        setPoints((prev) => {
          const updated = prev.map((p) => (p.id === d.id ? { ...p, x: nx, y: ny } : p));
          setAssignments(assignPoints(updated, centroids));
          return updated;
        });
        setPhase('assigned');
      });

    const pointGroups = plotArea
      .selectAll<SVGGElement, Point2D>('g.km-pt')
      .data(points, (d) => d.id)
      .join('g')
      .attr('class', 'km-pt');

    pointGroups
      .append('circle')
      .attr('cx', (d) => xScale(d.x))
      .attr('cy', (d) => yScale(d.y))
      .attr('r', (d) => (d.id === selectedPointId ? 8 : 6.2))
      .attr('fill', (_, idx) => {
        const cIdx = assignments[idx];
        return cIdx >= 0 ? CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length] : '#64748b';
      })
      .attr('stroke', (d) => (d.id === selectedPointId ? '#0f172a' : '#ffffff'))
      .attr('stroke-width', (d) => (d.id === selectedPointId ? 2.4 : 1.6))
      .style('cursor', 'grab')
      .on('click', (_, d) => setSelectedPointId(d.id))
      .call(ptDrag);

    // Show shopper names on the T-Shirt preset for immediate real-world connection
    pointGroups
      .filter((d) => Boolean(d.label))
      .append('text')
      .attr('x', (d) => xScale(d.x))
      .attr('y', (d) => yScale(d.y) - 10)
      .attr('text-anchor', 'middle')
      .attr('font-size', 9.5)
      .attr('font-weight', (d) => (d.id === selectedPointId ? 700 : 600))
      .attr('fill', '#1e293b')
      .style('pointer-events', 'none')
      .text((d) => d.label ?? '');

    // 7. Draggable centroids (large stars/diamonds with bold white halo + label)
    const starPath = d3.symbol().type(d3.symbolStar).size(260)();

    const centroidDrag = d3
      .drag<SVGGElement, { c: Centroid2D; idx: number }>()
      .on('drag', function (event, d) {
        const [xMin, xMax] = preset.xDomain;
        const [yMin, yMax] = preset.yDomain;
        const nx = Math.max(xMin + 0.2, Math.min(xMax - 0.2, xScale.invert(event.x)));
        const ny = Math.max(yMin + 0.2, Math.min(yMax - 0.2, yScale.invert(event.y)));

        setPlaying(false);
        setCentroids((prev) => {
          const next = prev.map((c, idx) => (idx === d.idx ? { x: nx, y: ny } : c));
          setAssignments(assignPoints(points, next));
          setTrails(next.map((c) => [c]));
          return next;
        });
        setIteration(0);
        setPhase('assigned');
      });

    const centroidData = centroids.map((c, idx) => ({ c, idx }));
    const cGroups = plotArea
      .selectAll<SVGGElement, { c: Centroid2D; idx: number }>('g.km-centroid')
      .data(centroidData)
      .join('g')
      .attr('class', 'km-centroid')
      .attr('transform', (d) => `translate(${xScale(d.c.x)},${yScale(d.c.y)})`)
      .style('cursor', 'grab')
      .call(centroidDrag);

    cGroups
      .append('circle')
      .attr('r', 15)
      .attr('fill', '#ffffff')
      .attr('fill-opacity', 0.82)
      .attr('stroke', (d) => CLUSTER_COLORS[d.idx % CLUSTER_COLORS.length])
      .attr('stroke-width', 2);

    cGroups
      .append('path')
      .attr('d', starPath)
      .attr('fill', (d) => CLUSTER_COLORS[d.idx % CLUSTER_COLORS.length])
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.4);

    cGroups
      .append('text')
      .attr('y', 26)
      .attr('text-anchor', 'middle')
      .attr('font-size', 10.5)
      .attr('font-weight', 700)
      .attr('fill', (d) => CLUSTER_COLORS[d.idx % CLUSTER_COLORS.length])
      .style('pointer-events', 'none')
      .text((d) =>
        preset.clusterNames && preset.clusterNames[d.idx]
          ? `μ${d.idx + 1} · ${preset.clusterNames[d.idx]}`
          : `Center μ${d.idx + 1}`
      );
  }, [
    preset,
    points,
    centroids,
    assignments,
    trails,
    showVoronoi,
    showLinks,
    showTrails,
    selectedPointId,
  ]);

  const narration =
    phase === 'init'
      ? 'Start: k centers (stars) are placed on the map. Press Step or Play to group every point to its nearest star!'
      : phase === 'assigned'
      ? 'Step 1 — Assign: Every dot joined the closest star center (colored regions show each center’s territory). Press Step to move each star to the average of its group!'
      : phase === 'updated'
      ? 'Step 2 — Move Centers: Each star slid to the average (mean) of its dots, shrinking total distance (WCSS). Press Step to check if any dot switches sides!'
      : 'Converged! No dot wants to switch groups and every star sits at its group’s exact average. Try dragging a star or dot to test it!';

  const phaseLabel =
    phase === 'init'
      ? 'Ready'
      : phase === 'assigned'
      ? 'Points Assigned'
      : phase === 'updated'
      ? 'Centers Moved'
      : 'Converged ✓';

  return (
    <FigureBox
      title="2D Interactive k-Means Playground: Watch Clusters Form Step-by-Step"
      caption="Press Step or Play to watch the 2-step dance (Assign dots → Move star centers to the group average). You can also drag any dot or star center directly, or click any dot to inspect its distance to every center."
      liveValues={
        <LiveValuesPanel
          values={[
            { label: 'Clusters (k)', value: k, color: CLUSTER_LIGHT_HEX[(k - 1) % CLUSTER_LIGHT_HEX.length] },
            { label: 'Round', value: iteration, color: '#a5b4fc' },
            { label: 'WCSS (Inertia)', value: wcss.toFixed(1), color: '#fbbf24' },
            { label: 'Status', value: phaseLabel, color: phase === 'converged' ? '#34d399' : '#7dd3fc' },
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
                  resetRun(presetId, k, seedOffset, false);
                  setPlaying(true);
                } else {
                  setPlaying(true);
                }
              }}
              onPause={() => setPlaying(false)}
              onStep={stepLloyd}
              onReset={() => resetRun(presetId, k, seedOffset, false)}
            />

            <button
              type="button"
              onClick={() => {
                const nextSeed = seedOffset + 1;
                setSeedOffset(nextSeed);
                resetRun(presetId, k, nextSeed, true);
              }}
              className="preset-btn text-xs"
            >
              🎲 Randomize Starting Centers
            </button>
          </div>

          <Presets
            presets={[
              {
                label: PRESETS.tshirt.label,
                onApply: () => {
                  setPresetId('tshirt');
                  setK(PRESETS.tshirt.defaultK);
                  setSeedOffset(0);
                  resetRun('tshirt', PRESETS.tshirt.defaultK, 0, true);
                },
              },
              {
                label: PRESETS.customers.label,
                onApply: () => {
                  setPresetId('customers');
                  setK(PRESETS.customers.defaultK);
                  setSeedOffset(0);
                  resetRun('customers', PRESETS.customers.defaultK, 0, true);
                },
              },
              {
                label: PRESETS['bad-init'].label,
                onApply: () => {
                  setPresetId('bad-init');
                  setK(PRESETS['bad-init'].defaultK);
                  setSeedOffset(0);
                  resetRun('bad-init', PRESETS['bad-init'].defaultK, 0, true);
                },
              },
              {
                label: PRESETS.rings.label,
                onApply: () => {
                  setPresetId('rings');
                  setK(PRESETS.rings.defaultK);
                  setSeedOffset(0);
                  resetRun('rings', PRESETS.rings.defaultK, 0, true);
                },
              },
            ]}
            onReset={() => {
              setPresetId('tshirt');
              setK(PRESETS.tshirt.defaultK);
              setSeedOffset(0);
              resetRun('tshirt', PRESETS.tshirt.defaultK, 0, true);
            }}
          />

          <div className="flex flex-wrap items-center gap-3">
            <Slider
              label="Number of Groups (k)"
              value={k}
              min={2}
              max={5}
              step={1}
              formatValue={(v) => `${Math.round(v)}`}
              onChange={(v) => {
                const nextK = Math.round(v);
                setK(nextK);
                resetRun(presetId, nextK, seedOffset, true);
              }}
            />
            <Toggle label="Territory Zones (Voronoi)" value={showVoronoi} onChange={setShowVoronoi} />
            <Toggle label="Distance Links" value={showLinks} onChange={setShowLinks} />
            <Toggle label="Center Trails" value={showTrails} onChange={setShowTrails} />
          </div>
        </div>
      }
    >
      {/* Plain-English step narrator for first-time readers */}
      <div className="px-4 py-2 bg-indigo-50/90 border-b border-indigo-100 text-xs text-indigo-950 font-medium leading-relaxed">
        {narration}
      </div>

      {/* Responsive SVG canvas */}
      <svg
        ref={svgRef}
        viewBox="0 0 640 370"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Interactive 2D k-Means clustering visualization"
      />

      {/* Selected-point distance inspector */}
      {selectedInfo && (
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-700">
          <span className="font-semibold text-slate-900">
            Selected {selectedInfo.pt.label ? `${selectedInfo.pt.label}` : `Point #${selectedInfo.pt.id}`} (
            {selectedInfo.pt.x.toFixed(1)}
            {preset.xUnit}, {selectedInfo.pt.y.toFixed(1)}
            {preset.yUnit}):
          </span>
          {selectedInfo.dists.map(({ cIdx, dist }) => {
            const isWinner = cIdx === selectedInfo.assigned;
            return (
              <span
                key={cIdx}
                className={isWinner ? 'font-bold px-1.5 py-0.5 rounded bg-white border border-slate-300' : 'text-slate-500'}
                style={isWinner ? { color: CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length] } : undefined}
              >
                d(μ{cIdx + 1}) = {dist.toFixed(1)}
                {isWinner ? ' ← Closest' : ''}
              </span>
            );
          })}
        </div>
      )}
    </FigureBox>
  );
}
