'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Slider, Toggle, Presets } from '@/components/figures/FigureControls';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Point {
  id: number;
  x: number;   // feature value  (z-score-like, range -4..4)
  y: 0 | 1;    // binary class label
}

type ViewMode = 'sigmoid' | 'boundary';

// ─── Initial Dataset (exam hours vs pass/fail) ───────────────────────────────

const INITIAL_POINTS: Point[] = [
  { id: 1,  x: -3.2, y: 0 },
  { id: 2,  x: -2.4, y: 0 },
  { id: 3,  x: -1.8, y: 0 },
  { id: 4,  x: -1.2, y: 0 },
  { id: 5,  x: -0.5, y: 0 },
  { id: 6,  x:  0.3, y: 0 },
  { id: 7,  x:  0.6, y: 1 },
  { id: 8,  x:  1.3, y: 1 },
  { id: 9,  x:  2.1, y: 1 },
  { id: 10, x:  2.8, y: 1 },
  { id: 11, x:  3.5, y: 1 },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sigmoid(z: number): number {
  if (z >  30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

function computeStats(points: Point[], w: number, b: number, threshold: number) {
  const n   = points.length;
  const eps = 1e-9;
  let loss  = 0;
  let correct = 0;

  for (const p of points) {
    const prob = sigmoid(w * p.x + b);
    loss += -(p.y * Math.log(prob + eps) + (1 - p.y) * Math.log(1 - prob + eps));
    if ((prob >= threshold ? 1 : 0) === p.y) correct++;
  }
  return {
    bce:      loss / n,
    accuracy: (correct / n) * 100,
  };
}

// ─── Component ───────────────────────────────────────────────────────────────

export function LogisticRegressionFigure() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef       = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 620, height: 350 });

  // State
  const [points,    setPoints]    = useState<Point[]>(INITIAL_POINTS);
  const [w,         setW]         = useState<number>(1.4);     // weight
  const [b,         setB]         = useState<number>(0.0);     // bias
  const [threshold, setThreshold] = useState<number>(0.5);
  const [showProbs, setShowProbs] = useState<boolean>(true);
  const [mode,      setMode]      = useState<ViewMode>('sigmoid');

  // Responsive resize
  useEffect(() => {
    if (!containerRef.current) return;
    const updateSize = () => {
      const rect   = containerRef.current?.getBoundingClientRect();
      const width  = rect?.width ?? 620;
      const height = width < 480
        ? 290
        : Math.round(Math.min(380, Math.max(290, width * 0.55)));
      setDimensions({ width, height });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Live stats
  const stats = useMemo(
    () => computeStats(points, w, b, threshold),
    [points, w, b, threshold],
  );

  // ── D3 Render ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const { width, height } = dimensions;
    const isMobile = width < 500;
    const margin = isMobile
      ? { top: 18, right: 20, bottom: 32, left: 36 }
      : { top: 22, right: 28, bottom: 36, left: 46 };

    const iW = width  - margin.left  - margin.right;
    const iH = height - margin.top   - margin.bottom;

    const X_DOMAIN: [number, number] = [-4, 4];
    const Y_DOMAIN: [number, number] = [-0.08, 1.08];

    const xs = d3.scaleLinear().domain(X_DOMAIN).range([0, iW]);
    const ys = d3.scaleLinear().domain(Y_DOMAIN).range([iH, 0]);

    svg.selectAll('*').remove();

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // ── 1. Grid ───────────────────────────────────────────────────────────────
    const gridX = g.append('g')
      .call(d3.axisBottom(xs).ticks(8).tickSize(-iH).tickFormat(() => ''))
      .attr('transform', `translate(0,${iH})`);
    gridX.selectAll('line').attr('stroke', '#f1f5f9');
    gridX.select('.domain').remove();

    const gridY = g.append('g')
      .call(d3.axisLeft(ys).ticks(6).tickSize(-iW).tickFormat(() => ''));
    gridY.selectAll('line').attr('stroke', '#f1f5f9');
    gridY.select('.domain').remove();

    // ── 2. Axes ───────────────────────────────────────────────────────────────
    g.append('g')
      .attr('transform', `translate(0,${iH})`)
      .call(d3.axisBottom(xs).ticks(isMobile ? 6 : 8).tickSize(4))
      .attr('color', '#94a3b8')
      .attr('font-size', isMobile ? 9 : 10);

    g.append('g')
      .call(d3.axisLeft(ys).ticks(isMobile ? 4 : 6).tickSize(4))
      .attr('color', '#94a3b8')
      .attr('font-size', isMobile ? 9 : 10);

    // Axis labels
    g.append('text')
      .attr('x', iW).attr('y', iH - 6)
      .attr('fill', '#64748b').attr('font-size', 10).attr('font-weight', 600)
      .attr('text-anchor', 'end')
      .text('Feature z = wx + b');

    g.append('text')
      .attr('x', 6).attr('y', 10)
      .attr('fill', '#64748b').attr('font-size', 10).attr('font-weight', 600)
      .text('P(y = 1)');

    // ── 3. Class regions (subtle shading) ────────────────────────────────────
    if (mode === 'boundary') {
      const logit   = Math.log(threshold / (1 - threshold));
      const xBound  = Math.abs(w) > 0.05 ? (logit - b) / w : null;

      if (xBound !== null) {
        const left  = xs(X_DOMAIN[0]);
        const right = xs(X_DOMAIN[1]);
        const xBpx  = xs(Math.max(X_DOMAIN[0], Math.min(X_DOMAIN[1], xBound)));

        // Class 0 region
        g.append('rect')
          .attr('x', left).attr('y', 0)
          .attr('width',  Math.max(0, xBpx - left))
          .attr('height', iH)
          .attr('fill', '#3b82f6').attr('opacity', 0.07);

        // Class 1 region
        g.append('rect')
          .attr('x', xBpx).attr('y', 0)
          .attr('width',  Math.max(0, right - xBpx))
          .attr('height', iH)
          .attr('fill', '#ef4444').attr('opacity', 0.07);
      }
    }

    // ── 4. Threshold line ─────────────────────────────────────────────────────
    g.append('line')
      .attr('x1', 0).attr('x2', iW)
      .attr('y1', ys(threshold)).attr('y2', ys(threshold))
      .attr('stroke', '#f59e0b').attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '5 3');

    g.append('text')
      .attr('x', iW - 4).attr('y', ys(threshold) - 4)
      .attr('fill', '#f59e0b').attr('font-size', 9)
      .attr('text-anchor', 'end')
      .text(`t = ${threshold.toFixed(2)}`);

    // ── 5. Vertical decision boundary line ───────────────────────────────────
    if (Math.abs(w) > 0.05) {
      const logit  = Math.log(threshold / (1 - threshold));
      const xBound = (logit - b) / w;
      if (xBound >= X_DOMAIN[0] && xBound <= X_DOMAIN[1]) {
        g.append('line')
          .attr('x1', xs(xBound)).attr('x2', xs(xBound))
          .attr('y1', 0).attr('y2', iH)
          .attr('stroke', '#6366f1').attr('stroke-width', 2)
          .attr('stroke-dasharray', '4 3');

        g.append('text')
          .attr('x', xs(xBound) + 4).attr('y', 14)
          .attr('fill', '#6366f1').attr('font-size', 9).attr('font-weight', 600)
          .text('Decision Boundary');
      }
    }

    // ── 6. Sigmoid curve: σ(w·x + b) ─────────────────────────────────────────
    const curvePts: [number, number][] = d3
      .range(X_DOMAIN[0], X_DOMAIN[1] + 0.05, 0.05)
      .map((x) => [xs(x), ys(sigmoid(w * x + b))]);

    const lineGen = d3.line<[number, number]>()
      .x((d) => d[0])
      .y((d) => d[1]);

    g.append('path')
      .datum(curvePts)
      .attr('fill', 'none')
      .attr('stroke', '#2563eb')
      .attr('stroke-width', 2.5)
      .attr('d', lineGen);

    // ── 7. Probability drop lines (optional) ──────────────────────────────────
    if (showProbs) {
      points.forEach((p) => {
        const prob  = sigmoid(w * p.x + b);
        const isOne = p.y === 1;
        g.append('line')
          .attr('x1', xs(p.x)).attr('y1', ys(isOne ? 1 : 0))
          .attr('x2', xs(p.x)).attr('y2', ys(prob))
          .attr('stroke', '#94a3b8')
          .attr('stroke-width', 1)
          .attr('stroke-dasharray', '3 2')
          .attr('opacity', 0.7);

        // Predicted prob dot on the curve
        g.append('circle')
          .attr('cx', xs(p.x)).attr('cy', ys(prob))
          .attr('r', 3)
          .attr('fill', '#2563eb').attr('opacity', 0.8);
      });
    }

    // ── 8. Data points (draggable) ────────────────────────────────────────────
    const dragPoint = d3.drag<SVGGElement, Point>()
      .on('drag', (event, d) => {
        const rawX    = xs.invert(event.x);
        const clampedX = Math.max(-3.9, Math.min(3.9, Math.round(rawX * 10) / 10));
        setPoints((prev) =>
          prev.map((item) => item.id === d.id ? { ...item, x: clampedX } : item)
        );
      });

    const pointGroups = g.selectAll('.data-point')
      .data(points, (d) => (d as Point).id)
      .enter()
      .append('g')
      .attr('class', 'data-point')
      .attr('transform', (d) => `translate(${xs(d.x)},${ys(d.y)})`)
      .style('cursor', 'grab')
      .call(dragPoint);

    // Large invisible touch target
    pointGroups.append('circle')
      .attr('r', 20)
      .attr('fill', 'transparent')
      .style('touch-action', 'none');

    // Visible dot: class 0 = blue, class 1 = red
    pointGroups.append('circle')
      .attr('r', isMobile ? 6 : 5.5)
      .attr('fill', '#1e293b')
      .attr('stroke', (d) => d.y === 1 ? '#ef4444' : '#38bdf8')
      .attr('stroke-width', 2.5)
      .style('filter', 'drop-shadow(0 1px 2px rgba(0,0,0,0.25))');

  }, [points, w, b, threshold, showProbs, mode, dimensions]);

  // ── Preset configurations ─────────────────────────────────────────────────
  const INITIAL_W = 1.4;
  const INITIAL_B = 0.0;

  const presets = [
    {
      label: 'Default',
      onApply: () => {
        setPoints(INITIAL_POINTS);
        setW(INITIAL_W); setB(INITIAL_B); setThreshold(0.5);
      },
    },
    {
      label: 'Steep Boundary',
      onApply: () => { setW(4.0); setB(0.0); },
    },
    {
      label: 'Shift Right',
      onApply: () => { setW(1.4); setB(-2.0); },
    },
    {
      label: 'Shift Left',
      onApply: () => { setW(1.4); setB(2.0); },
    },
  ];

  const accuracyColor = stats.accuracy >= 90
    ? 'text-emerald-400'
    : stats.accuracy >= 70
      ? 'text-blue-400'
      : 'text-red-400';

  return (
    <FigureBox
      title="Interactive Logistic Regression: Sigmoid Curve & Decision Boundary"
      caption="Drag data points (blue = Class 0, red = Class 1) or adjust w and b sliders to reshape the sigmoid curve. Watch BCE log-loss and accuracy update in real time."
      controls={
        <div className="flex flex-col gap-3 w-full">
          {/* Mode toggle */}
          <div className="flex items-center gap-2 flex-wrap pt-1 px-4">
            <span className="control-label text-[10px] sm:text-xs">View:</span>
            {(['sigmoid', 'boundary'] as ViewMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 text-xs rounded-lg border font-medium transition-colors ${
                  mode === m
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {m === 'sigmoid' ? 'Sigmoid Curve' : '+ Decision Regions'}
              </button>
            ))}
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 items-center px-4">
            <Slider
              label="Weight w (slope of logit)"
              value={w}
              min={-6}
              max={6}
              step={0.1}
              onChange={(val) => setW(Math.round(val * 10) / 10)}
            />
            <Slider
              label="Bias b (logit intercept)"
              value={b}
              min={-4}
              max={4}
              step={0.1}
              onChange={(val) => setB(Math.round(val * 10) / 10)}
            />
            <Slider
              label="Threshold t (decision cut-off)"
              value={threshold}
              min={0.1}
              max={0.9}
              step={0.05}
              onChange={(val) => setThreshold(Math.round(val * 100) / 100)}
            />
          </div>

          {/* Presets + Toggle + Reset */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-slate-200/80 px-4 pb-1">
            <Presets
              presets={presets}
              onReset={() => {
                setPoints(INITIAL_POINTS);
                setW(INITIAL_W); setB(INITIAL_B); setThreshold(0.5);
              }}
            />
            <Toggle
              label={showProbs ? 'Prob Lines' : 'Prob Lines'}
              value={showProbs}
              onChange={setShowProbs}
            />
          </div>
        </div>
      }
      liveValues={
        <div className="bg-slate-900 border-t border-slate-800 px-3 py-2.5 text-xs font-mono select-none">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* Model equation */}
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-blue-500/30">
              <span className="text-slate-400 text-xs">Model:</span>
              <span className="text-blue-400 font-bold tabular-nums text-xs">
                σ({w}·x {b >= 0 ? '+' : ''}{b})
              </span>
            </div>

            {/* BCE Loss */}
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">BCE Loss:</span>
              <span className={`font-bold tabular-nums text-xs ${stats.bce < 0.3 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {stats.bce.toFixed(3)}
              </span>
            </div>

            {/* Accuracy */}
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Accuracy:</span>
              <span className={`font-bold tabular-nums text-xs ${accuracyColor}`}>
                {stats.accuracy.toFixed(0)}%
              </span>
            </div>

            {/* Boundary x */}
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Boundary:</span>
              <span className="text-indigo-400 font-bold tabular-nums text-xs">
                {Math.abs(w) > 0.05
                  ? `x = ${(( Math.log(threshold / (1 - threshold)) - b) / w).toFixed(2)}`
                  : '—'}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div ref={containerRef} className="relative w-full select-none touch-none">
        <div className="absolute top-2 right-2 pointer-events-none px-2 py-0.5 rounded-md bg-slate-900/70 backdrop-blur text-[10px] text-slate-200 font-medium">
          👆 Drag points or adjust sliders
        </div>
        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          className="w-full block touch-none"
        />
      </div>
    </FigureBox>
  );
}
