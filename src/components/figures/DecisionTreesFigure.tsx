'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Slider, Toggle } from '@/components/figures/FigureControls';

interface DataPoint {
  id: number;
  x: number; // Study hours [0, 10]
  y: number; // Attendance % [0, 100]
  label: 0 | 1; // 0 = Fail, 1 = Pass
}

interface TreeNode {
  isLeaf: boolean;
  prediction: 0 | 1;
  prob1: number;
  count: number;
  impurity: number;
  depth: number;
  feature?: 'x' | 'y';
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

interface RegionBox {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  prediction: 0 | 1;
  prob1: number;
}

interface SplitSegment {
  feature: 'x' | 'y';
  threshold: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  depth: number;
}

function calcImpurity(pts: DataPoint[], useEntropy: boolean): number {
  const n = pts.length;
  if (n === 0) return 0;
  const p1 = pts.filter((p) => p.label === 1).length / n;
  const p0 = 1 - p1;
  if (useEntropy) {
    let h = 0;
    if (p0 > 0) h -= p0 * Math.log2(p0);
    if (p1 > 0) h -= p1 * Math.log2(p1);
    return h;
  }
  return 1 - (p0 * p0 + p1 * p1);
}

function buildTree(
  pts: DataPoint[],
  depth: number,
  maxDepth: number,
  minSamplesSplit: number,
  minSamplesLeaf: number,
  useEntropy: boolean
): TreeNode {
  const n = pts.length;
  const count1 = pts.filter((p) => p.label === 1).length;
  const prob1 = n > 0 ? count1 / n : 0.5;
  const prediction: 0 | 1 = prob1 >= 0.5 ? 1 : 0;
  const impurity = calcImpurity(pts, useEntropy);

  if (
    depth >= maxDepth ||
    n < minSamplesSplit ||
    impurity <= 1e-9 ||
    n < 2 * minSamplesLeaf
  ) {
    return { isLeaf: true, prediction, prob1, count: n, impurity, depth };
  }

  let bestGain = 1e-9;
  let bestFeature: 'x' | 'y' | null = null;
  let bestThreshold = 0;
  let bestLeft: DataPoint[] = [];
  let bestRight: DataPoint[] = [];

  for (const feature of ['x', 'y'] as const) {
    const sorted = [...pts].sort((a, b) => a[feature] - b[feature]);
    for (let i = 0; i < sorted.length - 1; i++) {
      const v1 = sorted[i][feature];
      const v2 = sorted[i + 1][feature];
      if (Math.abs(v2 - v1) < 1e-6) continue;
      const t = (v1 + v2) / 2;
      const left = sorted.slice(0, i + 1);
      const right = sorted.slice(i + 1);
      if (left.length < minSamplesLeaf || right.length < minSamplesLeaf) continue;

      const weightedChild =
        (left.length / n) * calcImpurity(left, useEntropy) +
        (right.length / n) * calcImpurity(right, useEntropy);
      const gain = impurity - weightedChild;
      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = feature;
        bestThreshold = t;
        bestLeft = left;
        bestRight = right;
      }
    }
  }

  if (!bestFeature) {
    return { isLeaf: true, prediction, prob1, count: n, impurity, depth };
  }

  return {
    isLeaf: false,
    prediction,
    prob1,
    count: n,
    impurity,
    depth,
    feature: bestFeature,
    threshold: bestThreshold,
    left: buildTree(bestLeft, depth + 1, maxDepth, minSamplesSplit, minSamplesLeaf, useEntropy),
    right: buildTree(bestRight, depth + 1, maxDepth, minSamplesSplit, minSamplesLeaf, useEntropy),
  };
}

