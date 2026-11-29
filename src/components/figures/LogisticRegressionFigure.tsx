'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Slider } from '@/components/figures/FigureControls';

type Mode = '1d' | '2d';
type PresetKey = 'default' | 'separable' | 'overlapping';

interface Point1D {
  x: number;
  y: 0 | 1;
}

interface Point2D {
  x1: number;
  x2: number;
  y: 0 | 1;
}

const DATA_1D: Record<PresetKey, Point1D[]> = {
  default: [
    { x: -3.2, y: 0 }, { x: -2.5, y: 0 }, { x: -1.8, y: 0 }, { x: -1.1, y: 0 }, { x: -0.4, y: 0 },
    { x: 0.5, y: 1 }, { x: 1.2, y: 1 }, { x: 1.9, y: 1 }, { x: 2.6, y: 1 }, { x: 3.3, y: 1 },
  ],
  separable: [
    { x: -3.5, y: 0 }, { x: -2.8, y: 0 }, { x: -2.2, y: 0 }, { x: -1.5, y: 0 },
    { x: 1.5, y: 1 }, { x: 2.2, y: 1 }, { x: 2.9, y: 1 }, { x: 3.6, y: 1 },
  ],
  overlapping: [
    { x: -2.8, y: 0 }, { x: -1.6, y: 0 }, { x: -0.5, y: 0 }, { x: 0.4, y: 0 }, { x: 1.0, y: 0 },
    { x: -0.6, y: 1 }, { x: 0.2, y: 1 }, { x: 1.1, y: 1 }, { x: 2.1, y: 1 }, { x: 3.1, y: 1 },
  ],
};

const DATA_2D: Record<PresetKey, Point2D[]> = {
  default: [
    { x1: -2.5, x2: -2.0, y: 0 }, { x1: -1.8, x2: -1.2, y: 0 }, { x1: -2.1, x2: 0.4, y: 0 },
    { x1: -0.9, x2: -1.5, y: 0 }, { x1: -0.5, x2: -0.4, y: 0 }, { x1: -1.2, x2: 0.9, y: 0 },
    { x1: 0.8, x2: 1.4, y: 1 }, { x1: 1.5, x2: 0.6, y: 1 }, { x1: 2.2, x2: 1.9, y: 1 },
    { x1: 1.1, x2: 2.3, y: 1 }, { x1: 2.5, x2: -0.3, y: 1 }, { x1: 0.4, x2: 0.8, y: 1 },
  ],
  separable: [
    { x1: -2.8, x2: -2.2, y: 0 }, { x1: -2.2, x2: -1.5, y: 0 }, { x1: -1.6, x2: -2.4, y: 0 },
    { x1: -2.5, x2: -0.8, y: 0 }, { x1: -1.2, x2: -1.2, y: 0 },
    { x1: 1.2, x2: 1.4, y: 1 }, { x1: 1.9, x2: 2.2, y: 1 }, { x1: 2.6, x2: 1.1, y: 1 },
    { x1: 1.5, x2: 2.6, y: 1 }, { x1: 2.3, x2: 2.4, y: 1 },
  ],
  overlapping: [
    { x1: -2.0, x2: -1.5, y: 0 }, { x1: -1.0, x2: -0.8, y: 0 }, { x1: 0.3, x2: 0.4, y: 0 },
    { x1: -0.4, x2: 1.1, y: 0 }, { x1: 0.9, x2: -0.5, y: 0 },
    { x1: -0.5, x2: -0.2, y: 1 }, { x1: 0.6, x2: 0.8, y: 1 }, { x1: 1.6, x2: 1.5, y: 1 },
    { x1: 2.1, x2: 0.4, y: 1 }, { x1: 0.2, x2: 1.9, y: 1 },
  ],
};

function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

