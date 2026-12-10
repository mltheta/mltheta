'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Toggle } from '@/components/figures/FigureControls';
import {
  attachDragHandle,
  createIsotropicPlane,
  drawCartesianGrid,
  drawVectorArrow,
  drawVectorLabel,
  useFigureDimensions,
} from '@/components/figures/linearAlgebraCanvas';
import { snapClamp, type Vec2 } from '@/components/figures/linearAlgebraMath';

/** Maps slider position [0, 100] -> p in [0, 1000] with fine resolution near 0..4 and smooth sweep to 1000. */
function sliderToP(t: number): number {
  if (t <= 0) return 0;
  if (t <= 40) {
    // 0..40 -> 0.00..2.00 (step 0.05)
    return Math.round((t / 40) * 2 * 20) / 20;
  }
  if (t <= 65) {
    // 40..65 -> 2.0..10.0
    const u = (t - 40) / 25;
    return Math.round((2 + u * 8) * 10) / 10;
  }
  if (t <= 85) {
    // 65..85 -> 10..100
    const u = (t - 65) / 20;
    return Math.round(10 * Math.pow(10, u));
  }
  // 85..100 -> 100..1000
  const u = (t - 85) / 15;
  return Math.round(100 * Math.pow(10, u));
}

/** Inverse map from p in [0, 1000] -> slider position [0, 100]. */
function pToSlider(p: number): number {
  const clamped = Math.max(0, Math.min(1000, p));
  if (clamped <= 2) return (clamped / 2) * 40;
  if (clamped <= 10) return 40 + ((clamped - 2) / 8) * 25;
  if (clamped <= 100) return 65 + Math.log10(clamped / 10) * 20;
  return 85 + Math.log10(clamped / 100) * 15;
}

/** Computes ||v||_p for any p in [0, 1000]. For p = 0 returns count of non-zero coordinates. */
function computeLpValue(v: Vec2, p: number): number {
  const ax = Math.abs(v.x);
  const ay = Math.abs(v.y);
  if (p === 0) {
    return (ax > 1e-6 ? 1 : 0) + (ay > 1e-6 ? 1 : 0);
  }
  if (p >= 500) {
    // Avoid underflow/overflow at extreme p while matching exact limit closely
    const m = Math.max(ax, ay);
    if (m < 1e-12) return 0;
    const ratio = Math.min(ax, ay) / m;
    return m * Math.pow(1 + Math.pow(ratio, p), 1 / p);
  }
  return Math.pow(Math.pow(ax, p) + Math.pow(ay, p), 1 / p);
}

/** Builds exact closed polygon for |x|^p + |y|^p = R^p using clustered sampling near axes for crisp corners at high p. */
function buildUnitBallPoints(p: number, radius = 1, stepsPerQuadrant = 90): [number, number][] {
  if (p <= 0) return [];
  const q1: [number, number][] = [];
  for (let i = 0; i <= stepsPerQuadrant; i++) {
    const u = i / stepsPerQuadrant;
    // Cluster near t = 1 and t = 0 so large-p square corners stay razor sharp
    const t = 0.5 - 0.5 * Math.cos(Math.PI * u);
    const x = t * radius;
    const tp = Math.pow(t, p);
    const y = tp >= 1 ? 0 : Math.pow(Math.max(0, 1 - tp), 1 / p) * radius;
    q1.push([x, y]);
  }
  const pts: [number, number][] = [];
  // Q1: (0, R) -> (R, 0)
  for (let i = 0; i < q1.length; i++) pts.push([q1[i][0], q1[i][1]]);
  // Q4: (R, 0) -> (0, -R)
  for (let i = q1.length - 1; i >= 0; i--) pts.push([q1[i][0], -q1[i][1]]);
  // Q3: (0, -R) -> (-R, 0)
  for (let i = 0; i < q1.length; i++) pts.push([-q1[i][0], -q1[i][1]]);
  // Q2: (-R, 0) -> (0, R)
  for (let i = q1.length - 1; i >= 0; i--) pts.push([-q1[i][0], q1[i][1]]);
  return pts;
}

