'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Slider, Toggle } from '@/components/figures/FigureControls';

function gaussianPdf(x: number, mu: number, sigma: number): number {
  const s = Math.max(0.05, sigma);
  const z = (x - mu) / s;
  return (1 / (Math.sqrt(2 * Math.PI) * s)) * Math.exp(-0.5 * z * z);
}

interface PresetConfig {
  label: string;
  mu0: number;
  sigma0: number;
  mu1: number;
  sigma1: number;
  prior1: number;
  testX: number;
}

const PRESETS: PresetConfig[] = [
  {
    label: 'Textbook (Pass vs Fail)',
    mu0: 3.0,
    sigma0: 1.0,
    mu1: 7.0,
    sigma1: 1.0,
    prior1: 0.5,
    testX: 6.0,
  },
  {
    label: 'Overlapping Classes',
    mu0: 4.2,
    sigma0: 1.3,
    mu1: 5.8,
    sigma1: 1.3,
    prior1: 0.5,
    testX: 5.0,
  },
  {
    label: 'Imbalanced Prior (15%)',
    mu0: 3.5,
    sigma0: 1.0,
    mu1: 6.5,
    sigma1: 1.0,
    prior1: 0.15,
    testX: 5.4,
  },
  {
    label: 'Different Variances',
    mu0: 5.0,
    sigma0: 0.65,
    mu1: 5.0,
    sigma1: 1.85,
    prior1: 0.5,
    testX: 6.2,
  },
];

