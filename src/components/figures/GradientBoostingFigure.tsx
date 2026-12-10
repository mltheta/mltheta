'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Presets, Slider, Toggle } from '@/components/figures/FigureControls';

interface Point1D {
  id: number;
  x: number;
  y: number;
}

interface Tree1DNode {
  isLeaf: boolean;
  value: number;
  threshold?: number;
  left?: Tree1DNode;
  right?: Tree1DNode;
}

type LossMode = 'l2' | 'l1';
type PresetId = 'study' | 'sine' | 'overfit' | 'outlier';

const PRESET_DATA: Record<
  PresetId,
  {
    points: Point1D[];
    stages: number;
    lr: number;
    maxDepth: number;
    lossMode: LossMode;
  }
> = {
  study: {
    points: [
      { id: 1, x: 1, y: 10 },
      { id: 2, x: 2, y: 20 },
      { id: 3, x: 3, y: 30 },
      { id: 4, x: 4, y: 40 },
    ],
    stages: 2,
    lr: 0.5,
    maxDepth: 1,
    lossMode: 'l2',
  },
  sine: {
    points: [
      { id: 1, x: 0.4, y: 16 },
      { id: 2, x: 0.9, y: 27 },
      { id: 3, x: 1.4, y: 35 },
      { id: 4, x: 1.9, y: 38 },
      { id: 5, x: 2.4, y: 34 },
      { id: 6, x: 2.9, y: 26 },
      { id: 7, x: 3.4, y: 18 },
      { id: 8, x: 3.9, y: 14 },
      { id: 9, x: 4.4, y: 16 },
      { id: 10, x: 4.8, y: 23 },
    ],
    stages: 8,
    lr: 0.25,
    maxDepth: 2,
    lossMode: 'l2',
  },
  overfit: {
    points: [
      { id: 1, x: 0.5, y: 14 },
      { id: 2, x: 1.0, y: 24 },
      { id: 3, x: 1.5, y: 18 },
      { id: 4, x: 2.0, y: 34 },
      { id: 5, x: 2.5, y: 22 },
      { id: 6, x: 3.0, y: 39 },
      { id: 7, x: 3.5, y: 27 },
      { id: 8, x: 4.0, y: 36 },
      { id: 9, x: 4.5, y: 21 },
    ],
    stages: 20,
    lr: 0.85,
    maxDepth: 3,
    lossMode: 'l2',
  },
  outlier: {
    points: [
      { id: 1, x: 0.8, y: 12 },
      { id: 2, x: 1.5, y: 16 },
      { id: 3, x: 2.2, y: 19 },
      { id: 4, x: 2.8, y: 47 }, // Outlier
      { id: 5, x: 3.4, y: 25 },
      { id: 6, x: 4.1, y: 29 },
      { id: 7, x: 4.7, y: 32 },
    ],
    stages: 4,
    lr: 0.5,
    maxDepth: 1,
    lossMode: 'l1',
  },
};

function mean(vals: number[]): number {
  if (vals.length === 0) return 0;
  return vals.reduce((s, v) => s + v, 0) / vals.length;
}