function formatP(p: number): string {
  if (p === 0) return '0';
  if (p < 10) return Number.isInteger(p) ? `${p}` : p.toFixed(2).replace(/0$/, '');
  return `${Math.round(p)}`;
}

/**
 * Interactive Lp Unit Ball Explorer across p = 0 to p = 1000.
 * Shows the L0 cross, non-convex star balls for 0 < p < 1, L1 diamond, L2 circle, and convergence to L_inf square.
 */
export function LpUnitBallFigure() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dimensions = useFigureDimensions(containerRef, { mobileHeight: 330, maxHeight: 400 });

  const [pValue, setPValue] = useState<number>(2);
  const [probe, setProbe] = useState<Vec2>({ x: 0.7, y: 0.7 });
  const [showRefs, setShowRefs] = useState<boolean>(true);
  const [showConvexTest, setShowConvexTest] = useState<boolean>(true);

  const probeNorm = useMemo(() => computeLpValue(probe, pValue), [probe, pValue]);
  const isInsideUnitBall = probeNorm <= 1 + 1e-6;
  const isMetric = pValue === 0 || pValue >= 1;
  const isConvex = pValue >= 1;

  const classification = useMemo(() => {
    if (pValue === 0) return 'L₀ Axes (Metric, non-convex)';
    if (pValue < 1) return 'Non-Convex (Breaks M4!)';
    if (Math.abs(pValue - 1) < 1e-6) return 'L₁ Diamond (Metric & Convex)';
    if (Math.abs(pValue - 2) < 1e-6) return 'L₂ Circle (Metric & Convex)';
    if (pValue >= 500) return '≈ L∞ Square (Metric & Convex)';
    return 'Lₚ Convex Metric Ball';
  }, [pValue]);

  useEffect(() => {
    if (!svgRef.current) return;
    const plane = createIsotropicPlane(
      svgRef.current,
      dimensions.width,
      dimensions.height,
      1.65,
      'lp-unit-ball-clip'
    );
    drawCartesianGrid(plane, { ticks: [-1, 1] });
    const { g, clippedG, xs, ys, isMobile } = plane;

    const lineGen = d3
      .line<[number, number]>()
      .x((d) => xs(d[0]))
      .y((d) => ys(d[1]));

    // 1. Reference outlines: L1 diamond, L2 circle, L_inf square
    if (showRefs) {
      clippedG
        .append('path')
        .datum([
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
          [1, 1],
        ] as [number, number][])
        .attr('d', lineGen)
        .attr('fill', 'none')
        .attr('stroke', '#0d9488')
        .attr('stroke-width', 1.3)
        .attr('stroke-dasharray', '4 4')
        .attr('opacity', 0.65);

      clippedG
        .append('path')
        .datum(buildUnitBallPoints(2, 1, 64))
        .attr('d', lineGen)
        .attr('fill', 'none')
        .attr('stroke', '#94a3b8')
        .attr('stroke-width', 1.3)
        .attr('stroke-dasharray', '4 4')
        .attr('opacity', 0.7);

      clippedG
        .append('path')
        .datum([
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0],
          [0, 1],
        ] as [number, number][])
        .attr('d', lineGen)
        .attr('fill', 'none')
        .attr('stroke', '#f97316')
        .attr('stroke-width', 1.3)
        .attr('stroke-dasharray', '3 3')
        .attr('opacity', 0.7);
    }

    // 2. Active Lp Unit Ball
    const activeColor = pValue === 0 || pValue < 1 ? '#dc2626' : '#2563eb';
    if (pValue === 0) {
      // L0 unit ball: points with at most 1 non-zero coordinate (the axes)
      const axisSpan = 1.65;
      clippedG
        .append('line')
        .attr('x1', xs(-axisSpan))
        .attr('y1', ys(0))
        .attr('x2', xs(axisSpan))
        .attr('y2', ys(0))
        .attr('stroke', '#dc2626')
        .attr('stroke-width', 4);
      clippedG
        .append('line')
        .attr('x1', xs(0))
        .attr('y1', ys(-axisSpan))
        .attr('x2', xs(0))
        .attr('y2', ys(axisSpan))
        .attr('stroke', '#dc2626')
        .attr('stroke-width', 4);
    } else {
      clippedG
        .append('path')
        .datum(buildUnitBallPoints(pValue, 1))
        .attr('d', lineGen)
        .attr('fill', activeColor)
        .attr('fill-opacity', 0.14)
        .attr('stroke', activeColor)
        .attr('stroke-width', 2.8);
    }

    // 3. Convexity chord test between (1, 0) and (0, 1) -> midpoint (0.5, 0.5)
    if (showConvexTest && pValue > 0) {
      const midVal = computeLpValue({ x: 0.5, y: 0.5 }, pValue);
      const midInside = midVal <= 1 + 1e-6;
      const chordColor = midInside ? '#059669' : '#dc2626';

      g.append('line')
        .attr('x1', xs(1))
        .attr('y1', ys(0))
        .attr('x2', xs(0))
        .attr('y2', ys(1))
        .attr('stroke', chordColor)
        .attr('stroke-width', 1.8)
        .attr('stroke-dasharray', '4 3');

      g.append('circle')
        .attr('cx', xs(0.5))
        .attr('cy', ys(0.5))
        .attr('r', 4.5)
        .attr('fill', chordColor)
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.5);

      drawVectorLabel(
        g,
        xs(0.5) + 6,
        ys(0.5) - 6,
        midInside ? 'midpoint inside (convex)' : 'midpoint outside (non-convex!)',
        chordColor,
        { isMobile, anchor: 'start', fontSize: 9.5 }
      );
    }

    // 4. Axis touch points (±1, 0) and (0, ±1)
    const anchors: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    anchors.forEach(([ax, ay]) => {
      g.append('circle')
        .attr('cx', xs(ax))
        .attr('cy', ys(ay))
        .attr('r', 3.5)
        .attr('fill', '#1e293b')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.2);
    });

    // 5. Draggable test point v
    const probeColor = isInsideUnitBall ? '#059669' : '#d97706';
    drawVectorArrow(g, xs(0), ys(0), xs(probe.x), ys(probe.y), probeColor, {
      strokeWidth: 2.2,
      dashed: true,
      isMobile,
    });
    drawVectorLabel(
      g,
      xs(probe.x) + 8,
      ys(probe.y) - 8,
      `v(${probe.x.toFixed(2)}, ${probe.y.toFixed(2)})`,
      probeColor,
      { isMobile, anchor: probe.x > 0.7 ? 'end' : 'start', fontSize: 10.5 }
    );
    attachDragHandle(g, xs(probe.x), ys(probe.y), probeColor, {
      isMobile,
      onDrag: (px, py) =>
        setProbe({
          x: snapClamp(xs.invert(px), -1.45, 1.45, 0.05),
          y: snapClamp(ys.invert(py), -1.45, 1.45, 0.05),
        }),
    });
  }, [pValue, probe, showRefs, showConvexTest, isInsideUnitBall, dimensions]);

  const sliderPos = pToSlider(pValue);

  return (
    <FigureBox
      title="Interactive Lₚ Unit Ball Explorer: Morphing from p = 0 to p = 1000"
      caption="Sweep p from 0 to 1000 (or type any value) to watch the unit ball {x : ‖x‖ₚ ≤ 1} morph from the L₀ axes (p=0), through non-convex stars (0 < p < 1), the L₁ diamond (p=1), the L₂ circle (p=2), all the way to the L∞ square (p=1000). Drag v to test if ‖v‖ₚ ≤ 1."
      controls={
        <div className="flex flex-col gap-3 w-full">
          {/* Slider p = 0..1000 + direct numeric input */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white/80 dark:bg-[#141926] p-2.5 rounded-xl border border-slate-200 dark:border-[#1f2433]">
            <div className="flex flex-col gap-1 flex-1 min-w-[180px]">
              <div className="flex justify-between items-center">
                <span className="control-label">Exponent p (0 to 1000)</span>
                <span className="text-xs font-mono font-bold text-brand-700 dark:text-[#7aa2ff] tabular-nums">
                  p = {formatP(pValue)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={0.5}
                value={sliderPos}
                onChange={(e) => setPValue(sliderToP(parseFloat(e.target.value)))}
                className="w-full h-1.5 rounded-full accent-brand-600 dark:accent-[#7aa2ff] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 dark:text-[#5c6480]">
                <span>0 (L₀)</span>
                <span>1 (L₁)</span>
                <span>2 (L₂)</span>
                <span>10</span>
                <span>100</span>
                <span>1000 (≈L∞)</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-[11px] font-medium text-slate-600 dark:text-[#c9d1e6] whitespace-nowrap">
                Exact p:
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                step={0.1}
                value={pValue}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!Number.isNaN(val)) {
                    setPValue(Math.max(0, Math.min(1000, val)));
                  }
                }}
                className="w-20 px-2 py-1 text-xs font-mono rounded-lg border border-slate-300 dark:border-[#283044] bg-white dark:bg-[#161b29] text-slate-800 dark:text-[#e8ebf4]"
              />
            </div>
          </div>

          {/* Presets & Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="control-label text-[10px] mr-1">Presets:</span>
              {[
                { label: 'p = 0 (L₀)', p: 0 },
                { label: 'p = 0.5 (Star)', p: 0.5 },
                { label: 'p = 1 (Diamond)', p: 1 },
                { label: 'p = 2 (Circle)', p: 2 },
                { label: 'p = 10', p: 10 },
                { label: 'p = 1000 (≈ L∞)', p: 1000 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => setPValue(preset.p)}
                  className="preset-btn text-[11px] px-2.5 py-1"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Toggle label="L₁/L₂/L∞ Refs" value={showRefs} onChange={setShowRefs} />
              <Toggle label="Convexity Check" value={showConvexTest} onChange={setShowConvexTest} />
              <button
                onClick={() => {
                  setPValue(2);
                  setProbe({ x: 0.7, y: 0.7 });
                  setShowRefs(true);
                  setShowConvexTest(true);
                }}
                className="preset-btn text-[11px] px-2.5 py-1 text-slate-600 dark:text-[#c9d1e6]"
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
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-blue-500/30">
              <span className="text-slate-400">Active p:</span>
              <span className="text-blue-400 font-bold tabular-nums">{formatP(pValue)}</span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-emerald-500/30">
              <span className="text-slate-400">‖v‖ₚ:</span>
              <span className={`font-bold tabular-nums ${isInsideUnitBall ? 'text-emerald-400' : 'text-amber-400'}`}>
                {probeNorm.toFixed(3)} ({isInsideUnitBall ? '≤ 1 inside' : '> 1 outside'})
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400">Metric (M1–M4):</span>
              <span className={`font-bold ${isMetric ? 'text-emerald-400' : 'text-red-400'}`}>
                {isMetric ? 'Yes' : 'No (Breaks M4)'}
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400">Shape:</span>
              <span className={`font-bold truncate ml-1 ${isConvex ? 'text-cyan-300' : 'text-red-400'}`}>
                {classification}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div ref={containerRef} className="relative w-full select-none touch-none">
        <div className="absolute top-2 right-2 pointer-events-none px-2 py-0.5 rounded-md bg-slate-900/70 backdrop-blur text-[10px] text-slate-200 font-medium">
          👆 Drag test point v · Sweep p = 0 → 1000
        </div>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
          preserveAspectRatio="xMidYMid meet"
          width={dimensions.width}
          height={dimensions.height}
          className="w-full block touch-none"
        />
      </div>
    </FigureBox>
  );
}
