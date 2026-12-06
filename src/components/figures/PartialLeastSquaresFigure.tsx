'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Slider, Toggle } from '@/components/figures/FigureControls';

interface PLSPoint {
  id: number;
  x1: number;
  x2: number;
  y: number;
}

// Preset 1: Exact centered dataset from pls.tex Examples 4-6
const PRESET_NOTES: PLSPoint[] = [
  { id: 1, x1: -1.0, x2: -1.0, y: -1.0 },
  { id: 2, x1: 0.0, x2: 1.0, y: 0.0 },
  { id: 3, x1: 1.0, x2: 0.0, y: 1.0 },
];

// Preset 2: High variance in x1, but target y depends on low-variance x2
const PRESET_LOW_VAR_TARGET: PLSPoint[] = [
  { id: 1, x1: -2.2, x2: -0.7, y: -1.8 },
  { id: 2, x1: -1.5, x2: 0.8, y: 1.9 },
  { id: 3, x1: -0.5, x2: -0.6, y: -1.5 },
  { id: 4, x1: 0.4, x2: 0.7, y: 1.6 },
  { id: 5, x1: 1.4, x2: -0.8, y: -1.9 },
  { id: 6, x1: 2.4, x2: 0.6, y: 1.7 },
];

// Preset 3: Strongly collinear features (x1 ≈ x2)
const PRESET_COLLINEAR: PLSPoint[] = [
  { id: 1, x1: -2.0, x2: -1.85, y: -2.1 },
  { id: 2, x1: -1.2, x2: -1.3, y: -1.1 },
  { id: 3, x1: -0.4, x2: -0.3, y: -0.5 },
  { id: 4, x1: 0.5, x2: 0.45, y: 0.6 },
  { id: 5, x1: 1.3, x2: 1.25, y: 1.2 },
  { id: 6, x1: 1.8, x2: 1.75, y: 1.9 },
];

// Preset 4: PCA and PLS aligned along main variance direction
const PRESET_ALIGNED: PLSPoint[] = [
  { id: 1, x1: -2.0, x2: -1.2, y: -2.2 },
  { id: 2, x1: -1.1, x2: -0.5, y: -1.1 },
  { id: 3, x1: -0.3, x2: 0.2, y: -0.2 },
  { id: 4, x1: 0.4, x2: 0.1, y: 0.4 },
  { id: 5, x1: 1.2, x2: 0.6, y: 1.3 },
  { id: 6, x1: 1.8, x2: 0.8, y: 1.8 },
];

function computeAngleDeg(vx: number, vy: number): number {
  let deg = (Math.atan2(vy, vx) * 180) / Math.PI;
  if (deg < 0) deg += 180;
  if (deg >= 180) deg -= 180;
  return Math.round(deg);
}

