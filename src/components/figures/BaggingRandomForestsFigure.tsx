'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Slider, Toggle } from '@/components/figures/FigureControls';

interface DataPoint {
  id: number;
  x: number; // Study Hours [0, 10]
  y: number; // Attendance % [0, 100]
  label: 0 | 1; // 0 = Fail, 1 = Pass
}

interface TreeNode {
  isLeaf: boolean;
  prediction: 0 | 1;
  prob1: number;
  feature?: 'x' | 'y';
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

interface SplitSegment {
  feature: 'x' | 'y';
  threshold: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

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

function calcGini(pts: DataPoint[]): number {
  const n = pts.length;
  if (n === 0) return 0;
  const p1 = pts.filter((p) => p.label === 1).length / n;
  const p0 = 1 - p1;
  return 1 - (p0 * p0 + p1 * p1);
}

function buildTree(
  pts: DataPoint[],
  depth: number,
  maxDepth: number,
  featureRandomness: boolean,
  rng: () => number
): TreeNode {
  const n = pts.length;
  const count1 = pts.filter((p) => p.label === 1).length;
  const prob1 = n > 0 ? count1 / n : 0.5;
  const prediction: 0 | 1 = prob1 >= 0.5 ? 1 : 0;
  const impurity = calcGini(pts);

  if (depth >= maxDepth || n < 2 || impurity <= 1e-9) {
    return { isLeaf: true, prediction, prob1 };
  }

  // In 2D, feature randomness samples m = 1 feature at each split (vs m = 2 for Bagging)
  const candidateFeatures: ('x' | 'y')[] = featureRandomness
    ? [rng() < 0.5 ? 'x' : 'y']
    : ['x', 'y'];

  let bestGain = 1e-9;
  let bestFeature: 'x' | 'y' | null = null;
  let bestThreshold = 0;
  let bestLeft: DataPoint[] = [];
  let bestRight: DataPoint[] = [];

  for (const feature of candidateFeatures) {
    const sorted = [...pts].sort((a, b) => a[feature] - b[feature]);
    for (let i = 0; i < sorted.length - 1; i++) {
      const v1 = sorted[i][feature];
      const v2 = sorted[i + 1][feature];
      if (Math.abs(v2 - v1) < 1e-6) continue;
      const t = (v1 + v2) / 2;
      const left = sorted.slice(0, i + 1);
      const right = sorted.slice(i + 1);
      const weightedImpurity =
        (left.length / n) * calcGini(left) + (right.length / n) * calcGini(right);
      const gain = impurity - weightedImpurity;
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
    return { isLeaf: true, prediction, prob1 };
  }

  return {
    isLeaf: false,
    prediction,
    prob1,
    feature: bestFeature,
    threshold: bestThreshold,
    left: buildTree(bestLeft, depth + 1, maxDepth, featureRandomness, rng),
    right: buildTree(bestRight, depth + 1, maxDepth, featureRandomness, rng),
  };
}

function predictTreeProb(node: TreeNode, x: number, y: number): number {
  if (node.isLeaf || !node.feature || node.threshold === undefined) {
    return node.prob1;
  }
  const val = node.feature === 'x' ? x : y;
  return val <= node.threshold
    ? predictTreeProb(node.left!, x, y)
    : predictTreeProb(node.right!, x, y);
}

function collectSplits(
  node: TreeNode,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  splits: SplitSegment[]
): void {
  if (node.isLeaf || !node.feature || node.threshold === undefined) return;
  splits.push({
    feature: node.feature,
    threshold: node.threshold,
    xMin,
    xMax,
    yMin,
    yMax,
  });
  if (node.feature === 'x') {
    collectSplits(node.left!, xMin, node.threshold, yMin, yMax, splits);
    collectSplits(node.right!, node.threshold, xMax, yMin, yMax, splits);
  } else {
    collectSplits(node.left!, xMin, xMax, yMin, node.threshold, splits);
    collectSplits(node.right!, xMin, xMax, node.threshold, yMax, splits);
  }
}

const OVERLAPPING_DATA: DataPoint[] = [
  { id: 1, x: 1.2, y: 28, label: 0 },
  { id: 2, x: 1.8, y: 45, label: 0 },
  { id: 3, x: 2.3, y: 60, label: 0 },
  { id: 4, x: 2.9, y: 35, label: 0 },
  { id: 5, x: 3.4, y: 52, label: 0 },
  { id: 6, x: 3.8, y: 74, label: 1 },
  { id: 7, x: 4.1, y: 30, label: 0 },
  { id: 8, x: 4.5, y: 58, label: 0 },
  { id: 9, x: 4.9, y: 65, label: 1 },
  { id: 10, x: 5.2, y: 44, label: 0 },
  { id: 11, x: 5.5, y: 76, label: 1 },
  { id: 12, x: 5.8, y: 52, label: 1 },
  { id: 13, x: 6.3, y: 82, label: 1 },
  { id: 14, x: 6.8, y: 64, label: 1 },
  { id: 15, x: 7.4, y: 72, label: 1 },
  { id: 16, x: 7.9, y: 48, label: 1 },
  { id: 17, x: 8.4, y: 85, label: 1 },
  { id: 18, x: 8.9, y: 68, label: 1 },
  { id: 19, x: 3.2, y: 80, label: 0 },
  { id: 20, x: 6.5, y: 34, label: 0 },
];

const DIAGONAL_DATA: DataPoint[] = [
  { id: 1, x: 1.2, y: 65, label: 0 },
  { id: 2, x: 1.8, y: 42, label: 0 },
  { id: 3, x: 2.2, y: 78, label: 1 },
  { id: 4, x: 2.5, y: 30, label: 0 },
  { id: 5, x: 3.1, y: 68, label: 1 },
  { id: 6, x: 3.4, y: 48, label: 0 },
  { id: 7, x: 4.0, y: 62, label: 1 },
  { id: 8, x: 4.2, y: 32, label: 0 },
  { id: 9, x: 4.9, y: 54, label: 1 },
  { id: 10, x: 5.1, y: 26, label: 0 },
  { id: 11, x: 5.8, y: 46, label: 1 },
  { id: 12, x: 6.0, y: 18, label: 0 },
  { id: 13, x: 6.6, y: 42, label: 1 },
  { id: 14, x: 7.0, y: 16, label: 0 },
  { id: 15, x: 7.5, y: 35, label: 1 },
  { id: 16, x: 8.0, y: 14, label: 0 },
  { id: 17, x: 8.4, y: 32, label: 1 },
  { id: 18, x: 8.9, y: 74, label: 1 },
];

interface PresetConfig {
  label: string;
  points: DataPoint[];
  numTrees: number;
  maxDepth: number;
  featureRandomness: boolean;
  showTreeSplits: boolean;
}

const PRESETS: PresetConfig[] = [
  {
    label: 'RF Decorrelated',
    points: OVERLAPPING_DATA,
    numTrees: 15,
    maxDepth: 3,
    featureRandomness: true,
    showTreeSplits: true,
  },
  {
    label: 'Bagging (m=p)',
    points: OVERLAPPING_DATA,
    numTrees: 15,
    maxDepth: 3,
    featureRandomness: false,
    showTreeSplits: true,
  },
  {
    label: 'Single Deep Tree',
    points: OVERLAPPING_DATA,
    numTrees: 1,
    maxDepth: 5,
    featureRandomness: false,
    showTreeSplits: true,
  },
  {
    label: 'Diagonal Boundary',
    points: DIAGONAL_DATA,
    numTrees: 20,
    maxDepth: 4,
    featureRandomness: true,
    showTreeSplits: false,
  },
];

export function BaggingRandomForestsFigure() {
  const [points, setPoints] = useState<DataPoint[]>(PRESETS[0].points);
  const [numTrees, setNumTrees] = useState<number>(PRESETS[0].numTrees);
  const [maxDepth, setMaxDepth] = useState<number>(PRESETS[0].maxDepth);
  const [featureRandomness, setFeatureRandomness] = useState<boolean>(PRESETS[0].featureRandomness);
  const [showTreeSplits, setShowTreeSplits] = useState<boolean>(PRESETS[0].showTreeSplits);
  const [highlightOOB, setHighlightOOB] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 640, height: 370 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.round(entry.contentRect.width));
        const h = w < 480 ? 290 : 370;
        setDimensions({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const forest = useMemo(() => {
    const trees: { tree: TreeNode; inBagIds: Set<number>; splits: SplitSegment[] }[] = [];
    const n = points.length;

    for (let m = 0; m < numTrees; m++) {
      const rng = mulberry32(104729 + m * 7919);
      const sample: DataPoint[] = [];
      const inBagIds = new Set<number>();

      if (numTrees === 1 && !featureRandomness) {
        // Single tree uses full dataset so students can contrast 1 deep tree vs. forest
        for (const p of points) {
          sample.push(p);
          inBagIds.add(p.id);
        }
      } else {
        for (let i = 0; i < n; i++) {
          const idx = Math.floor(rng() * n);
          sample.push(points[idx]);
          inBagIds.add(points[idx].id);
        }
      }

      const tree = buildTree(sample, 0, maxDepth, featureRandomness, rng);
      const splits: SplitSegment[] = [];
      collectSplits(tree, 0, 10, 0, 100, splits);
      trees.push({ tree, inBagIds, splits });
    }
    return trees;
  }, [points, numTrees, maxDepth, featureRandomness]);

  const metrics = useMemo(() => {
    let trainCorrect = 0;
    let oobCorrect = 0;
    let oobCount = 0;

    for (const pt of points) {
      let sumProb = 0;
      let oobSum = 0;
      let oobTrees = 0;

      for (const t of forest) {
        const p = predictTreeProb(t.tree, pt.x, pt.y);
        sumProb += p;
        if (!t.inBagIds.has(pt.id)) {
          oobSum += p;
          oobTrees++;
        }
      }

      const pred = sumProb / forest.length >= 0.5 ? 1 : 0;
      if (pred === pt.label) trainCorrect++;

      if (oobTrees > 0) {
        oobCount++;
        const oobPred = oobSum / oobTrees >= 0.5 ? 1 : 0;
        if (oobPred === pt.label) oobCorrect++;
      }
    }

    const tree1OobCount = points.filter((p) => !forest[0].inBagIds.has(p.id)).length;
    const tree1OobPct = (tree1OobCount / points.length) * 100;

    return {
      trainAcc: (trainCorrect / points.length) * 100,
      oobAcc: oobCount > 0 ? (oobCorrect / oobCount) * 100 : null,
      tree1OobPct,
    };
  }, [points, forest]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const { width, height } = dimensions;
    const margin = { top: 20, right: 20, bottom: 44, left: 52 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const xScale = d3.scaleLinear().domain([0, 10]).range([0, innerW]);
    const yScale = d3.scaleLinear().domain([0, 100]).range([innerH, 0]);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Probability heatmap grid (ensemble average across M trees)
    const cols = 38;
    const rows = 28;
    const dx = 10 / cols;
    const dy = 100 / rows;
    const cellW = innerW / cols + 0.6;
    const cellH = innerH / rows + 0.6;

    const heatLayer = g.append('g');
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * dx;
      for (let r = 0; r < rows; r++) {
        const cy = (r + 0.5) * dy;
        let probSum = 0;
        for (const t of forest) {
          probSum += predictTreeProb(t.tree, cx, cy);
        }
        const prob1 = probSum / forest.length;
        const fill =
          prob1 >= 0.5
            ? d3.interpolateRgb('#f8fafc', '#10b981')(0.14 + (prob1 - 0.5) * 0.55)
            : d3.interpolateRgb('#f8fafc', '#ef4444')(0.14 + (0.5 - prob1) * 0.55);

        heatLayer
          .append('rect')
          .attr('x', xScale(c * dx))
          .attr('y', yScale((r + 1) * dy))
          .attr('width', cellW)
          .attr('height', cellH)
          .attr('fill', fill);
      }
    }

    // Subtle gridlines
    g.append('g')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-opacity', 0.35)
      .attr('stroke-dasharray', '2,3')
      .call(d3.axisBottom(xScale).ticks(5).tickSize(innerH).tickFormat(() => ''))
      .select('.domain')
      .remove();

    g.append('g')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-opacity', 0.35)
      .attr('stroke-dasharray', '2,3')
      .call(d3.axisLeft(yScale).ticks(5).tickSize(-innerW).tickFormat(() => ''))
      .select('.domain')
      .remove();

    // Optional individual tree split segments (sampled up to first 6 trees for clarity)
    if (showTreeSplits) {
      const splitGroup = g.append('g').attr('pointer-events', 'none');
      const maxShown = Math.min(forest.length, 6);
      for (let i = 0; i < maxShown; i++) {
        for (const seg of forest[i].splits) {
          if (seg.feature === 'x') {
            splitGroup
              .append('line')
              .attr('x1', xScale(seg.threshold))
              .attr('x2', xScale(seg.threshold))
              .attr('y1', yScale(seg.yMin))
              .attr('y2', yScale(seg.yMax))
              .attr('stroke', '#334155')
              .attr('stroke-width', forest.length === 1 ? 1.8 : 1.0)
              .attr('stroke-opacity', forest.length === 1 ? 0.8 : 0.25)
              .attr('stroke-dasharray', forest.length === 1 ? '4,3' : '2,3');
          } else {
            splitGroup
              .append('line')
              .attr('x1', xScale(seg.xMin))
              .attr('x2', xScale(seg.xMax))
              .attr('y1', yScale(seg.threshold))
              .attr('y2', yScale(seg.threshold))
              .attr('stroke', '#334155')
              .attr('stroke-width', forest.length === 1 ? 1.8 : 1.0)
              .attr('stroke-opacity', forest.length === 1 ? 0.8 : 0.25)
              .attr('stroke-dasharray', forest.length === 1 ? '4,3' : '2,3');
          }
        }
      }
    }

    // Axes
    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(d3.axisBottom(xScale).ticks(6))
      .attr('color', '#475569')
      .attr('font-size', '11px');

    g.append('g')
      .call(d3.axisLeft(yScale).ticks(5))
      .attr('color', '#475569')
      .attr('font-size', '11px');

    svg
      .append('text')
      .attr('x', margin.left + innerW / 2)
      .attr('y', height - 8)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('font-weight', '600')
      .attr('fill', '#334155')
      .text('Study Hours (X₁)');

    svg
      .append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -(margin.top + innerH / 2))
      .attr('y', 16)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('font-weight', '600')
      .attr('fill', '#334155')
      .text('Attendance % (X₂)');

    // Draggable data points
    const drag = d3
      .drag<SVGCircleElement, DataPoint>()
      .on('drag', function (event, d) {
        const newX = Math.max(0.2, Math.min(9.8, xScale.invert(event.x)));
        const newY = Math.max(4, Math.min(96, yScale.invert(event.y)));
        setPoints((prev) =>
          prev.map((p) => (p.id === d.id ? { ...p, x: newX, y: newY } : p))
        );
      });

    g.selectAll<SVGCircleElement, DataPoint>('circle.data-pt')
      .data(points, (d) => d.id)
      .join('circle')
      .attr('class', 'data-pt')
      .attr('cx', (d) => xScale(d.x))
      .attr('cy', (d) => yScale(d.y))
      .attr('r', 6.5)
      .attr('fill', (d) => (d.label === 1 ? '#059669' : '#dc2626'))
      .attr('stroke', (d) =>
        highlightOOB && !forest[0].inBagIds.has(d.id) ? '#f59e0b' : '#ffffff'
      )
      .attr('stroke-width', (d) =>
        highlightOOB && !forest[0].inBagIds.has(d.id) ? 3.2 : 2
      )
      .attr('opacity', (d) =>
        highlightOOB && !forest[0].inBagIds.has(d.id) ? 0.95 : 1
      )
      .style('cursor', 'grab')
      .call(drag);
  }, [points, forest, dimensions, showTreeSplits, highlightOOB]);

  const modeLabel =
    numTrees === 1 && !featureRandomness
      ? 'Single Tree'
      : featureRandomness
        ? 'Random Forest (m=1)'
        : 'Bagging (m=2)';

  return (
    <FigureBox
      title="Interactive Explorer: Bagging vs. Random Forest Ensemble"
      caption="Green = Pass, Red = Fail. Watch how averaging M bootstrap trees smooths the decision boundary, and toggle Feature Randomness to compare Bagging (m=2) against Random Forest (m=1). Drag any point to test ensemble stability."
      controls={
        <div className="p-3 sm:p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Slider
              label="Trees (M / n_estimators)"
              value={numTrees}
              min={1}
              max={25}
              step={1}
              formatValue={(v) => v.toFixed(0)}
              onChange={(v) => setNumTrees(Math.round(v))}
            />
            <Slider
              label="Max Depth (max_depth)"
              value={maxDepth}
              min={1}
              max={5}
              step={1}
              formatValue={(v) => v.toFixed(0)}
              onChange={(v) => setMaxDepth(Math.round(v))}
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
                    setNumTrees(p.numTrees);
                    setMaxDepth(p.maxDepth);
                    setFeatureRandomness(p.featureRandomness);
                    setShowTreeSplits(p.showTreeSplits);
                  }}
                  className="px-2.5 py-1.5 sm:py-1 text-[11px] font-medium rounded-lg border border-slate-300 bg-white hover:bg-brand-50 hover:border-brand-400 text-slate-700 transition-colors active:scale-95 text-center truncate"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Toggle
                label="Feature Randomness"
                value={featureRandomness}
                onChange={setFeatureRandomness}
              />
              <Toggle
                label="Tree Splits"
                value={showTreeSplits}
                onChange={setShowTreeSplits}
              />
              <Toggle
                label="Tree 1 OOB"
                value={highlightOOB}
                onChange={setHighlightOOB}
              />
              <button
                onClick={() => {
                  setPoints(PRESETS[0].points);
                  setNumTrees(PRESETS[0].numTrees);
                  setMaxDepth(PRESETS[0].maxDepth);
                  setFeatureRandomness(PRESETS[0].featureRandomness);
                  setShowTreeSplits(PRESETS[0].showTreeSplits);
                  setHighlightOOB(false);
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
              <span
                className={`font-bold tabular-nums text-xs ${
                  metrics.trainAcc >= 85 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {metrics.trainAcc.toFixed(1)}%
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">OOB Acc:</span>
              <span className="text-blue-400 font-bold tabular-nums text-xs">
                {metrics.oobAcc !== null ? `${metrics.oobAcc.toFixed(1)}%` : 'N/A'}
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Tree 1 OOB:</span>
              <span className="text-amber-300 font-bold tabular-nums text-xs">
                {metrics.tree1OobPct.toFixed(1)}%
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Mode:</span>
              <span className="text-emerald-300 font-bold text-xs truncate ml-1">
                {modeLabel}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div ref={containerRef} className="relative w-full select-none touch-none">
        <div className="absolute top-2 left-2 pointer-events-none px-2 py-0.5 rounded-md bg-slate-900/70 backdrop-blur text-[10px] text-slate-200 font-medium">
          👆 Drag points · Amber ring = OOB for Tree 1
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
