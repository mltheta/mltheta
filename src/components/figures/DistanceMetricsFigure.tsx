'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { Slider, Toggle } from '@/components/figures/FigureControls';
import {
  attachDragHandle,
  createIsotropicPlane,
  drawCartesianGrid,
  drawVectorArrow,
  drawVectorLabel,
  useFigureDimensions,
} from '@/components/figures/linearAlgebraCanvas';
import {
  angleDeg2,
  dot2,
  norm2,
  normP,
  snapClamp,
  type Vec2,
} from '@/components/figures/linearAlgebraMath';

/** Generates polygon coordinates of a 2D L_p contour centered at `center`. */
function buildCenteredLpContour(
  center: Vec2,
  radius: number,
  p: number,
  samples = 120
): [number, number][] {
  if (radius <= 1e-6) return [[center.x, center.y]];
  if (!Number.isFinite(p) || p >= 50) {
    return [
      [center.x + radius, center.y + radius],
      [center.x - radius, center.y + radius],
      [center.x - radius, center.y - radius],
      [center.x + radius, center.y - radius],
      [center.x + radius, center.y + radius],
    ];
  }
  const pts: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const theta = (2 * Math.PI * i) / samples;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    const x = center.x + Math.sign(ct) * Math.pow(Math.abs(ct), 2 / p) * radius;
    const y = center.y + Math.sign(st) * Math.pow(Math.abs(st), 2 / p) * radius;
    pts.push([x, y]);
  }
  return pts;
}

/** Generates a Mahalanobis equidistant ellipse of radius `r` centered at `center`. */
function buildMahalanobisContour(
  center: Vec2,
  radius: number,
  sigmaX: number,
  sigmaY: number,
  rho: number,
  samples = 120
): [number, number][] {
  if (radius <= 1e-6) return [[center.x, center.y]];
  const sqrtTerm = Math.sqrt(Math.max(1e-4, 1 - rho * rho));
  const pts: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const phi = (2 * Math.PI * i) / samples;
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    const dx = radius * sigmaX * c;
    const dy = radius * sigmaY * (rho * c + sqrtTerm * s);
    pts.push([center.x + dx, center.y + dy]);
  }
  return pts;
}

/**
 * Interactive Distance Metrics Explorer:
 * Compares Euclidean (L2), Manhattan (L1), Chebyshev (L∞), Cosine Distance, and Mahalanobis Distance
 * between two draggable points a and b.
 */
