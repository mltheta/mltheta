'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Slider, Toggle, Presets } from '@/components/figures/FigureControls';

// ─── Types ───────────────────────────────────────────────────────────────────

interface TrainPoint {
  id: number;
  x1: number;
  x2: number;
  label: 0 | 1;
}

interface QueryPoint {
  x1: number;
  x2: number;
}

type MetricType = 'euclidean' | 'manhattan' | 'chebyshev';

interface PresetDef {
  id: string;
  label: string;
  points: TrainPoint[];
  query: QueryPoint;
  k: number;
}

// ─── Presets ─────────────────────────────────────────────────────────────────

const PRESETS: PresetDef[] = [
  {
    id: 'clusters',
    label: 'Two Clusters',
    k: 3,
    query: { x1: 5.0, x2: 5.1 },
    points: [
      { id: 1, x1: 1.6, x2: 2.2, label: 0 },
      { id: 2, x1: 2.4, x2: 3.1, label: 0 },
      { id: 3, x1: 3.0, x2: 1.9, label: 0 },
      { id: 4, x1: 3.7, x2: 3.8, label: 0 },
      { id: 5, x1: 2.1, x2: 4.5, label: 0 },
      { id: 6, x1: 4.1, x2: 2.7, label: 0 },
      { id: 7, x1: 1.4, x2: 3.6, label: 0 },
      { id: 8, x1: 6.2, x2: 6.4, label: 1 },
      { id: 9, x1: 7.0, x2: 7.6, label: 1 },
      { id: 10, x1: 7.8, x2: 6.1, label: 1 },
      { id: 11, x1: 8.4, x2: 7.9, label: 1 },
      { id: 12, x1: 6.5, x2: 8.2, label: 1 },
      { id: 13, x1: 5.7, x2: 7.1, label: 1 },
      { id: 14, x1: 8.2, x2: 5.4, label: 1 },
    ],
  },
  {
    id: 'overlapping',
    label: 'Overlapping',
    k: 5,
    query: { x1: 5.0, x2: 5.0 },
    points: [
      { id: 1, x1: 2.2, x2: 3.0, label: 0 },
      { id: 2, x1: 3.4, x2: 4.6, label: 0 },
      { id: 3, x1: 4.3, x2: 3.6, label: 0 },
      { id: 4, x1: 4.9, x2: 5.8, label: 0 },
      { id: 5, x1: 5.5, x2: 4.1, label: 0 },
      { id: 6, x1: 3.1, x2: 2.3, label: 0 },
      { id: 7, x1: 4.0, x2: 6.2, label: 0 },
      { id: 8, x1: 4.6, x2: 4.5, label: 1 },
      { id: 9, x1: 5.4, x2: 5.5, label: 1 },
      { id: 10, x1: 6.1, x2: 4.7, label: 1 },
      { id: 11, x1: 6.8, x2: 6.9, label: 1 },
      { id: 12, x1: 7.6, x2: 5.9, label: 1 },
      { id: 13, x1: 5.8, x2: 7.3, label: 1 },
      { id: 14, x1: 7.9, x2: 7.8, label: 1 },
    ],
  },
  {
    id: 'nonlinear',
    label: 'Non-Linear Arc',
    k: 3,
    query: { x1: 5.0, x2: 5.2 },
    points: [
      { id: 1, x1: 1.8, x2: 4.2, label: 0 },
      { id: 2, x1: 2.7, x2: 6.4, label: 0 },
      { id: 3, x1: 4.2, x2: 7.6, label: 0 },
      { id: 4, x1: 5.8, x2: 7.6, label: 0 },
      { id: 5, x1: 7.3, x2: 6.4, label: 0 },
      { id: 6, x1: 8.2, x2: 4.2, label: 0 },
      { id: 7, x1: 5.0, x2: 7.9, label: 0 },
      { id: 8, x1: 3.4, x2: 3.2, label: 1 },
      { id: 9, x1: 4.2, x2: 4.8, label: 1 },
      { id: 10, x1: 5.0, x2: 5.6, label: 1 },
      { id: 11, x1: 5.8, x2: 4.8, label: 1 },
      { id: 12, x1: 6.6, x2: 3.2, label: 1 },
      { id: 13, x1: 5.0, x2: 3.8, label: 1 },
      { id: 14, x1: 5.0, x2: 2.4, label: 1 },
    ],
  },
  {
    id: 'outlier',
    label: 'Outlier Trap',
    k: 5,
    query: { x1: 6.8, x2: 6.9 },
    points: [
      { id: 1, x1: 1.8, x2: 2.1, label: 0 },
      { id: 2, x1: 2.6, x2: 3.2, label: 0 },
      { id: 3, x1: 3.2, x2: 1.8, label: 0 },
      { id: 4, x1: 2.0, x2: 3.9, label: 0 },
      { id: 5, x1: 3.8, x2: 2.9, label: 0 },
      { id: 6, x1: 1.5, x2: 2.9, label: 0 },
      { id: 7, x1: 6.9, x2: 7.0, label: 0 }, // Outlier inside Class 1!
      { id: 8, x1: 6.0, x2: 6.5, label: 1 },
      { id: 9, x1: 7.6, x2: 6.4, label: 1 },
      { id: 10, x1: 7.4, x2: 7.9, label: 1 },
      { id: 11, x1: 6.3, x2: 7.8, label: 1 },
      { id: 12, x1: 8.3, x2: 7.4, label: 1 },
      { id: 13, x1: 8.1, x2: 5.8, label: 1 },
      { id: 14, x1: 5.8, x2: 7.2, label: 1 },
    ],
  },
];