function collectRegionsAndSplits(
  node: TreeNode,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  regions: RegionBox[],
  splits: SplitSegment[]
) {
  if (node.isLeaf || !node.feature || node.threshold === undefined || !node.left || !node.right) {
    regions.push({ xMin, xMax, yMin, yMax, prediction: node.prediction, prob1: node.prob1 });
    return;
  }

  splits.push({
    feature: node.feature,
    threshold: node.threshold,
    xMin,
    xMax,
    yMin,
    yMax,
    depth: node.depth,
  });

  if (node.feature === 'x') {
    collectRegionsAndSplits(node.left, xMin, node.threshold, yMin, yMax, regions, splits);
    collectRegionsAndSplits(node.right, node.threshold, xMax, yMin, yMax, regions, splits);
  } else {
    collectRegionsAndSplits(node.left, xMin, xMax, yMin, node.threshold, regions, splits);
    collectRegionsAndSplits(node.right, xMin, xMax, node.threshold, yMax, regions, splits);
  }
}

function predictPoint(node: TreeNode, pt: DataPoint): 0 | 1 {
  if (node.isLeaf || !node.feature || node.threshold === undefined || !node.left || !node.right) {
    return node.prediction;
  }
  return pt[node.feature] <= node.threshold
    ? predictPoint(node.left, pt)
    : predictPoint(node.right, pt);
}

function getTreeStats(node: TreeNode): { maxDepth: number; leaves: number } {
  if (node.isLeaf || !node.left || !node.right) {
    return { maxDepth: node.depth, leaves: 1 };
  }
  const l = getTreeStats(node.left);
  const r = getTreeStats(node.right);
  return {
    maxDepth: Math.max(l.maxDepth, r.maxDepth),
    leaves: l.leaves + r.leaves,
  };
}

const PRESETS: { label: string; points: DataPoint[]; maxDepth: number }[] = [
  {
    label: 'Textbook (Clean)',
    maxDepth: 2,
    points: [
      { id: 1, x: 1.5, y: 25, label: 0 },
      { id: 2, x: 2.2, y: 40, label: 0 },
      { id: 3, x: 2.8, y: 30, label: 0 },
      { id: 4, x: 3.2, y: 48, label: 0 },
      { id: 5, x: 4.5, y: 32, label: 0 },
      { id: 6, x: 1.8, y: 68, label: 0 },
      { id: 7, x: 5.0, y: 78, label: 1 },
      { id: 8, x: 6.2, y: 85, label: 1 },
      { id: 9, x: 7.5, y: 65, label: 1 },
      { id: 10, x: 8.2, y: 90, label: 1 },
      { id: 11, x: 6.8, y: 72, label: 1 },
      { id: 12, x: 8.8, y: 58, label: 1 },
    ],
  },
  {
    label: 'Overlapping + Noise',
    maxDepth: 3,
    points: [
      { id: 1, x: 1.4, y: 30, label: 0 },
      { id: 2, x: 2.5, y: 45, label: 0 },
      { id: 3, x: 3.8, y: 55, label: 0 },
      { id: 4, x: 4.6, y: 40, label: 0 },
      { id: 5, x: 6.0, y: 72, label: 0 }, // noisy outlier
      { id: 6, x: 2.9, y: 65, label: 0 },
      { id: 7, x: 4.2, y: 68, label: 1 },
      { id: 8, x: 5.5, y: 52, label: 1 },
      { id: 9, x: 6.8, y: 80, label: 1 },
      { id: 10, x: 7.9, y: 88, label: 1 },
      { id: 11, x: 3.3, y: 38, label: 1 }, // noisy outlier
      { id: 12, x: 8.5, y: 65, label: 1 },
    ],
  },
  {
    label: 'Diagonal Boundary',
    maxDepth: 4,
    points: [
      { id: 1, x: 1.2, y: 80, label: 0 },
      { id: 2, x: 2.0, y: 60, label: 0 },
      { id: 3, x: 3.2, y: 45, label: 0 },
      { id: 4, x: 4.8, y: 25, label: 0 },
      { id: 5, x: 6.2, y: 15, label: 0 },
      { id: 6, x: 2.5, y: 30, label: 0 },
      { id: 7, x: 3.8, y: 85, label: 1 },
      { id: 8, x: 5.0, y: 72, label: 1 },
      { id: 9, x: 6.5, y: 58, label: 1 },
      { id: 10, x: 7.8, y: 42, label: 1 },
      { id: 11, x: 8.8, y: 28, label: 1 },
      { id: 12, x: 7.5, y: 82, label: 1 },
    ],
  },
  {
    label: 'XOR Quadrants',
    maxDepth: 2,
    points: [
      { id: 1, x: 2.0, y: 25, label: 0 },
      { id: 2, x: 3.0, y: 35, label: 0 },
      { id: 3, x: 7.0, y: 75, label: 0 },
      { id: 4, x: 8.2, y: 85, label: 0 },
      { id: 5, x: 2.2, y: 78, label: 1 },
      { id: 6, x: 3.2, y: 86, label: 1 },
      { id: 7, x: 7.2, y: 22, label: 1 },
      { id: 8, x: 8.4, y: 34, label: 1 },
    ],
  },
];