export function DistanceMetricsFigure() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dimensions = useFigureDimensions(containerRef, { mobileHeight: 330, maxHeight: 400 });

  const [pointA, setPointA] = useState<Vec2>({ x: 0.0, y: 0.0 });
  const [pointB, setPointB] = useState<Vec2>({ x: 3.0, y: 4.0 });
  const [pValue, setPValue] = useState<number>(2);
  const [sigmaX, setSigmaX] = useState<number>(1.0);
  const [rho, setRho] = useState<number>(0.0);

  const [showL1Path, setShowL1Path] = useState<boolean>(true);
  const [showL2Path, setShowL2Path] = useState<boolean>(true);
  const [showLpContour, setShowLpContour] = useState<boolean>(false);
  const [showCosine, setShowCosine] = useState<boolean>(false);
  const [showMahalanobis, setShowMahalanobis] = useState<boolean>(false);

  const metrics = useMemo(() => {
    const diff: Vec2 = { x: pointB.x - pointA.x, y: pointB.y - pointA.y };
    const d1 = normP(diff, 1);
    const d2 = normP(diff, 2);
    const dInf = normP(diff, Infinity);
    const dp = normP(diff, pValue);

    const na = norm2(pointA);
    const nb = norm2(pointB);
    const cosSim =
      na > 1e-6 && nb > 1e-6
        ? Math.max(-1, Math.min(1, dot2(pointA, pointB) / (na * nb)))
        : null;
    const dCos = cosSim !== null ? 1 - cosSim : null;
    const thetaDeg = cosSim !== null ? angleDeg2(pointA, pointB) : null;

    const sigmaY = 1.0;
    const zx = diff.x / sigmaX;
    const zy = diff.y / sigmaY;
    const denom = Math.max(1e-4, 1 - rho * rho);
    const dMahal = Math.sqrt(Math.max(0, (zx * zx - 2 * rho * zx * zy + zy * zy) / denom));

    return { diff, d1, d2, dInf, dp, cosSim, dCos, thetaDeg, dMahal };
  }, [pointA, pointB, pValue, sigmaX, rho]);

  useEffect(() => {
    if (!svgRef.current) return;
    const plane = createIsotropicPlane(
      svgRef.current,
      dimensions.width,
      dimensions.height,
      4.8,
      'distance-metrics-clip'
    );
    drawCartesianGrid(plane, { ticks: [-4, -2, 2, 4] });
    const { g, clippedG, xs, ys, isMobile } = plane;

    const lineGen = d3
      .line<[number, number]>()
      .x((d) => xs(d[0]))
      .y((d) => ys(d[1]));

    // 1. Optional L_p equidistant ball around pointA passing through pointB
    if (showLpContour && metrics.dp > 0.05) {
      clippedG
        .append('path')
        .datum(buildCenteredLpContour(pointA, metrics.dp, pValue))
        .attr('d', lineGen)
        .attr('fill', '#10b981')
        .attr('fill-opacity', 0.07)
        .attr('stroke', '#059669')
        .attr('stroke-width', 1.8)
        .attr('stroke-dasharray', '4 3');
    }

    // 2. Optional Mahalanobis equidistant ellipse centered at pointA passing through pointB
    if (showMahalanobis && metrics.dMahal > 0.05) {
      clippedG
        .append('path')
        .datum(buildMahalanobisContour(pointA, metrics.dMahal, sigmaX, 1.0, rho))
        .attr('d', lineGen)
        .attr('fill', '#7c3aed')
        .attr('fill-opacity', 0.08)
        .attr('stroke', '#7c3aed')
        .attr('stroke-width', 2);
    }

    // 3. Optional Cosine rays from origin + angle arc
    if (showCosine) {
      if (norm2(pointA) > 0.1) {
        drawVectorArrow(g, xs(0), ys(0), xs(pointA.x), ys(pointA.y), '#2563eb', {
          strokeWidth: 2,
          dashed: true,
          opacity: 0.65,
          isMobile,
        });
      }
      if (norm2(pointB) > 0.1) {
        drawVectorArrow(g, xs(0), ys(0), xs(pointB.x), ys(pointB.y), '#059669', {
          strokeWidth: 2,
          dashed: true,
          opacity: 0.65,
          isMobile,
        });
      }
      if (metrics.thetaDeg !== null && metrics.thetaDeg > 1) {
        const angA = Math.atan2(pointA.y, pointA.x);
        const angB = Math.atan2(pointB.y, pointB.x);
        let diffAng = angB - angA;
        while (diffAng > Math.PI) diffAng -= 2 * Math.PI;
        while (diffAng < -Math.PI) diffAng += 2 * Math.PI;

        const arcR = Math.min(norm2(pointA), norm2(pointB), 1.4) * plane.pixelsPerUnit;
        if (arcR > 12) {
          const steps = 24;
          const arcPts: [number, number][] = [[xs(0), ys(0)]];
          for (let i = 0; i <= steps; i++) {
            const t = angA + (diffAng * i) / steps;
            arcPts.push([xs(0) + arcR * Math.cos(t), ys(0) - arcR * Math.sin(t)]);
          }
          arcPts.push([xs(0), ys(0)]);
          g.append('path')
            .datum(arcPts)
            .attr('d', d3.line())
            .attr('fill', '#ec4899')
            .attr('fill-opacity', 0.16)
            .attr('stroke', '#db2777')
            .attr('stroke-width', 1.4);

          const midAng = angA + diffAng * 0.5;
          drawVectorLabel(
            g,
            xs(0) + (arcR + 14) * Math.cos(midAng),
            ys(0) - (arcR + 14) * Math.sin(midAng),
            `θ=${metrics.thetaDeg.toFixed(0)}°`,
            '#be185d',
            { isMobile, anchor: 'middle', fontSize: 10 }
          );
        }
      }
    }

    // 4. L1 Rickshaw (Manhattan) path: a -> (bx, ay) -> b
    if (showL1Path) {
      g.append('path')
        .attr(
          'd',
          `M ${xs(pointA.x)},${ys(pointA.y)} L ${xs(pointB.x)},${ys(pointA.y)} L ${xs(pointB.x)},${ys(pointB.y)}`
        )
        .attr('fill', 'none')
        .attr('stroke', '#f97316')
        .attr('stroke-width', 2.6)
        .attr('stroke-dasharray', '6 4');

      if (Math.abs(metrics.diff.x) >= 0.7) {
        drawVectorLabel(
          g,
          xs((pointA.x + pointB.x) / 2),
          ys(pointA.y) + (metrics.diff.y >= 0 ? 15 : -8),
          `|Δx|=${Math.abs(metrics.diff.x).toFixed(1)}`,
          '#ea580c',
          { isMobile, anchor: 'middle', fontSize: 10 }
        );
      }
      if (Math.abs(metrics.diff.y) >= 0.7) {
        drawVectorLabel(
          g,
          xs(pointB.x) + (metrics.diff.x >= 0 ? 8 : -8),
          ys((pointA.y + pointB.y) / 2),
          `|Δy|=${Math.abs(metrics.diff.y).toFixed(1)}`,
          '#ea580c',
          { isMobile, anchor: metrics.diff.x >= 0 ? 'start' : 'end', fontSize: 10 }
        );
      }
    }

    // 5. L2 Bird-flight straight segment from a to b
    if (showL2Path) {
      g.append('line')
        .attr('x1', xs(pointA.x))
        .attr('y1', ys(pointA.y))
        .attr('x2', xs(pointB.x))
        .attr('y2', ys(pointB.y))
        .attr('stroke', '#2563eb')
        .attr('stroke-width', 2.8);

      if (metrics.d2 > 0.6) {
        drawVectorLabel(
          g,
          xs((pointA.x + pointB.x) / 2) - 6,
          ys((pointA.y + pointB.y) / 2) - 8,
          `d₂=${metrics.d2.toFixed(2)}`,
          '#1d4ed8',
          { isMobile, anchor: 'middle', fontSize: 10.5 }
        );
      }
    }

    // 6. Labels & draggable handles for a and b
    drawVectorLabel(
      g,
      xs(pointA.x) - 10,
      ys(pointA.y) - 10,
      `a (${pointA.x.toFixed(1)}, ${pointA.y.toFixed(1)})`,
      '#1d4ed8',
      { isMobile, anchor: pointA.x > 1 ? 'end' : 'start', fontSize: 10.5 }
    );
    drawVectorLabel(
      g,
      xs(pointB.x) + 10,
      ys(pointB.y) - 10,
      `b (${pointB.x.toFixed(1)}, ${pointB.y.toFixed(1)})`,
      '#047857',
      { isMobile, anchor: pointB.x > 1.5 ? 'end' : 'start', fontSize: 10.5 }
    );

    attachDragHandle(g, xs(pointA.x), ys(pointA.y), '#2563eb', {
      isMobile,
      onDrag: (px, py) =>
        setPointA({
          x: snapClamp(xs.invert(px), -4.5, 4.5, 0.25),
          y: snapClamp(ys.invert(py), -4.2, 4.2, 0.25),
        }),
    });

    attachDragHandle(g, xs(pointB.x), ys(pointB.y), '#059669', {
      isMobile,
      onDrag: (px, py) =>
        setPointB({
          x: snapClamp(xs.invert(px), -4.5, 4.5, 0.25),
          y: snapClamp(ys.invert(py), -4.2, 4.2, 0.25),
        }),
    });
  }, [
    pointA,
    pointB,
    pValue,
    sigmaX,
    rho,
    showL1Path,
    showL2Path,
    showLpContour,
    showCosine,
    showMahalanobis,
    metrics,
    dimensions,
  ]);

  return (
    <FigureBox
      title="Interactive Distance Rulers: L₁, L₂, L∞, Cosine & Mahalanobis"
      caption="Drag points a (blue) and b (green) to compare how different distance rulers measure the same pair of points. Toggle Cosine Angle or the Mahalanobis Ellipse to see direction-only similarity and covariance stretching."
      controls={
        <div className="flex flex-col gap-3 w-full">
          {/* View Toggles & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Toggle label="L₂ Bird" value={showL2Path} onChange={setShowL2Path} />
              <Toggle label="L₁ Rickshaw" value={showL1Path} onChange={setShowL1Path} />
              <Toggle label="Lₚ Contour" value={showLpContour} onChange={setShowLpContour} />
              <Toggle label="Cosine θ" value={showCosine} onChange={setShowCosine} />
              <Toggle label="Mahalanobis" value={showMahalanobis} onChange={setShowMahalanobis} />
            </div>
            <button
              onClick={() => {
                setPointA({ x: 0.0, y: 0.0 });
                setPointB({ x: 3.0, y: 4.0 });
                setPValue(2);
                setSigmaX(1.0);
                setRho(0.0);
                setShowL1Path(true);
                setShowL2Path(true);
                setShowLpContour(false);
                setShowCosine(false);
                setShowMahalanobis(false);
              }}
              className="preset-btn text-[11px] px-2.5 py-1 text-slate-600 dark:text-[#c9d1e6]"
            >
              ↺ Reset
            </button>
          </div>

          {/* Curated Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="control-label text-[10px] mr-1">Presets:</span>
            {[
              {
                label: 'Bird vs. Rickshaw (3,4)',
                onApply: () => {
                  setPointA({ x: 0, y: 0 });
                  setPointB({ x: 3, y: 4 });
                  setSigmaX(1.0);
                  setRho(0.0);
                  setShowL1Path(true);
                  setShowL2Path(true);
                  setShowCosine(false);
                  setShowMahalanobis(false);
                },
              },
              {
                label: 'Same Direction (Cos=0)',
                onApply: () => {
                  setPointA({ x: 1, y: 1 });
                  setPointB({ x: 3, y: 3 });
                  setSigmaX(1.0);
                  setRho(0.0);
                  setShowCosine(true);
                  setShowL2Path(true);
                  setShowL1Path(false);
                },
              },
              {
                label: 'Unit Scale Trap (σₓ=2.5)',
                onApply: () => {
                  setPointA({ x: -2, y: 0.5 });
                  setPointB({ x: 2, y: 1.5 });
                  setSigmaX(2.5);
                  setRho(0.0);
                  setShowMahalanobis(true);
                  setShowL2Path(true);
                  setShowCosine(false);
                },
              },
              {
                label: 'Correlated (ρ=0.75)',
                onApply: () => {
                  setPointA({ x: -1.5, y: -1.5 });
                  setPointB({ x: 1.5, y: 1.5 });
                  setSigmaX(1.5);
                  setRho(0.75);
                  setShowMahalanobis(true);
                  setShowLpContour(false);
                  setShowCosine(false);
                },
              },
            ].map((p) => (
              <button
                key={p.label}
                onClick={p.onApply}
                className="preset-btn text-[11px] px-2.5 py-1"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white/80 dark:bg-[#141926] p-2.5 rounded-xl border border-slate-200 dark:border-[#1f2433]">
            <Slider
              label="Minkowski p"
              value={pValue}
              min={1}
              max={8}
              step={0.1}
              formatValue={(v) => v.toFixed(1)}
              onChange={(val) => {
                setPValue(val);
                setShowLpContour(true);
              }}
            />
            <Slider
              label="Feature Scale σₓ"
              value={sigmaX}
              min={0.5}
              max={3.0}
              step={0.1}
              formatValue={(v) => v.toFixed(1)}
              onChange={(val) => {
                setSigmaX(val);
                setShowMahalanobis(true);
              }}
            />
            <Slider
              label="Correlation ρ"
              value={rho}
              min={-0.8}
              max={0.8}
              step={0.05}
              formatValue={(v) => v.toFixed(2)}
              onChange={(val) => {
                setRho(val);
                setShowMahalanobis(true);
              }}
            />
          </div>
        </div>
      }
      liveValues={
        <div className="bg-slate-900 border-t border-slate-800 px-3 py-2.5 rounded-b-xl text-xs font-mono select-none">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-blue-500/30">
              <span className="text-slate-400">d₂ (L₂):</span>
              <span className="text-blue-400 font-bold tabular-nums">{metrics.d2.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-orange-500/30">
              <span className="text-slate-400">d₁ (L₁):</span>
              <span className="text-orange-400 font-bold tabular-nums">{metrics.d1.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-cyan-500/30">
              <span className="text-slate-400">d∞ (Max):</span>
              <span className="text-cyan-300 font-bold tabular-nums">{metrics.dInf.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-emerald-500/30">
              <span className="text-slate-400">d_{pValue.toFixed(1)}:</span>
              <span className="text-emerald-400 font-bold tabular-nums">{metrics.dp.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-pink-500/30">
              <span className="text-slate-400">d_cos:</span>
              <span className="text-pink-400 font-bold tabular-nums">
                {metrics.dCos !== null ? metrics.dCos.toFixed(3) : 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-purple-500/30">
              <span className="text-slate-400">d_M:</span>
              <span className="text-purple-300 font-bold tabular-nums">{metrics.dMahal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      }
    >
      <div ref={containerRef} className="relative w-full select-none touch-none">
        <div className="absolute top-2 right-2 pointer-events-none px-2 py-0.5 rounded-md bg-slate-900/70 backdrop-blur text-[10px] text-slate-200 font-medium">
          👆 Drag points a & b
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