export function PartialLeastSquaresFigure() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 620, height: 360 });

  const [points, setPoints] = useState<PLSPoint[]>(PRESET_NOTES);
  // Default angle = 27 deg ≈ atan2(1, 2) = 26.57 deg (PLS direction for PRESET_NOTES)
  const [angleDeg, setAngleDeg] = useState<number>(27);
  const [showPCA, setShowPCA] = useState<boolean>(true);
  const [showProjections, setShowProjections] = useState<boolean>(true);
  const [showDeflated, setShowDeflated] = useState<boolean>(false);

  // Responsive container observer
  useEffect(() => {
    if (!containerRef.current) return;

    const updateSize = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      const width = rect?.width ?? 620;
      const height = width < 480 ? 310 : Math.round(Math.min(390, Math.max(290, width * 0.58)));
      setDimensions({ width, height });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Compute centered data, PCA direction, PLS direction, and probe metrics
  const analysis = useMemo(() => {
    const n = points.length;
    if (n < 2) {
      return {
        centered: points.map((p) => ({ ...p, cx1: p.x1, cx2: p.x2, cy: p.y })),
        pPCA: { x: 1, y: 0, angle: 0 },
        pPLS: { x: 1, y: 0, angle: 0 },
        probe: { x: 1, y: 0 },
        variance: 0,
        corrSq: 0,
        plsObj: 0,
        deflated: points.map((p) => ({ id: p.id, dx1: 0, dx2: 0, y: p.y })),
      };
    }

    const meanX1 = d3.mean(points, (p) => p.x1) ?? 0;
    const meanX2 = d3.mean(points, (p) => p.x2) ?? 0;
    const meanY = d3.mean(points, (p) => p.y) ?? 0;

    const centered = points.map((p) => ({
      ...p,
      cx1: p.x1 - meanX1,
      cx2: p.x2 - meanX2,
      cy: p.y - meanY,
    }));

    // Sample covariance entries
    let s11 = 0;
    let s22 = 0;
    let s12 = 0;
    let xy1 = 0;
    let xy2 = 0;
    let syy = 0;

    for (const p of centered) {
      s11 += p.cx1 * p.cx1;
      s22 += p.cx2 * p.cx2;
      s12 += p.cx1 * p.cx2;
      xy1 += p.cx1 * p.cy;
      xy2 += p.cx2 * p.cy;
      syy += p.cy * p.cy;
    }

    // First PCA eigenvector of 2x2 symmetric matrix
    const diff = s11 - s22;
    const disc = Math.sqrt(diff * diff + 4 * s12 * s12);
    const lambda1 = (s11 + s22 + disc) / 2;
    let pcaX = 1;
    let pcaY = 0;
    if (Math.abs(s12) > 1e-8) {
      pcaX = lambda1 - s22;
      pcaY = s12;
    } else if (s22 > s11) {
      pcaX = 0;
      pcaY = 1;
    }
    const pcaNorm = Math.hypot(pcaX, pcaY) || 1;
    pcaX /= pcaNorm;
    pcaY /= pcaNorm;
    if (pcaY < 0 || (Math.abs(pcaY) < 1e-8 && pcaX < 0)) {
      pcaX = -pcaX;
      pcaY = -pcaY;
    }

    // First single-target PLS loading: p_PLS = X^T y / ||X^T y||
    const plsNorm = Math.hypot(xy1, xy2);
    let plsX = plsNorm > 1e-8 ? xy1 / plsNorm : 1;
    let plsY = plsNorm > 1e-8 ? xy2 / plsNorm : 0;
    if (plsY < 0 || (Math.abs(plsY) < 1e-8 && plsX < 0)) {
      plsX = -plsX;
      plsY = -plsY;
    }

    // Probe direction from slider
    const rad = (angleDeg * Math.PI) / 180;
    const px = Math.cos(rad);
    const py = Math.sin(rad);

    // Scores t = X p and PLS objective var(Xp) * corr(y, Xp)^2
    let stt = 0;
    let sty = 0;
    const deflated = centered.map((p) => {
      const t = p.cx1 * px + p.cx2 * py;
      stt += t * t;
      sty += t * p.cy;
      return {
        id: p.id,
        dx1: p.cx1 - t * px,
        dx2: p.cx2 - t * py,
        y: p.cy,
      };
    });

    const variance = stt / (n - 1);
    const corrSq = stt > 1e-8 && syy > 1e-8 ? (sty * sty) / (stt * syy) : 0;
    const plsObj = variance * corrSq;

    return {
      centered,
      pPCA: { x: pcaX, y: pcaY, angle: computeAngleDeg(pcaX, pcaY) },
      pPLS: { x: plsX, y: plsY, angle: computeAngleDeg(plsX, plsY) },
      probe: { x: px, y: py },
      variance,
      corrSq,
      plsObj,
      deflated,
    };
  }, [points, angleDeg]);

  // Render D3 graphic
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const { width, height } = dimensions;

    const isMobile = width < 500;
    const margin = isMobile
      ? { top: 18, right: 20, bottom: 28, left: 32 }
      : { top: 22, right: 28, bottom: 32, left: 40 };

    const iW = width - margin.left - margin.right;
    const iH = height - margin.top - margin.bottom;

    const domain = [-3, 3];
    const xs = d3.scaleLinear().domain(domain).range([0, iW]);
    const ys = d3.scaleLinear().domain(domain).range([iH, 0]);

    svg.selectAll('*').remove();

    // Arrowhead markers
    const defs = svg.append('defs');
    const addMarker = (id: string, color: string) => {
      defs
        .append('marker')
        .attr('id', id)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 8)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', color);
    };
    addMarker('arrow-pls', '#0d9488');
    addMarker('arrow-pca', '#64748b');
    addMarker('arrow-probe', '#2563eb');

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Grid lines
    const gridX = g
      .append('g')
      .call(d3.axisBottom(xs).ticks(6).tickSize(-iH).tickFormat(() => ''))
      .attr('transform', `translate(0,${iH})`);
    gridX.selectAll('line').attr('stroke', '#f1f5f9');
    gridX.select('.domain').remove();

    const gridY = g
      .append('g')
      .call(d3.axisLeft(ys).ticks(6).tickSize(-iW).tickFormat(() => ''));
    gridY.selectAll('line').attr('stroke', '#f1f5f9');
    gridY.select('.domain').remove();

    // Origin crosshairs
    g.append('line')
      .attr('x1', xs(-3))
      .attr('y1', ys(0))
      .attr('x2', xs(3))
      .attr('y2', ys(0))
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 1);

    g.append('line')
      .attr('x1', xs(0))
      .attr('y1', ys(-3))
      .attr('x2', xs(0))
      .attr('y2', ys(3))
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 1);

    // Axes
    g.append('g')
      .attr('transform', `translate(0,${iH})`)
      .call(d3.axisBottom(xs).ticks(6).tickSize(4))
      .attr('color', '#94a3b8')
      .attr('font-size', isMobile ? 9 : 10);

    g.append('g')
      .call(d3.axisLeft(ys).ticks(6).tickSize(4))
      .attr('color', '#94a3b8')
      .attr('font-size', isMobile ? 9 : 10);

    g.append('text')
      .attr('x', iW)
      .attr('y', iH - 6)
      .attr('fill', '#64748b')
      .attr('font-size', 10)
      .attr('font-weight', 600)
      .attr('text-anchor', 'end')
      .text('Feature x₁ (centered)');

    g.append('text')
      .attr('x', 6)
      .attr('y', 12)
      .attr('fill', '#64748b')
      .attr('font-size', 10)
      .attr('font-weight', 600)
      .text('Feature x₂ (centered)');

    const { pPCA, pPLS, probe, centered, deflated } = analysis;

    // Helper to draw a direction axis line across [-3, 3]
    const drawAxisLine = (dx: number, dy: number, color: string, dashed: boolean, opacity: number) => {
      const scale = 3.2;
      g.append('line')
        .attr('x1', xs(-dx * scale))
        .attr('y1', ys(-dy * scale))
        .attr('x2', xs(dx * scale))
        .attr('y2', ys(dy * scale))
        .attr('stroke', color)
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', dashed ? '5,4' : 'none')
        .attr('opacity', opacity);
    };

    // 1. PCA direction (optional)
    if (showPCA) {
      drawAxisLine(pPCA.x, pPCA.y, '#64748b', true, 0.55);
      g.append('line')
        .attr('x1', xs(0))
        .attr('y1', ys(0))
        .attr('x2', xs(pPCA.x * 1.8))
        .attr('y2', ys(pPCA.y * 1.8))
        .attr('stroke', '#64748b')
        .attr('stroke-width', 2.2)
        .attr('stroke-dasharray', '4,3')
        .attr('marker-end', 'url(#arrow-pca)');

      g.append('text')
        .attr('x', xs(pPCA.x * 1.95))
        .attr('y', ys(pPCA.y * 1.95) - 4)
        .attr('fill', '#475569')
        .attr('font-size', 10)
        .attr('font-weight', 700)
        .text('PCA');
    }

    // 2. Optimal PLS direction
    drawAxisLine(pPLS.x, pPLS.y, '#0d9488', false, 0.35);
    g.append('line')
      .attr('x1', xs(0))
      .attr('y1', ys(0))
      .attr('x2', xs(pPLS.x * 1.8))
      .attr('y2', ys(pPLS.y * 1.8))
      .attr('stroke', '#0d9488')
      .attr('stroke-width', 2.5)
      .attr('marker-end', 'url(#arrow-pls)');

    g.append('text')
      .attr('x', xs(pPLS.x * 1.95))
      .attr('y', ys(pPLS.y * 1.95) + 12)
      .attr('fill', '#0f766e')
      .attr('font-size', 10)
      .attr('font-weight', 700)
      .text('PLS');

    // 3. Active Probe Direction p(θ)
    drawAxisLine(probe.x, probe.y, '#2563eb', false, 0.55);
    g.append('line')
      .attr('x1', xs(0))
      .attr('y1', ys(0))
      .attr('x2', xs(probe.x * 1.5))
      .attr('y2', ys(probe.y * 1.5))
      .attr('stroke', '#2563eb')
      .attr('stroke-width', 2.8)
      .attr('marker-end', 'url(#arrow-probe)');

    // 4. Orthogonal Projections onto Probe Direction
    if (showProjections) {
      centered.forEach((p) => {
        const t = p.cx1 * probe.x + p.cx2 * probe.y;
        const projX = t * probe.x;
        const projY = t * probe.y;

        g.append('line')
          .attr('x1', xs(p.cx1))
          .attr('y1', ys(p.cx2))
          .attr('x2', xs(projX))
          .attr('y2', ys(projY))
          .attr('stroke', '#93c5fd')
          .attr('stroke-width', 1.2)
          .attr('stroke-dasharray', '3,3');

        g.append('circle')
          .attr('cx', xs(projX))
          .attr('cy', ys(projY))
          .attr('r', 3.5)
          .attr('fill', '#2563eb')
          .attr('opacity', 0.85);
      });
    }

    // 5. Deflated Residual Points X_new = X - t p^T
    if (showDeflated) {
      deflated.forEach((d) => {
        g.append('circle')
          .attr('cx', xs(d.dx1))
          .attr('cy', ys(d.dx2))
          .attr('r', 5)
          .attr('fill', 'none')
          .attr('stroke', '#f59e0b')
          .attr('stroke-width', 2);
      });
    }

    // Color scale for target y
    const maxAbsY = Math.max(1, d3.max(centered, (p) => Math.abs(p.cy)) ?? 1);
    const yColor = (cy: number) => {
      if (cy > 0.15 * maxAbsY) return '#ef4444';
      if (cy < -0.15 * maxAbsY) return '#3b82f6';
      return '#64748b';
    };

    // 6. Draggable Centered Data Points
    const drag = d3
      .drag<SVGCircleElement, (typeof centered)[number]>()
      .on('drag', function (event, d) {
        const newCx1 = Math.max(-2.8, Math.min(2.8, xs.invert(event.x)));
        const newCx2 = Math.max(-2.8, Math.min(2.8, ys.invert(event.y)));
        setPoints((prev) =>
          prev.map((pt) =>
            pt.id === d.id
              ? { ...pt, x1: Math.round(newCx1 * 100) / 100, x2: Math.round(newCx2 * 100) / 100 }
              : pt
          )
        );
      });

    const nodeGroup = g
      .selectAll('g.pls-point')
      .data(centered, (d: any) => d.id)
      .enter()
      .append('g')
      .attr('class', 'pls-point');

    nodeGroup
      .append('circle')
      .attr('cx', (d) => xs(d.cx1))
      .attr('cy', (d) => ys(d.cx2))
      .attr('r', 7)
      .attr('fill', (d) => yColor(d.cy))
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .style('cursor', 'grab')
      .call(drag as any);

    nodeGroup
      .append('text')
      .attr('x', (d) => xs(d.cx1) + 9)
      .attr('y', (d) => ys(d.cx2) - 6)
      .attr('fill', '#334155')
      .attr('font-size', 9.5)
      .attr('font-weight', 600)
      .attr('pointer-events', 'none')
      .text((d) => `y=${d.cy.toFixed(1)}`);
  }, [dimensions, analysis, showPCA, showProjections, showDeflated]);

  return (
    <FigureBox
      title="Interactive Lab: PCA vs. PLS Direction & Deflation"
      caption="Points are centered in (x₁, x₂) and colored by target y (red = positive, blue = negative). Drag points or rotate the blue probe direction p(θ) to compare var(Xp), corr(y, Xp)², and the PLS objective."
      controls={
        <div className="space-y-3">
          {/* Angle Slider */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <Slider
              label="Probe Direction Angle θ"
              value={angleDeg}
              min={0}
              max={179}
              step={1}
              unit="°"
              formatValue={(v) => `${Math.round(v)}`}
              onChange={setAngleDeg}
            />
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setAngleDeg(analysis.pPLS.angle)}
                className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-colors active:scale-95"
              >
                🎯 Snap to PLS ({analysis.pPLS.angle}°)
              </button>
              <button
                onClick={() => setAngleDeg(analysis.pPCA.angle)}
                className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-slate-600 hover:bg-slate-700 text-white transition-colors active:scale-95"
              >
                Snap to PCA ({analysis.pPCA.angle}°)
              </button>
            </div>
          </div>

          {/* Presets & Toggles */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
            <div className="grid grid-cols-2 sm:flex sm:items-center sm:flex-wrap gap-1.5">
              <span className="hidden sm:inline text-[11px] font-semibold text-slate-500 uppercase tracking-wider mr-1">
                Presets:
              </span>
              {[
                {
                  label: 'Notes Ex. 4–6',
                  onApply: () => {
                    setPoints(PRESET_NOTES);
                    setAngleDeg(27);
                  },
                },
                {
                  label: 'Low-Var Target',
                  onApply: () => {
                    setPoints(PRESET_LOW_VAR_TARGET);
                    setAngleDeg(84);
                  },
                },
                {
                  label: 'Collinear X',
                  onApply: () => {
                    setPoints(PRESET_COLLINEAR);
                    setAngleDeg(45);
                  },
                },
                {
                  label: 'PCA = PLS',
                  onApply: () => {
                    setPoints(PRESET_ALIGNED);
                    setAngleDeg(26);
                  },
                },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={p.onApply}
                  className="px-2.5 py-1.5 sm:py-1 text-[11px] font-medium rounded-lg border border-slate-300 bg-white hover:bg-brand-50 hover:border-brand-400 text-slate-700 transition-colors active:scale-95 text-center truncate"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <Toggle label="PCA" value={showPCA} onChange={setShowPCA} />
              <Toggle label="Projections" value={showProjections} onChange={setShowProjections} />
              <Toggle label="Deflate" value={showDeflated} onChange={setShowDeflated} />
              <button
                onClick={() => {
                  setPoints(PRESET_NOTES);
                  setAngleDeg(27);
                  setShowPCA(true);
                  setShowProjections(true);
                  setShowDeflated(false);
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
        <div className="bg-slate-900 border-t border-slate-800 px-3 py-2.5 text-xs font-mono select-none">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-blue-500/30">
              <span className="text-slate-400 text-xs">p(θ):</span>
              <span className="text-blue-400 font-bold tabular-nums text-xs">
                [{analysis.probe.x.toFixed(2)}, {analysis.probe.y.toFixed(2)}]
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">var(Xp):</span>
              <span className="text-slate-200 font-bold tabular-nums text-xs">
                {analysis.variance.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">corr²(y,Xp):</span>
              <span className="text-amber-400 font-bold tabular-nums text-xs">
                {analysis.corrSq.toFixed(3)}
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-teal-500/40">
              <span className="text-slate-400 text-xs">PLS Obj:</span>
              <span className="text-teal-400 font-bold tabular-nums text-xs">
                {analysis.plsObj.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div ref={containerRef} className="relative w-full select-none touch-none">
        <div className="absolute top-2 right-2 pointer-events-none px-2 py-0.5 rounded-md bg-slate-900/70 backdrop-blur text-[10px] text-slate-200 font-medium">
          👆 Drag points or rotate θ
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