// ─── Distance & Prediction Helpers ───────────────────────────────────────────

function computeDistance(
  ax1: number,
  ax2: number,
  bx1: number,
  bx2: number,
  metric: MetricType,
): number {
  const dx = Math.abs(ax1 - bx1);
  const dy = Math.abs(ax2 - bx2);
  if (metric === 'manhattan') return dx + dy;
  if (metric === 'chebyshev') return Math.max(dx, dy);
  return Math.hypot(dx, dy);
}

interface NeighborResult {
  point: TrainPoint;
  dist: number;
  weight: number;
}

function evaluateQuery(
  points: TrainPoint[],
  q: QueryPoint,
  k: number,
  metric: MetricType,
  weighted: boolean,
) {
  const eps = 1e-4;
  const sorted = points
    .map((p) => {
      const dist = computeDistance(q.x1, q.x2, p.x1, p.x2, metric);
      return { point: p, dist, weight: weighted ? 1 / (dist + eps) : 1 };
    })
    .sort((a, b) => a.dist - b.dist);

  const clampedK = Math.min(k, sorted.length);
  const neighbors: NeighborResult[] = sorted.slice(0, clampedK);
  const radius = neighbors.length > 0 ? neighbors[neighbors.length - 1].dist : 0;

  let score0 = 0;
  let score1 = 0;
  let count0 = 0;
  let count1 = 0;

  for (const n of neighbors) {
    if (n.point.label === 0) {
      score0 += n.weight;
      count0 += 1;
    } else {
      score1 += n.weight;
      count1 += 1;
    }
  }

  const totalScore = score0 + score1 || 1;
  const prob0 = score0 / totalScore;
  const prob1 = score1 / totalScore;
  const isTie = Math.abs(score0 - score1) < 1e-9;
  const predicted: 0 | 1 | 'tie' = isTie ? 'tie' : score1 > score0 ? 1 : 0;

  return {
    neighbors,
    radius,
    score0,
    score1,
    count0,
    count1,
    prob0,
    prob1,
    predicted,
  };
}

// ─── Component ───────────────────────────────────────────────────────────────