export function LogisticRegressionFigure() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 620, height: 360 });

  const [mode, setMode] = useState<Mode>('1d');
  const [preset, setPreset] = useState<PresetKey>('default');
  const [w1, setW1] = useState<number>(1.5);
  const [w2, setW2] = useState<number>(1.2);
  const [bias, setBias] = useState<number>(0.0);
  const [threshold, setThreshold] = useState<number>(0.5);

  useEffect(() => {
    if (!containerRef.current) return;
    const updateSize = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      const width = rect?.width ?? 620;
      const height = width < 480 ? 300 : Math.round(Math.min(390, Math.max(290, width * 0.56)));
      setDimensions({ width, height });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const stats = useMemo(() => {
    const eps = 1e-9;
    let loss = 0;
    let correct = 0;

    if (mode === '1d') {
      const pts = DATA_1D[preset];
      for (const p of pts) {
        const prob = sigmoid(w1 * p.x + bias);
        loss += -(p.y * Math.log(prob + eps) + (1 - p.y) * Math.log(1 - prob + eps));
        const pred = prob >= threshold ? 1 : 0;
        if (pred === p.y) correct++;
      }
      return {
        loss: loss / pts.length,
        accuracy: (correct / pts.length) * 100,
      };
    } else {
      const pts = DATA_2D[preset];
      for (const p of pts) {
        const prob = sigmoid(w1 * p.x1 + w2 * p.x2 + bias);
        loss += -(p.y * Math.log(prob + eps) + (1 - p.y) * Math.log(1 - prob + eps));
        const pred = prob >= threshold ? 1 : 0;
        if (pred === p.y) correct++;
      }
      return {
        loss: loss / pts.length,
        accuracy: (correct / pts.length) * 100,
      };
    }
  }, [mode, preset, w1, w2, bias, threshold]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const { width, height } = dimensions;
    const isMobile = width < 500;
    const margin = isMobile
      ? { top: 18, right: 18, bottom: 32, left: 36 }
      : { top: 22, right: 28, bottom: 36, left: 46 };

    const iW = width - margin.left - margin.right;
    const iH = height - margin.top - margin.bottom;

    svg.selectAll('*').remove();
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    if (mode === '1d') {
      const xs = d3.scaleLinear().domain([-4, 4]).range([0, iW]);
      const ys = d3.scaleLinear().domain([-0.1, 1.1]).range([iH, 0]);

      // Grid
      g.append('g')
        .attr('class', 'grid')
        .attr('transform', `translate(0,${iH})`)
        .call(d3.axisBottom(xs).ticks(8).tickSize(-iH).tickFormat(() => ''))
        .selectAll('line')
        .attr('stroke', 'currentColor')
        .attr('stroke-opacity', 0.08);

      g.append('g')
        .attr('class', 'grid')
        .call(d3.axisLeft(ys).ticks(5).tickSize(-iW).tickFormat(() => ''))
        .selectAll('line')
        .attr('stroke', 'currentColor')
        .attr('stroke-opacity', 0.08);

      // Axes
      g.append('g')
        .attr('transform', `translate(0,${ys(0)})`)
        .call(d3.axisBottom(xs).ticks(8))
        .attr('color', '#94a3b8');

      g.append('g')
        .call(d3.axisLeft(ys).ticks(5))
        .attr('color', '#94a3b8');

      // Threshold horizontal line
      g.append('line')
        .attr('x1', 0)
        .attr('x2', iW)
        .attr('y1', ys(threshold))
        .attr('y2', ys(threshold))
        .attr('stroke', '#a855f7')
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', '5,4');

      // Decision boundary vertical line where sigmoid(w1*x + b) = threshold
      if (Math.abs(w1) > 0.05) {
        const logit = Math.log(threshold / (1 - threshold));
        const xBound = (logit - bias) / w1;
        if (xBound >= -4 && xBound <= 4) {
          g.append('line')
            .attr('x1', xs(xBound))
            .attr('x2', xs(xBound))
            .attr('y1', 0)
            .attr('y2', iH)
            .attr('stroke', '#f59e0b')
            .attr('stroke-width', 1.5)
            .attr('stroke-dasharray', '4,4');
        }
      }

      // Sigmoid curve
      const curvePts: [number, number][] = d3.range(-4, 4.05, 0.08).map((x) => [
        xs(x),
        ys(sigmoid(w1 * x + bias)),
      ]);
      const lineGen = d3.line<[number, number]>();
      g.append('path')
        .datum(curvePts)
        .attr('fill', 'none')
        .attr('stroke', '#10b981')
        .attr('stroke-width', 3)
        .attr('d', lineGen);

      // Data points
      const pts = DATA_1D[preset];
      g.selectAll('circle.pt')
        .data(pts)
        .enter()
        .append('circle')
        .attr('cx', (d) => xs(d.x))
        .attr('cy', (d) => ys(d.y))
        .attr('r', 6)
        .attr('fill', (d) => (d.y === 1 ? '#f43f5e' : '#38bdf8'))
        .attr('stroke', '#0f172a')
        .attr('stroke-width', 1.5);
    } else {
      const xs = d3.scaleLinear().domain([-3.5, 3.5]).range([0, iW]);
      const ys = d3.scaleLinear().domain([-3.5, 3.5]).range([iH, 0]);

      // Probability heatmap cells
      const gridN = 28;
      const step = 7 / gridN;
      const cellW = iW / gridN + 0.5;
      const cellH = iH / gridN + 0.5;
      const colorScale = d3.interpolateRdBu;

      for (let i = 0; i < gridN; i++) {
        for (let j = 0; j < gridN; j++) {
          const x1 = -3.5 + (i + 0.5) * step;
          const x2 = -3.5 + (j + 0.5) * step;
          const p = sigmoid(w1 * x1 + w2 * x2 + bias);
          g.append('rect')
            .attr('x', xs(-3.5 + i * step))
            .attr('y', ys(-3.5 + (j + 1) * step))
            .attr('width', cellW)
            .attr('height', cellH)
            .attr('fill', colorScale(1 - p))
            .attr('opacity', 0.28);
        }
      }

      // Axes
      g.append('g')
        .attr('transform', `translate(0,${ys(0)})`)
        .call(d3.axisBottom(xs).ticks(6))
        .attr('color', '#94a3b8');

      g.append('g')
        .attr('transform', `translate(${xs(0)},0)`)
        .call(d3.axisLeft(ys).ticks(6))
        .attr('color', '#94a3b8');

      // Decision boundary line: w1*x1 + w2*x2 + b = logit(threshold)
      const logit = Math.log(threshold / (1 - threshold));
      const target = logit - bias;
      if (Math.abs(w2) > 0.05) {
        const yAtLeft = (target - w1 * -3.5) / w2;
        const yAtRight = (target - w1 * 3.5) / w2;
        g.append('line')
          .attr('x1', xs(-3.5))
          .attr('y1', ys(yAtLeft))
          .attr('x2', xs(3.5))
          .attr('y2', ys(yAtRight))
          .attr('stroke', '#f8fafc')
          .attr('stroke-width', 2.5)
          .attr('stroke-dasharray', '6,4');
      } else if (Math.abs(w1) > 0.05) {
        const xVal = target / w1;
        g.append('line')
          .attr('x1', xs(xVal))
          .attr('y1', 0)
          .attr('x2', xs(xVal))
          .attr('y2', iH)
          .attr('stroke', '#f8fafc')
          .attr('stroke-width', 2.5)
          .attr('stroke-dasharray', '6,4');
      }

      // 2D Points
      const pts = DATA_2D[preset];
      g.selectAll('circle.pt2d')
        .data(pts)
        .enter()
        .append('circle')
        .attr('cx', (d) => xs(d.x1))
        .attr('cy', (d) => ys(d.x2))
        .attr('r', 6.5)
        .attr('fill', (d) => (d.y === 1 ? '#f43f5e' : '#38bdf8'))
        .attr('stroke', '#0f172a')
        .attr('stroke-width', 1.5);
    }
  }, [dimensions, mode, preset, w1, w2, bias, threshold]);

  return (
    <FigureBox title="Interactive Logistic Regression Explorer">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setMode('1d')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              mode === '1d'
                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                : 'bg-zinc-900/50 border-zinc-700 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            1D Sigmoid Curve
          </button>
          <button
            type="button"
            onClick={() => setMode('2d')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              mode === '2d'
                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                : 'bg-zinc-900/50 border-zinc-700 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            2D Decision Boundary
          </button>
        </div>

        <div className="flex gap-1.5">
          {(['default', 'separable', 'overlapping'] as PresetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={`px-2.5 py-1 text-xs rounded-md border capitalize transition-colors ${
                preset === key
                  ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                  : 'bg-zinc-900/50 border-zinc-700 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <div ref={containerRef} className="w-full overflow-hidden rounded-lg bg-zinc-950/60 border border-zinc-800/80">
        <svg ref={svgRef} width={dimensions.width} height={dimensions.height} className="block" />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-lg bg-zinc-900/60 border border-zinc-800 px-3 py-2">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400">Log-Loss (BCE)</div>
          <div className="text-base font-mono font-semibold text-amber-400">{stats.loss.toFixed(3)}</div>
        </div>
        <div className="rounded-lg bg-zinc-900/60 border border-zinc-800 px-3 py-2">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400">Accuracy</div>
          <div className="text-base font-mono font-semibold text-emerald-400">{stats.accuracy.toFixed(0)}%</div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Slider label={mode === '1d' ? 'Weight (w)' : 'Weight (w₁)'} value={w1} min={-4} max={4} step={0.1} onChange={setW1} />
        {mode === '2d' && (
          <Slider label="Weight (w₂)" value={w2} min={-4} max={4} step={0.1} onChange={setW2} />
        )}
        <Slider label="Bias (b)" value={bias} min={-4} max={4} step={0.1} onChange={setBias} />
        <Slider label="Threshold (t)" value={threshold} min={0.1} max={0.9} step={0.05} onChange={setThreshold} />
      </div>
    </FigureBox>
  );
}