export function DecisionTreesFigure() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 620, height: 340 });

  const [points, setPoints] = useState<DataPoint[]>(PRESETS[0].points);
  const [maxDepth, setMaxDepth] = useState<number>(PRESETS[0].maxDepth);
  const [minSamplesSplit, setMinSamplesSplit] = useState<number>(2);
  const [minSamplesLeaf, setMinSamplesLeaf] = useState<number>(1);
  const [useEntropy, setUseEntropy] = useState<boolean>(false);
  const [showSplits, setShowSplits] = useState<boolean>(true);

  useEffect(() => {
    if (!containerRef.current) return;
    const updateSize = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      const width = rect?.width ?? 620;
      const height = width < 480 ? 290 : Math.round(Math.min(360, Math.max(270, width * 0.54)));
      setDimensions({ width, height });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const { tree, regions, splits, accuracy, stats } = useMemo(() => {
    const t = buildTree(points, 0, maxDepth, minSamplesSplit, minSamplesLeaf, useEntropy);
    const regs: RegionBox[] = [];
    const splts: SplitSegment[] = [];
    collectRegionsAndSplits(t, 0, 10, 0, 100, regs, splts);

    const correct = points.filter((p) => predictPoint(t, p) === p.label).length;
    const acc = points.length > 0 ? (correct / points.length) * 100 : 0;
    const treeStats = getTreeStats(t);
    return { tree: t, regions: regs, splits: splts, accuracy: acc, stats: treeStats };
  }, [points, maxDepth, minSamplesSplit, minSamplesLeaf, useEntropy]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const { width, height } = dimensions;

    const isMobile = width < 500;
    const margin = isMobile
      ? { top: 18, right: 16, bottom: 32, left: 38 }
      : { top: 22, right: 24, bottom: 36, left: 48 };

    const iW = width - margin.left - margin.right;
    const iH = height - margin.top - margin.bottom;

    const xs = d3.scaleLinear().domain([0, 10]).range([0, iW]);
    const ys = d3.scaleLinear().domain([0, 100]).range([iH, 0]);

    svg.selectAll('*').remove();
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // 1. Decision Regions
    g.selectAll('.dt-region')
      .data(regions)
      .enter()
      .append('rect')
      .attr('x', (d) => xs(d.xMin))
      .attr('y', (d) => ys(d.yMax))
      .attr('width', (d) => Math.max(0, xs(d.xMax) - xs(d.xMin)))
      .attr('height', (d) => Math.max(0, ys(d.yMin) - ys(d.yMax)))
      .attr('fill', (d) =>
        d.prediction === 1 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(244, 63, 94, 0.14)'
      );

    // 2. Grid lines
    const gridX = g
      .append('g')
      .call(d3.axisBottom(xs).ticks(10).tickSize(-iH).tickFormat(() => ''))
      .attr('transform', `translate(0,${iH})`);
    gridX.selectAll('line').attr('stroke', 'rgba(148, 163, 184, 0.25)');
    gridX.select('.domain').remove();

    const gridY = g
      .append('g')
      .call(d3.axisLeft(ys).ticks(5).tickSize(-iW).tickFormat(() => ''));
    gridY.selectAll('line').attr('stroke', 'rgba(148, 163, 184, 0.25)');
    gridY.select('.domain').remove();

    // 3. Split Lines
    if (showSplits) {
      splits.forEach((s) => {
        if (s.feature === 'x') {
          g.append('line')
            .attr('x1', xs(s.threshold))
            .attr('x2', xs(s.threshold))
            .attr('y1', ys(s.yMax))
            .attr('y2', ys(s.yMin))
            .attr('stroke', s.depth === 0 ? '#1e293b' : '#475569')
            .attr('stroke-width', s.depth === 0 ? 2.2 : 1.5)
            .attr('stroke-dasharray', s.depth === 0 ? 'none' : '5 3');
        } else {
          g.append('line')
            .attr('x1', xs(s.xMin))
            .attr('x2', xs(s.xMax))
            .attr('y1', ys(s.threshold))
            .attr('y2', ys(s.threshold))
            .attr('stroke', s.depth === 0 ? '#1e293b' : '#475569')
            .attr('stroke-width', s.depth === 0 ? 2.2 : 1.5)
            .attr('stroke-dasharray', s.depth === 0 ? 'none' : '5 3');
        }
      });
    }

    // 4. Axes
    g.append('g')
      .attr('transform', `translate(0,${iH})`)
      .call(d3.axisBottom(xs).ticks(isMobile ? 5 : 10).tickSize(4))
      .attr('color', '#64748b')
      .attr('font-size', isMobile ? 9 : 10);

    g.append('g')
      .call(d3.axisLeft(ys).ticks(5).tickSize(4))
      .attr('color', '#64748b')
      .attr('font-size', isMobile ? 9 : 10);

    g.append('text')
      .attr('x', iW)
      .attr('y', iH + 26)
      .attr('fill', '#475569')
      .attr('font-size', 10)
      .attr('font-weight', 600)
      .attr('text-anchor', 'end')
      .text('Study Hours (x₁)');

    g.append('text')
      .attr('x', 6)
      .attr('y', 10)
      .attr('fill', '#475569')
      .attr('font-size', 10)
      .attr('font-weight', 600)
      .text('Attendance % (x₂)');

    // 5. Draggable Data Points
    const ptsGroup = g
      .selectAll<SVGCircleElement, DataPoint>('.dt-point')
      .data(points, (d) => d.id)
      .enter()
      .append('circle')
      .attr('class', 'dt-point')
      .attr('cx', (d) => xs(d.x))
      .attr('cy', (d) => ys(d.y))
      .attr('r', 7)
      .attr('fill', (d) => (d.label === 1 ? '#10b981' : '#f43f5e'))
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .style('cursor', 'grab');

    const drag = d3.drag<SVGCircleElement, DataPoint>().on('drag', (event, d) => {
      const nx = Math.max(0.2, Math.min(9.8, xs.invert(event.x)));
      const ny = Math.max(2, Math.min(98, ys.invert(event.y)));
      setPoints((prev) =>
        prev.map((p) =>
          p.id === d.id
            ? { ...p, x: Math.round(nx * 10) / 10, y: Math.round(ny) }
            : p
        )
      );
    });
    ptsGroup.call(drag);

    // 6. Legend
    const legend = g.append('g').attr('transform', `translate(${iW - 92}, 8)`);
    legend
      .append('rect')
      .attr('width', 88)
      .attr('height', 40)
      .attr('rx', 6)
      .attr('fill', 'rgba(255,255,255,0.9)')
      .attr('stroke', '#cbd5e1');

    legend.append('circle').attr('cx', 14).attr('cy', 13).attr('r', 4.5).attr('fill', '#10b981');
    legend.append('text').attr('x', 25).attr('y', 16).attr('font-size', 10).attr('font-weight', 600).attr('fill', '#1e293b').text('Pass (1)');
    legend.append('circle').attr('cx', 14).attr('cy', 29).attr('r', 4.5).attr('fill', '#f43f5e');
    legend.append('text').attr('x', 25).attr('y', 32).attr('font-size', 10).attr('font-weight', 600).attr('fill', '#1e293b').text('Fail (0)');
  }, [dimensions, points, regions, splits, showSplits]);

  const rootSplitLabel = tree.feature
    ? `${tree.feature === 'x' ? 'Hours' : 'Attend'} ≤ ${tree.threshold?.toFixed(1)}`
    : 'Leaf Only';

  return (
    <FigureBox
      title="Interactive Decision Tree Classifier (CART)"
      caption="Drag any Pass (green) or Fail (red) point, adjust Max Depth and pruning sliders, or switch between Gini Impurity and Entropy to see how axis-aligned splits partition the feature space."
      controls={
        <div className="flex flex-col gap-3 w-full">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Slider
              label="Max Depth"
              value={maxDepth}
              min={1}
              max={5}
              step={1}
              formatValue={(v) => v.toFixed(0)}
              onChange={(v) => setMaxDepth(Math.round(v))}
            />
            <Slider
              label="min_samples_split"
              value={minSamplesSplit}
              min={2}
              max={8}
              step={1}
              formatValue={(v) => v.toFixed(0)}
              onChange={(v) => setMinSamplesSplit(Math.round(v))}
            />
            <Slider
              label="min_samples_leaf"
              value={minSamplesLeaf}
              min={1}
              max={5}
              step={1}
              formatValue={(v) => v.toFixed(0)}
              onChange={(v) => setMinSamplesLeaf(Math.round(v))}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-slate-200/80">
            <div className="grid grid-cols-2 sm:flex sm:items-center sm:flex-wrap gap-1.5 w-full sm:w-auto">
              <span className="hidden sm:inline text-[11px] font-semibold text-slate-500 uppercase tracking-wider mr-1">
                Presets:
              </span>
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => {
                    setPoints(p.points);
                    setMaxDepth(p.maxDepth);
                    setMinSamplesSplit(2);
                    setMinSamplesLeaf(1);
                  }}
                  className="px-2.5 py-1.5 sm:py-1 text-[11px] font-medium rounded-lg border border-slate-300 bg-white hover:bg-brand-50 hover:border-brand-400 text-slate-700 transition-colors active:scale-95 text-center truncate"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Toggle label="Use Entropy" value={useEntropy} onChange={setUseEntropy} />
              <Toggle label="Split Lines" value={showSplits} onChange={setShowSplits} />
              <button
                onClick={() => {
                  setPoints(PRESETS[0].points);
                  setMaxDepth(PRESETS[0].maxDepth);
                  setMinSamplesSplit(2);
                  setMinSamplesLeaf(1);
                  setUseEntropy(false);
                  setShowSplits(true);
                }}
                className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 transition-colors active:scale-95"
              >
                ↺ Reset
              </button>
            </div>
          </div>
        </div>
      }
      liveValues={
        <div className="bg-slate-900 border-t border-slate-800 px-3 py-2.5 rounded-b-xl text-xs font-mono select-none">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Train Acc:</span>
              <span className={`font-bold tabular-nums text-xs ${accuracy >= 90 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {accuracy.toFixed(1)}%
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Depth / Leaves:</span>
              <span className="text-blue-400 font-bold tabular-nums text-xs">
                {stats.maxDepth} / {stats.leaves}
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Root {useEntropy ? 'Entropy' : 'Gini'}:</span>
              <span className="text-slate-200 font-bold tabular-nums text-xs">
                {tree.impurity.toFixed(3)}
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Root Split:</span>
              <span className="text-emerald-300 font-bold text-xs truncate ml-1">
                {rootSplitLabel}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div ref={containerRef} className="relative w-full select-none touch-none">
        <div className="absolute top-2 left-2 pointer-events-none px-2 py-0.5 rounded-md bg-slate-900/70 backdrop-blur text-[10px] text-slate-200 font-medium">
          👆 Drag points to watch splits update
        </div>
        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full block touch-none"
        />
      </div>
    </FigureBox>
  );
}