export function KNNFigure() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 620, height: 360 });

  const [activePreset, setActivePreset] = useState<string>('clusters');
  const [points, setPoints] = useState<TrainPoint[]>(PRESETS[0].points);
  const [query, setQuery] = useState<QueryPoint>(PRESETS[0].query);
  const [k, setK] = useState<number>(PRESETS[0].k);
  const [metric, setMetric] = useState<MetricType>('euclidean');
  const [weighted, setWeighted] = useState<boolean>(false);
  const [showRegions, setShowRegions] = useState<boolean>(true);

  // Responsive resize
  useEffect(() => {
    if (!containerRef.current) return;
    const updateSize = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      const width = rect?.width ?? 620;
      const height =
        width < 480 ? 300 : Math.round(Math.min(390, Math.max(300, width * 0.56)));
      setDimensions({ width, height });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const evaluation = useMemo(
    () => evaluateQuery(points, query, k, metric, weighted),
    [points, query, k, metric, weighted],
  );

  // ── D3 Render ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const { width, height } = dimensions;
    const isMobile = width < 500;
    const margin = isMobile
      ? { top: 18, right: 18, bottom: 34, left: 36 }
      : { top: 22, right: 24, bottom: 38, left: 46 };

    const iW = width - margin.left - margin.right;
    const iH = height - margin.top - margin.bottom;

    const DOMAIN: [number, number] = [0, 10];
    const xs = d3.scaleLinear().domain(DOMAIN).range([0, iW]);
    const ys = d3.scaleLinear().domain(DOMAIN).range([iH, 0]);

    svg.selectAll('*').remove();

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Clip path for plot area
    const clipId = 'knn-plot-clip';
    svg
      .append('defs')
      .append('clipPath')
      .attr('id', clipId)
      .append('rect')
      .attr('width', iW)
      .attr('height', iH);

    const plotArea = g.append('g').attr('clip-path', `url(#${clipId})`);

    // 1. Optional Decision Regions Grid
    if (showRegions) {
      const nx = isMobile ? 28 : 38;
      const ny = isMobile ? 20 : 28;
      const dx = 10 / nx;
      const dy = 10 / ny;
      const cellW = iW / nx + 0.6;
      const cellH = iH / ny + 0.6;

      const cells: { cx: number; cy: number; pred: 0 | 1 | 'tie' }[] = [];
      for (let ix = 0; ix < nx; ix++) {
        for (let iy = 0; iy < ny; iy++) {
          const cx = (ix + 0.5) * dx;
          const cy = (iy + 0.5) * dy;
          const res = evaluateQuery(points, { x1: cx, x2: cy }, k, metric, weighted);
          cells.push({ cx: ix * dx, cy: (iy + 1) * dy, pred: res.predicted });
        }
      }

      plotArea
        .selectAll('rect.region-cell')
        .data(cells)
        .enter()
        .append('rect')
        .attr('class', 'region-cell')
        .attr('x', (d) => xs(d.cx))
        .attr('y', (d) => ys(d.cy))
        .attr('width', cellW)
        .attr('height', cellH)
        .attr('fill', (d) =>
          d.pred === 0 ? '#3b82f6' : d.pred === 1 ? '#f97316' : '#94a3b8',
        )
        .attr('opacity', 0.14);
    }

    // 2. Grid lines
    const ticks = [0, 2, 4, 6, 8, 10];
    plotArea
      .selectAll('line.grid-x')
      .data(ticks)
      .enter()
      .append('line')
      .attr('x1', (d) => xs(d))
      .attr('x2', (d) => xs(d))
      .attr('y1', 0)
      .attr('y2', iH)
      .attr('stroke', '#e2e8f0')
      .attr('stroke-width', 1);

    plotArea
      .selectAll('line.grid-y')
      .data(ticks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', iW)
      .attr('y1', (d) => ys(d))
      .attr('y2', (d) => ys(d))
      .attr('stroke', '#e2e8f0')
      .attr('stroke-width', 1);

    // 3. Axes
    g.append('g')
      .attr('transform', `translate(0,${iH})`)
      .call(d3.axisBottom(xs).ticks(5))
      .selectAll('text')
      .attr('font-size', '10px')
      .attr('fill', '#64748b');

    g.append('g')
      .call(d3.axisLeft(ys).ticks(5))
      .selectAll('text')
      .attr('font-size', '10px')
      .attr('fill', '#64748b');

    g.append('text')
      .attr('x', iW / 2)
      .attr('y', iH + (isMobile ? 27 : 31))
      .attr('text-anchor', 'middle')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('fill', '#475569')
      .text('Feature x₁');

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -iH / 2)
      .attr('y', isMobile ? -26 : -33)
      .attr('text-anchor', 'middle')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('fill', '#475569')
      .text('Feature x₂');

    // 4. Metric Neighborhood Boundary around Query Point
    const r = evaluation.radius;
    const qx = xs(query.x1);
    const qy = ys(query.x2);

    if (metric === 'euclidean') {
      const rx = Math.abs(xs(query.x1 + r) - qx);
      const ry = Math.abs(ys(query.x2 + r) - qy);
      plotArea
        .append('ellipse')
        .attr('cx', qx)
        .attr('cy', qy)
        .attr('rx', rx)
        .attr('ry', ry)
        .attr('fill', '#0f172a')
        .attr('fill-opacity', 0.04)
        .attr('stroke', '#334155')
        .attr('stroke-width', 1.6)
        .attr('stroke-dasharray', '5,4');
    } else if (metric === 'manhattan') {
      const diamondPts = [
        [xs(query.x1), ys(query.x2 + r)],
        [xs(query.x1 + r), ys(query.x2)],
        [xs(query.x1), ys(query.x2 - r)],
        [xs(query.x1 - r), ys(query.x2)],
      ]
        .map((p) => p.join(','))
        .join(' ');
      plotArea
        .append('polygon')
        .attr('points', diamondPts)
        .attr('fill', '#0f172a')
        .attr('fill-opacity', 0.04)
        .attr('stroke', '#334155')
        .attr('stroke-width', 1.6)
        .attr('stroke-dasharray', '5,4');
    } else {
      const xLeft = xs(query.x1 - r);
      const xRight = xs(query.x1 + r);
      const yTop = ys(query.x2 + r);
      const yBot = ys(query.x2 - r);
      plotArea
        .append('rect')
        .attr('x', xLeft)
        .attr('y', yTop)
        .attr('width', Math.max(0, xRight - xLeft))
        .attr('height', Math.max(0, yBot - yTop))
        .attr('fill', '#0f172a')
        .attr('fill-opacity', 0.04)
        .attr('stroke', '#334155')
        .attr('stroke-width', 1.6)
        .attr('stroke-dasharray', '5,4');
    }

    // 5. Connector lines to k nearest neighbors
    const neighborIds = new Set(evaluation.neighbors.map((n) => n.point.id));
    plotArea
      .selectAll('line.neighbor-link')
      .data(evaluation.neighbors)
      .enter()
      .append('line')
      .attr('class', 'neighbor-link')
      .attr('x1', qx)
      .attr('y1', qy)
      .attr('x2', (d) => xs(d.point.x1))
      .attr('y2', (d) => ys(d.point.x2))
      .attr('stroke', (d) => (d.point.label === 0 ? '#2563eb' : '#ea580c'))
      .attr('stroke-width', 1.6)
      .attr('stroke-dasharray', '3,3')
      .attr('opacity', 0.85);

    // 6. Training Points (draggable)
    const dragTrain = d3
      .drag<SVGCircleElement, TrainPoint>()
      .on('drag', function (event, d) {
        const nx1 = Math.max(0.2, Math.min(9.8, xs.invert(event.x)));
        const nx2 = Math.max(0.2, Math.min(9.8, ys.invert(event.y)));
        setPoints((prev) =>
          prev.map((p) => (p.id === d.id ? { ...p, x1: nx1, x2: nx2 } : p)),
        );
      });

    // Outer highlight ring for k-nearest neighbors
    plotArea
      .selectAll('circle.neighbor-ring')
      .data(points.filter((p) => neighborIds.has(p.id)))
      .enter()
      .append('circle')
      .attr('cx', (d) => xs(d.x1))
      .attr('cy', (d) => ys(d.x2))
      .attr('r', 10.5)
      .attr('fill', 'none')
      .attr('stroke', '#0f172a')
      .attr('stroke-width', 1.8)
      .attr('opacity', 0.75);

    plotArea
      .selectAll<SVGCircleElement, TrainPoint>('circle.train-pt')
      .data(points, (d) => d.id)
      .enter()
      .append('circle')
      .attr('class', 'train-pt')
      .attr('cx', (d) => xs(d.x1))
      .attr('cy', (d) => ys(d.x2))
      .attr('r', 6.5)
      .attr('fill', (d) => (d.label === 0 ? '#2563eb' : '#ea580c'))
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.8)
      .style('cursor', 'grab')
      .call(dragTrain);

    // 7. Draggable Query Point x_q
    const dragQuery = d3
      .drag<SVGGElement, unknown>()
      .on('drag', function (event) {
        const nx1 = Math.max(0.2, Math.min(9.8, xs.invert(event.x)));
        const nx2 = Math.max(0.2, Math.min(9.8, ys.invert(event.y)));
        setQuery({ x1: nx1, x2: nx2 });
      });

    const queryGroup = plotArea
      .append('g')
      .attr('transform', `translate(${qx},${qy})`)
      .style('cursor', 'move')
      .call(dragQuery);

    const qFill =
      evaluation.predicted === 0
        ? '#2563eb'
        : evaluation.predicted === 1
          ? '#ea580c'
          : '#64748b';

    queryGroup
      .append('circle')
      .attr('r', 12)
      .attr('fill', qFill)
      .attr('fill-opacity', 0.18)
      .attr('stroke', '#0f172a')
      .attr('stroke-width', 2);

    queryGroup
      .append('path')
      .attr('d', d3.symbol().type(d3.symbolStar).size(135))
      .attr('fill', qFill)
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.4);

    queryGroup
      .append('text')
      .attr('x', 13)
      .attr('y', -10)
      .attr('font-size', '11px')
      .attr('font-weight', '700')
      .attr('fill', '#0f172a')
      .text('x_q');
  }, [dimensions, points, query, k, metric, weighted, showRegions, evaluation]);

  function selectPreset(id: string) {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setActivePreset(preset.id);
    setPoints(preset.points);
    setQuery(preset.query);
    setK(preset.k);
  }

  function handleReset() {
    selectPreset(activePreset);
    setMetric('euclidean');
    setWeighted(false);
    setShowRegions(true);
  }

  const predLabel =
    evaluation.predicted === 0
      ? 'Class A (Blue)'
      : evaluation.predicted === 1
        ? 'Class B (Orange)'
        : 'Tie (50 / 50)';

  const predBadgeColor =
    evaluation.predicted === 0
      ? 'text-blue-400'
      : evaluation.predicted === 1
        ? 'text-orange-400'
        : 'text-slate-300';

  const metricLabel =
    metric === 'euclidean'
      ? 'L₂ Euclidean'
      : metric === 'manhattan'
        ? 'L₁ Manhattan'
        : 'L∞ Chebyshev';

  return (
    <FigureBox
      title="Interactive K-Nearest Neighbors Explorer"
      caption="Drag the star query point (x_q) or any colored training point. Notice how k, the distance metric shape (circle vs. diamond vs. square), and distance weighting reshape the neighborhood and decision regions."
      liveValues={
        <div className="bg-slate-900 text-white px-3 sm:px-4 py-2.5 sm:py-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Predicted Class
            </div>
            <div className={`font-bold text-sm mt-0.5 ${predBadgeColor}`}>
              {predLabel}
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              {weighted ? 'Weighted Score' : 'Neighbor Votes'}
            </div>
            <div className="font-mono font-semibold text-slate-100 mt-0.5 tabular-nums">
              {weighted
                ? `A: ${evaluation.score0.toFixed(2)} · B: ${evaluation.score1.toFixed(2)}`
                : `A: ${evaluation.count0} · B: ${evaluation.count1} (k=${k})`}
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              P(Class B | x_q)
            </div>
            <div className="font-mono font-semibold text-emerald-400 mt-0.5 tabular-nums">
              {(evaluation.prob1 * 100).toFixed(1)}%
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              {metricLabel} Radius
            </div>
            <div className="font-mono font-semibold text-slate-100 mt-0.5 tabular-nums">
              d_k = {evaluation.radius.toFixed(2)}
            </div>
          </div>
        </div>
      }
      controls={
        <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">
          <Presets
            presets={PRESETS.map((p) => ({
              label: p.label,
              onApply: () => selectPreset(p.id),
            }))}
            onReset={handleReset}
          />

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <Slider
              label="Neighbors (k)"
              value={k}
              min={1}
              max={11}
              step={1}
              formatValue={(v) => `${Math.round(v)}`}
              onChange={(v) => setK(Math.round(v))}
            />

            <div className="flex flex-col gap-1 w-full sm:w-auto">
              <span className="control-label">Distance Metric</span>
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5">
                {(
                  [
                    { id: 'euclidean', short: 'L₂ Euclid', full: 'Euclidean (L₂)' },
                    { id: 'manhattan', short: 'L₁ Manhat', full: 'Manhattan (L₁)' },
                    { id: 'chebyshev', short: 'L∞ Cheb', full: 'Chebyshev (L∞)' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMetric(m.id)}
                    className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] sm:text-xs font-medium border transition-colors text-center whitespace-nowrap ${
                      metric === m.id
                        ? 'bg-brand-600 border-brand-600 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="sm:hidden">{m.short}</span>
                    <span className="hidden sm:inline">{m.full}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 [&>button]:w-full sm:[&>button]:w-auto [&>button]:justify-center [&>button]:text-[11px] sm:[&>button]:text-xs [&>button]:px-2 sm:[&>button]:px-3 [&>button]:whitespace-nowrap">
            <Toggle
              label="Weighted (1/d)"
              value={weighted}
              onChange={setWeighted}
            />
            <Toggle
              label="Decision Regions"
              value={showRegions}
              onChange={setShowRegions}
            />
          </div>
        </div>
      }
    >
      <div ref={containerRef} className="w-full select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-auto block touch-none"
        />
      </div>
    </FigureBox>
  );
}