function median(vals: number[]): number {
  if (vals.length === 0) return 0;
  const sorted = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function sse(vals: number[]): number {
  if (vals.length === 0) return 0;
  const m = mean(vals);
  return vals.reduce((s, v) => s + (v - m) ** 2, 0);
}

interface IndexedObs {
  x: number;
  pseudoResidual: number;
  trueResidual: number;
}

function fitRegressionTree1D(
  obs: IndexedObs[],
  depth: number,
  maxDepth: number,
  lossMode: LossMode
): Tree1DNode {
  const leafValue =
    lossMode === 'l2'
      ? mean(obs.map((o) => o.pseudoResidual))
      : median(obs.map((o) => o.trueResidual));

  if (depth >= maxDepth || obs.length < 2) {
    return { isLeaf: true, value: leafValue };
  }

  const sorted = [...obs].sort((a, b) => a.x - b.x);
  let bestSSE = sse(sorted.map((o) => o.pseudoResidual));
  let bestThreshold: number | null = null;
  let bestLeft: IndexedObs[] = [];
  let bestRight: IndexedObs[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    if (Math.abs(sorted[i + 1].x - sorted[i].x) < 1e-6) continue;
    const t = (sorted[i].x + sorted[i + 1].x) / 2;
    const left = sorted.slice(0, i + 1);
    const right = sorted.slice(i + 1);
    const splitSSE =
      sse(left.map((o) => o.pseudoResidual)) + sse(right.map((o) => o.pseudoResidual));
    if (splitSSE < bestSSE - 1e-9) {
      bestSSE = splitSSE;
      bestThreshold = t;
      bestLeft = left;
      bestRight = right;
    }
  }

  if (bestThreshold === null) {
    return { isLeaf: true, value: leafValue };
  }

  return {
    isLeaf: false,
    value: leafValue,
    threshold: bestThreshold,
    left: fitRegressionTree1D(bestLeft, depth + 1, maxDepth, lossMode),
    right: fitRegressionTree1D(bestRight, depth + 1, maxDepth, lossMode),
  };
}

function predictTree1D(node: Tree1DNode, x: number): number {
  if (node.isLeaf || node.threshold === undefined) return node.value;
  return x <= node.threshold ? predictTree1D(node.left!, x) : predictTree1D(node.right!, x);
}

interface StageResult {
  stage: number;
  preds: number[];
  mse: number;
  mae: number;
  tree: Tree1DNode | null;
  pseudoResiduals: number[];
}

function runGradientBoosting(
  points: Point1D[],
  maxStages: number,
  lr: number,
  maxDepth: number,
  lossMode: LossMode
): { f0: number; history: StageResult[] } {
  const ys = points.map((p) => p.y);
  const f0 = lossMode === 'l2' ? mean(ys) : median(ys);
  let currentPreds = points.map(() => f0);

  const calcMetrics = (preds: number[]) => {
    const errs = points.map((p, i) => p.y - preds[i]);
    return {
      mse: mean(errs.map((e) => e * e)),
      mae: mean(errs.map((e) => Math.abs(e))),
    };
  };

  const initialMetrics = calcMetrics(currentPreds);
  const history: StageResult[] = [
    {
      stage: 0,
      preds: [...currentPreds],
      mse: initialMetrics.mse,
      mae: initialMetrics.mae,
      tree: null,
      pseudoResiduals: points.map((p, i) =>
        lossMode === 'l2' ? p.y - currentPreds[i] : Math.sign(p.y - currentPreds[i])
      ),
    },
  ];

  for (let m = 1; m <= maxStages; m++) {
    const obs: IndexedObs[] = points.map((p, i) => {
      const diff = p.y - currentPreds[i];
      return {
        x: p.x,
        trueResidual: diff,
        pseudoResidual: lossMode === 'l2' ? diff : Math.sign(diff),
      };
    });

    const tree = fitRegressionTree1D(obs, 0, maxDepth, lossMode);
    currentPreds = points.map((p, i) => currentPreds[i] + lr * predictTree1D(tree, p.x));
    const metrics = calcMetrics(currentPreds);

    history.push({
      stage: m,
      preds: [...currentPreds],
      mse: metrics.mse,
      mae: metrics.mae,
      tree,
      pseudoResiduals: obs.map((o) => o.pseudoResidual),
    });
  }

  return { f0, history };
}

export function GradientBoostingFigure() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [points, setPoints] = useState<Point1D[]>(PRESET_DATA.study.points);
  const [stages, setStages] = useState<number>(PRESET_DATA.study.stages);
  const [lr, setLr] = useState<number>(PRESET_DATA.study.lr);
  const [maxDepth, setMaxDepth] = useState<number>(PRESET_DATA.study.maxDepth);
  const [useL1, setUseL1] = useState<boolean>(false);
  const [showResiduals, setShowResiduals] = useState<boolean>(true);
  const [showF0, setShowF0] = useState<boolean>(true);

  const lossMode: LossMode = useL1 ? 'l1' : 'l2';
  const maxChartStages = 25;

  const { f0, history } = useMemo(
    () => runGradientBoosting(points, maxChartStages, lr, maxDepth, lossMode),
    [points, lr, maxDepth, lossMode]
  );

  const current = history[Math.min(stages, history.length - 1)];
  const initialStage = history[0];
  const meanAbsResidual = useMemo(
    () => mean(points.map((p, i) => Math.abs(p.y - current.preds[i]))),
    [points, current]
  );

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const evalEnsemble = (x: number, stageIdx: number) => {
      let val = f0;
      for (let m = 1; m <= stageIdx; m++) {
        const tree = history[m]?.tree;
        if (tree) val += lr * predictTree1D(tree, x);
      }
      return val;
    };

    const W = 700;
    const H = 430;
    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid meet');

    // Layout: Top main fit plot + Bottom dual panel (Left: current tree h_m(x), Right: MSE curve)
    const topMargin = { top: 22, right: 24, bottom: 26, left: 48 };
    const mainH = 215;

    const xScale = d3.scaleLinear().domain([0, 5.2]).range([topMargin.left, W - topMargin.right]);
    const yScale = d3.scaleLinear().domain([0, 52]).range([topMargin.top + mainH, topMargin.top]);

    const mainG = svg.append('g');

    // Subtle grid
    mainG
      .append('g')
      .attr('transform', `translate(${topMargin.left},0)`)
      .call(
        d3
          .axisLeft(yScale)
          .ticks(5)
          .tickSize(-(W - topMargin.left - topMargin.right))
          .tickFormat(() => '')
      )
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('line').attr('stroke', '#e2e8f0').attr('stroke-dasharray', '3,3'));

    // Axes
    mainG
      .append('g')
      .attr('transform', `translate(0,${topMargin.top + mainH})`)
      .call(d3.axisBottom(xScale).ticks(6))
      .call((g) => g.selectAll('text').attr('font-size', '10px').attr('fill', '#64748b'));

    mainG
      .append('g')
      .attr('transform', `translate(${topMargin.left},0)`)
      .call(d3.axisLeft(yScale).ticks(5))
      .call((g) => g.selectAll('text').attr('font-size', '10px').attr('fill', '#64748b'));

    mainG
      .append('text')
      .attr('x', W - topMargin.right)
      .attr('y', topMargin.top + mainH + 22)
      .attr('text-anchor', 'end')
      .attr('font-size', '10px')
      .attr('fill', '#64748b')
      .text('Feature x (drag points vertically)');

    mainG
      .append('text')
      .attr('x', topMargin.left + 6)
      .attr('y', topMargin.top + 10)
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('fill', '#334155')
      .text(`Ensemble Prediction F_${stages}(x)`);

    // F0 baseline
    if (showF0) {
      mainG
        .append('line')
        .attr('x1', xScale(0))
        .attr('x2', xScale(5.2))
        .attr('y1', yScale(f0))
        .attr('y2', yScale(f0))
        .attr('stroke', '#94a3b8')
        .attr('stroke-width', 1.6)
        .attr('stroke-dasharray', '5,4');

      mainG
        .append('text')
        .attr('x', xScale(5.12))
        .attr('y', yScale(f0) - 5)
        .attr('text-anchor', 'end')
        .attr('font-size', '10px')
        .attr('fill', '#64748b')
        .text(`F₀ = ${f0.toFixed(1)}`);
    }

    // Step curve sampling
    const xs = d3.range(0, 5.201, 0.02);
    const curvePts = xs.map((x) => ({ x, y: evalEnsemble(x, stages) }));
    const lineGen = d3
      .line<{ x: number; y: number }>()
      .x((d) => xScale(d.x))
      .y((d) => yScale(Math.max(0, Math.min(52, d.y))));

    mainG
      .append('path')
      .datum(curvePts)
      .attr('fill', 'none')
      .attr('stroke', '#4f46e5')
      .attr('stroke-width', 2.8)
      .attr('d', lineGen);

    // Residuals
    if (showResiduals) {
      mainG
        .selectAll('.res-line')
        .data(points)
        .enter()
        .append('line')
        .attr('x1', (d) => xScale(d.x))
        .attr('x2', (d) => xScale(d.x))
        .attr('y1', (d) => yScale(d.y))
        .attr('y2', (_, i) => yScale(Math.max(0, Math.min(52, current.preds[i]))))
        .attr('stroke', (d, i) => (d.y - current.preds[i] >= 0 ? '#10b981' : '#ef4444'))
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '3,2');
    }

    // Draggable data points
    const drag = d3.drag<SVGGElement, Point1D>().on('drag', function (event, d) {
      const clampedY = Math.round(Math.max(2, Math.min(50, yScale.invert(event.y))));
      setPoints((prev) => prev.map((pt) => (pt.id === d.id ? { ...pt, y: clampedY } : pt)));
    });

    const ptsG = mainG
      .selectAll('.pt')
      .data(points, (d) => (d as Point1D).id)
      .enter()
      .append('g')
      .attr('transform', (d) => `translate(${xScale(d.x)},${yScale(d.y)})`)
      .style('cursor', 'ns-resize')
      .call(drag);

    ptsG.append('circle').attr('r', 16).attr('fill', 'transparent');
    ptsG
      .append('circle')
      .attr('r', 5.5)
      .attr('fill', '#f97316')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2);

    // ── Bottom Left: Latest tree h_m(x) on pseudo-residuals ────────────────────
    const bTop = 285;
    const bH = 112;
    const bLeftW = 305;
    const treeX = d3.scaleLinear().domain([0, 5.2]).range([48, 48 + bLeftW]);
    const activeTree = current.tree;
    const resValues = current.pseudoResiduals;
    const maxAbsR = Math.max(5, d3.max(resValues.map((r) => Math.abs(r))) ?? 10);
    const treeY = d3.scaleLinear().domain([-maxAbsR * 1.15, maxAbsR * 1.15]).range([bTop + bH, bTop]);

    const treeG = svg.append('g');
    treeG
      .append('text')
      .attr('x', 48)
      .attr('y', bTop - 8)
      .attr('font-size', '10.5px')
      .attr('font-weight', '600')
      .attr('fill', '#334155')
      .text(
        stages === 0
          ? 'Stage 0: Initial Pseudo-Residuals (No Tree Yet)'
          : `Stage ${stages} Tree h_${stages}(x) on Pseudo-Residuals`
      );

    treeG
      .append('line')
      .attr('x1', treeX(0))
      .attr('x2', treeX(5.2))
      .attr('y1', treeY(0))
      .attr('y2', treeY(0))
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 1.2);

    treeG
      .append('g')
      .attr('transform', `translate(0,${bTop + bH})`)
      .call(d3.axisBottom(treeX).ticks(5))
      .call((g) => g.selectAll('text').attr('font-size', '9px').attr('fill', '#64748b'));

    treeG
      .append('g')
      .attr('transform', 'translate(48,0)')
      .call(d3.axisLeft(treeY).ticks(4))
      .call((g) => g.selectAll('text').attr('font-size', '9px').attr('fill', '#64748b'));

    if (activeTree) {
      const treeCurve = xs.map((x) => ({ x, y: predictTree1D(activeTree, x) }));
      const treeLine = d3
        .line<{ x: number; y: number }>()
        .x((d) => treeX(d.x))
        .y((d) => treeY(d.y));
      treeG
        .append('path')
        .datum(treeCurve)
        .attr('fill', 'none')
        .attr('stroke', '#0ea5e9')
        .attr('stroke-width', 2.2)
        .attr('d', treeLine);
    }

    treeG
      .selectAll('.pseudo-pt')
      .data(points)
      .enter()
      .append('circle')
      .attr('cx', (d) => treeX(d.x))
      .attr('cy', (_, i) => treeY(resValues[i]))
      .attr('r', 4)
      .attr('fill', (_, i) => (resValues[i] >= 0 ? '#10b981' : '#ef4444'))
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.2);

    // ── Bottom Right: Loss across stages 0..25 ─────────────────────────────────
    const lossLeft = 408;
    const lossRight = W - 24;
    const lossX = d3.scaleLinear().domain([0, maxChartStages]).range([lossLeft, lossRight]);
    const lossVals = history.map((h) => (lossMode === 'l2' ? h.mse : h.mae));
    const maxLoss = Math.max(1, d3.max(lossVals) ?? 10);
    const lossY = d3.scaleLinear().domain([0, maxLoss * 1.08]).range([bTop + bH, bTop]);

    const lossG = svg.append('g');
    lossG
      .append('text')
      .attr('x', lossLeft)
      .attr('y', bTop - 8)
      .attr('font-size', '10.5px')
      .attr('font-weight', '600')
      .attr('fill', '#334155')
      .text(lossMode === 'l2' ? 'Training MSE vs. Boosting Stage m' : 'Training MAE vs. Boosting Stage m');

    lossG
      .append('g')
      .attr('transform', `translate(0,${bTop + bH})`)
      .call(d3.axisBottom(lossX).ticks(5))
      .call((g) => g.selectAll('text').attr('font-size', '9px').attr('fill', '#64748b'));

    lossG
      .append('g')
      .attr('transform', `translate(${lossLeft},0)`)
      .call(d3.axisLeft(lossY).ticks(4))
      .call((g) => g.selectAll('text').attr('font-size', '9px').attr('fill', '#64748b'));

    const lossLine = d3
      .line<StageResult>()
      .x((d) => lossX(d.stage))
      .y((d) => lossY(lossMode === 'l2' ? d.mse : d.mae));

    lossG
      .append('path')
      .datum(history)
      .attr('fill', 'none')
      .attr('stroke', '#f97316')
      .attr('stroke-width', 2.2)
      .attr('d', lossLine);

    lossG
      .append('line')
      .attr('x1', lossX(stages))
      .attr('x2', lossX(stages))
      .attr('y1', bTop)
      .attr('y2', bTop + bH)
      .attr('stroke', '#4f46e5')
      .attr('stroke-dasharray', '3,3')
      .attr('stroke-width', 1.4);

    lossG
      .append('circle')
      .attr('cx', lossX(stages))
      .attr('cy', lossY(lossMode === 'l2' ? current.mse : current.mae))
      .attr('r', 4.5)
      .attr('fill', '#4f46e5')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5);
  }, [points, stages, lr, maxDepth, lossMode, showResiduals, showF0, f0, history, current]);

  const applyPreset = (id: PresetId) => {
    const p = PRESET_DATA[id];
    setPoints(p.points);
    setStages(p.stages);
    setLr(p.lr);
    setMaxDepth(p.maxDepth);
    setUseL1(p.lossMode === 'l1');
  };

  return (
    <FigureBox
      title="Interactive Gradient Boosting: Sequential Correction & Shrinkage"
      caption="Step through boosting stages (m), adjust the learning rate (η) and tree depth, toggle L1 vs. L2 pseudo-residuals, or drag orange data points vertically to watch how each shallow tree corrects the remaining residuals."
      controls={
        <div className="space-y-3 w-full">
          <Presets
            presets={[
              { label: 'Study Hours (Level 1)', onApply: () => applyPreset('study') },
              { label: 'Smooth Wave', onApply: () => applyPreset('sine') },
              { label: 'Overfit (High η)', onApply: () => applyPreset('overfit') },
              { label: 'Outlier (L1 vs L2)', onApply: () => applyPreset('outlier') },
            ]}
            onReset={() => {
              applyPreset('study');
              setShowResiduals(true);
              setShowF0(true);
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <Slider
              label="Boosting Stages (m)"
              value={stages}
              min={0}
              max={maxChartStages}
              step={1}
              formatValue={(v) => `${Math.round(v)}`}
              onChange={(v) => setStages(Math.round(v))}
            />
            <Slider
              label="Learning Rate (η)"
              value={lr}
              min={0.05}
              max={1.0}
              step={0.05}
              onChange={(v) => setLr(Math.round(v * 20) / 20)}
            />
            <Slider
              label="Max Tree Depth"
              value={maxDepth}
              min={1}
              max={3}
              step={1}
              formatValue={(v) => (Math.round(v) === 1 ? '1 (Stump)' : `${Math.round(v)}`)}
              onChange={(v) => setMaxDepth(Math.round(v))}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Toggle label="Residuals" value={showResiduals} onChange={setShowResiduals} />
            <Toggle label="Initial F₀" value={showF0} onChange={setShowF0} />
            <Toggle
              label={useL1 ? 'Loss: Absolute (L1)' : 'Loss: Squared (L2)'}
              value={useL1}
              onChange={setUseL1}
            />
          </div>
        </div>
      }
      liveValues={
        <div className="bg-slate-900 border-t border-slate-800 px-3 py-2.5 rounded-b-xl text-xs font-mono select-none">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-indigo-500/30">
              <span className="text-slate-400">Stage m:</span>
              <span className="text-indigo-300 font-bold tabular-nums">{stages}/{maxChartStages}</span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400">{useL1 ? 'MAE:' : 'MSE:'}</span>
              <span className="text-amber-300 font-bold tabular-nums">
                {(useL1 ? current.mae : current.mse).toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400">Initial {useL1 ? 'MAE₀:' : 'MSE₀:'}</span>
              <span className="text-slate-300 font-bold tabular-nums">
                {(useL1 ? initialStage.mae : initialStage.mse).toFixed(1)}
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-emerald-500/30">
              <span className="text-slate-400">Mean |rᵢ|:</span>
              <span className="text-emerald-300 font-bold tabular-nums">{meanAbsResidual.toFixed(2)}</span>
            </div>
          </div>
        </div>
      }
    >
      <div className="w-full bg-white rounded-xl border border-slate-200/80 p-1 sm:p-2">
        <svg ref={svgRef} className="w-full h-auto block select-none" />
      </div>
    </FigureBox>
  );
}