export function NaiveBayesFigure() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 620, height: 340 });

  // Class 0 = Fail, Class 1 = Pass
  const [mu0, setMu0] = useState<number>(3.0);
  const [sigma0, setSigma0] = useState<number>(1.0);
  const [mu1, setMu1] = useState<number>(7.0);
  const [sigma1, setSigma1] = useState<number>(1.0);
  const [prior1, setPrior1] = useState<number>(0.5);
  const [testX, setTestX] = useState<number>(6.0);

  const [weightByPrior, setWeightByPrior] = useState<boolean>(true);
  const [showBoundary, setShowBoundary] = useState<boolean>(true);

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

  const prior0 = 1 - prior1;

  // Compute live posteriors, log-scores, and decision boundaries
  const stats = useMemo(() => {
    const l0 = gaussianPdf(testX, mu0, sigma0);
    const l1 = gaussianPdf(testX, mu1, sigma1);
    const score0 = prior0 * l0;
    const score1 = prior1 * l1;
    const denom = score0 + score1;
    const post1 = denom > 1e-18 ? score1 / denom : prior1;
    const post0 = 1 - post1;

    const logScore0 = Math.log(Math.max(1e-12, prior0)) + Math.log(Math.max(1e-12, l0));
    const logScore1 = Math.log(Math.max(1e-12, prior1)) + Math.log(Math.max(1e-12, l1));

    // Find numerical sign-change boundaries in [0, 10]
    const boundaries: number[] = [];
    const step = 0.02;
    let prevDiff =
      prior1 * gaussianPdf(0, mu1, sigma1) - prior0 * gaussianPdf(0, mu0, sigma0);
    for (let x = step; x <= 10.0001; x += step) {
      const diff =
        prior1 * gaussianPdf(x, mu1, sigma1) - prior0 * gaussianPdf(x, mu0, sigma0);
      if ((prevDiff <= 0 && diff > 0) || (prevDiff >= 0 && diff < 0)) {
        boundaries.push(Number((x - step / 2).toFixed(2)));
      }
      prevDiff = diff;
    }

    return {
      l0,
      l1,
      score0,
      score1,
      post0,
      post1,
      logScore0,
      logScore1,
      predicted: post1 >= 0.5 ? 'Pass' : 'Fail',
      boundaries,
    };
  }, [testX, mu0, sigma0, mu1, sigma1, prior0, prior1]);

  // Render D3 graphic
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const { width, height } = dimensions;

    const isMobile = width < 500;
    const margin = isMobile
      ? { top: 18, right: 16, bottom: 32, left: 36 }
      : { top: 22, right: 24, bottom: 36, left: 46 };

    const iW = width - margin.left - margin.right;
    const iH = height - margin.top - margin.bottom;

    const xs = d3.scaleLinear().domain([0, 10]).range([0, iW]);

    const xSamples = d3.range(0, 10.05, 0.05);
    const curve0 = xSamples.map((x) => ({
      x,
      y: (weightByPrior ? prior0 : 1) * gaussianPdf(x, mu0, sigma0),
    }));
    const curve1 = xSamples.map((x) => ({
      x,
      y: (weightByPrior ? prior1 : 1) * gaussianPdf(x, mu1, sigma1),
    }));

    const maxY = Math.max(
      0.25,
      d3.max(curve0, (d) => d.y) ?? 0.4,
      d3.max(curve1, (d) => d.y) ?? 0.4
    );
    const ys = d3.scaleLinear().domain([0, maxY * 1.15]).range([iH, 0]);

    svg.selectAll('*').remove();
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // 1. Background grid
    const gridX = g
      .append('g')
      .call(d3.axisBottom(xs).ticks(10).tickSize(-iH).tickFormat(() => ''))
      .attr('transform', `translate(0,${iH})`);
    gridX.selectAll('line').attr('stroke', '#f1f5f9');
    gridX.select('.domain').remove();

    const gridY = g
      .append('g')
      .call(d3.axisLeft(ys).ticks(5).tickSize(-iW).tickFormat(() => ''));
    gridY.selectAll('line').attr('stroke', '#f1f5f9');
    gridY.select('.domain').remove();

    // 2. Decision regions along x-axis
    if (showBoundary) {
      const regionStep = 0.1;
      const regions = d3.range(0, 10, regionStep);
      g.selectAll('.decision-strip')
        .data(regions)
        .enter()
        .append('rect')
        .attr('x', (d) => xs(d))
        .attr('y', 0)
        .attr('width', xs(regionStep) - xs(0) + 0.5)
        .attr('height', iH)
        .attr('fill', (d) => {
          const mid = d + regionStep / 2;
          const s1 = prior1 * gaussianPdf(mid, mu1, sigma1);
          const s0 = prior0 * gaussianPdf(mid, mu0, sigma0);
          return s1 >= s0 ? 'rgba(16, 185, 129, 0.07)' : 'rgba(244, 63, 94, 0.07)';
        });
    }

    // 3. Axes
    g.append('g')
      .attr('transform', `translate(0,${iH})`)
      .call(d3.axisBottom(xs).ticks(isMobile ? 5 : 10).tickSize(4))
      .attr('color', '#94a3b8')
      .attr('font-size', isMobile ? 9 : 10);

    g.append('g')
      .call(d3.axisLeft(ys).ticks(5).tickSize(4))
      .attr('color', '#94a3b8')
      .attr('font-size', isMobile ? 9 : 10);

    g.append('text')
      .attr('x', iW)
      .attr('y', iH + 26)
      .attr('fill', '#64748b')
      .attr('font-size', 10)
      .attr('font-weight', 600)
      .attr('text-anchor', 'end')
      .text('Study Hours (x)');

    g.append('text')
      .attr('x', 6)
      .attr('y', 10)
      .attr('fill', '#64748b')
      .attr('font-size', 10)
      .attr('font-weight', 600)
      .text(weightByPrior ? 'Prior × Likelihood: P(Cₖ)p(x | Cₖ)' : 'Likelihood Density: p(x | Cₖ)');

    // 4. Area + Line generators
    const areaGen = d3
      .area<{ x: number; y: number }>()
      .x((d) => xs(d.x))
      .y0(iH)
      .y1((d) => ys(d.y))
      .curve(d3.curveMonotoneX);

    const lineGen = d3
      .line<{ x: number; y: number }>()
      .x((d) => xs(d.x))
      .y((d) => ys(d.y))
      .curve(d3.curveMonotoneX);

    // Fail curve (Class 0, Rose)
    g.append('path')
      .datum(curve0)
      .attr('d', areaGen)
      .attr('fill', 'rgba(244, 63, 94, 0.14)');
    g.append('path')
      .datum(curve0)
      .attr('d', lineGen)
      .attr('fill', 'none')
      .attr('stroke', '#f43f5e')
      .attr('stroke-width', 2.5);

    // Pass curve (Class 1, Emerald)
    g.append('path')
      .datum(curve1)
      .attr('d', areaGen)
      .attr('fill', 'rgba(16, 185, 129, 0.14)');
    g.append('path')
      .datum(curve1)
      .attr('d', lineGen)
      .attr('fill', 'none')
      .attr('stroke', '#10b981')
      .attr('stroke-width', 2.5);

    // 5. Decision Boundary lines
    if (showBoundary) {
      stats.boundaries.forEach((bx) => {
        g.append('line')
          .attr('x1', xs(bx))
          .attr('x2', xs(bx))
          .attr('y1', 0)
          .attr('y2', iH)
          .attr('stroke', '#475569')
          .attr('stroke-width', 1.5)
          .attr('stroke-dasharray', '5 4');

        g.append('text')
          .attr('x', xs(bx))
          .attr('y', -5)
          .attr('text-anchor', 'middle')
          .attr('fill', '#475569')
          .attr('font-size', 9.5)
          .attr('font-weight', 700)
          .text(`Boundary x=${bx.toFixed(2)}`);
      });
    }

    // 6. Test Point Probe (x*)
    const yVal0 = (weightByPrior ? prior0 : 1) * stats.l0;
    const yVal1 = (weightByPrior ? prior1 : 1) * stats.l1;

    g.append('line')
      .attr('x1', xs(testX))
      .attr('x2', xs(testX))
      .attr('y1', 0)
      .attr('y2', iH)
      .attr('stroke', '#2563eb')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '3 3');

    // Intersection dots on curves
    g.append('circle')
      .attr('cx', xs(testX))
      .attr('cy', ys(yVal0))
      .attr('r', 5)
      .attr('fill', '#f43f5e')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5);

    g.append('circle')
      .attr('cx', xs(testX))
      .attr('cy', ys(yVal1))
      .attr('r', 5)
      .attr('fill', '#10b981')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5);

    // Draggable handle on x-axis
    const handle = g
      .append('g')
      .attr('transform', `translate(${xs(testX)}, ${iH})`)
      .style('cursor', 'ew-resize');

    handle
      .append('circle')
      .attr('r', 8)
      .attr('fill', '#2563eb')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2);

    handle
      .append('text')
      .attr('y', -13)
      .attr('text-anchor', 'middle')
      .attr('fill', '#1d4ed8')
      .attr('font-size', 10)
      .attr('font-weight', 700)
      .text(`x*=${testX.toFixed(1)}`);

    const drag = d3.drag<SVGGElement, unknown>().on('drag', (event) => {
      const clampedX = Math.max(0, Math.min(10, xs.invert(event.x)));
      setTestX(Math.round(clampedX * 10) / 10);
    });
    handle.call(drag);

    // 7. Compact legend
    const legend = g.append('g').attr('transform', `translate(${iW - 115}, 8)`);
    legend
      .append('rect')
      .attr('width', 112)
      .attr('height', 40)
      .attr('rx', 6)
      .attr('fill', 'rgba(255,255,255,0.88)')
      .attr('stroke', '#e2e8f0');

    legend.append('circle').attr('cx', 12).attr('cy', 13).attr('r', 4).attr('fill', '#f43f5e');
    legend
      .append('text')
      .attr('x', 22)
      .attr('y', 16)
      .attr('font-size', 10)
      .attr('fill', '#334155')
      .attr('font-weight', 600)
      .text(`Fail (P=${prior0.toFixed(2)})`);

    legend.append('circle').attr('cx', 12).attr('cy', 29).attr('r', 4).attr('fill', '#10b981');
    legend
      .append('text')
      .attr('x', 22)
      .attr('y', 32)
      .attr('font-size', 10)
      .attr('fill', '#334155')
      .attr('font-weight', 600)
      .text(`Pass (P=${prior1.toFixed(2)})`);
  }, [dimensions, mu0, sigma0, mu1, sigma1, prior0, prior1, testX, weightByPrior, showBoundary, stats]);

  const applyPreset = (p: PresetConfig) => {
    setMu0(p.mu0);
    setSigma0(p.sigma0);
    setMu1(p.mu1);
    setSigma1(p.sigma1);
    setPrior1(p.prior1);
    setTestX(p.testX);
  };

  return (
    <FigureBox
      title="Interactive Gaussian Naive Bayes Classifier"
      caption="Drag the blue x* handle along the horizontal axis or adjust the class prior, mean, and standard deviation to watch how Naive Bayes combines likelihoods and priors to classify a new observation."
      controls={
        <div className="flex flex-col gap-3 w-full">
          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Slider
              label="Test Point x*"
              value={testX}
              min={0}
              max={10}
              step={0.1}
              formatValue={(v) => v.toFixed(1)}
              onChange={setTestX}
            />
            <Slider
              label="Prior P(Pass)"
              value={prior1}
              min={0.05}
              max={0.95}
              step={0.05}
              formatValue={(v) => v.toFixed(2)}
              onChange={setPrior1}
            />
            <Slider
              label="Pass Mean μ₁"
              value={mu1}
              min={3.0}
              max={9.0}
              step={0.1}
              formatValue={(v) => v.toFixed(1)}
              onChange={setMu1}
            />
            <Slider
              label="Pass Std σ₁"
              value={sigma1}
              min={0.4}
              max={2.5}
              step={0.05}
              formatValue={(v) => v.toFixed(2)}
              onChange={setSigma1}
            />
          </div>

          {/* Presets, Toggles & Reset */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-slate-200/80">
            <div className="grid grid-cols-2 sm:flex sm:items-center sm:flex-wrap gap-1.5 w-full sm:w-auto">
              <span className="hidden sm:inline text-[11px] font-semibold text-slate-500 uppercase tracking-wider mr-1">
                Presets:
              </span>
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => applyPreset(p)}
                  className="px-2.5 py-1.5 sm:py-1 text-[11px] font-medium rounded-lg border border-slate-300 bg-white hover:bg-brand-50 hover:border-brand-400 text-slate-700 transition-colors active:scale-95 text-center truncate"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Toggle label="Weight by Prior" value={weightByPrior} onChange={setWeightByPrior} />
              <Toggle label="Decision Boundary" value={showBoundary} onChange={setShowBoundary} />
              <button
                onClick={() => {
                  applyPreset(PRESETS[0]);
                  setWeightByPrior(true);
                  setShowBoundary(true);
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
              <span className="text-slate-400 text-xs">Prediction:</span>
              <span
                className={`font-bold text-xs ${
                  stats.predicted === 'Pass' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {stats.predicted}
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">P(Pass | x*):</span>
              <span className="text-emerald-400 font-bold tabular-nums text-xs">
                {(stats.post1 * 100).toFixed(1)}%
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">ln Score(Pass):</span>
              <span className="text-emerald-300 font-bold tabular-nums text-xs">
                {stats.logScore1.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">ln Score(Fail):</span>
              <span className="text-rose-300 font-bold tabular-nums text-xs">
                {stats.logScore0.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div ref={containerRef} className="relative w-full select-none touch-none">
        <div className="absolute top-2 left-2 pointer-events-none px-2 py-0.5 rounded-md bg-slate-900/70 backdrop-blur text-[10px] text-slate-200 font-medium">
          👆 Drag blue x* handle or use sliders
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
