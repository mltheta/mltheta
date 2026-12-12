'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { FigureBox } from '@/components/figures/FigureBox';
import { LiveValuesPanel, Presets, Slider, Toggle } from '@/components/figures/FigureControls';

type Mode = 'forward' | 'backward';
type Preset = { x1: number; x2: number; target: number; w11: number; w1o: number };

const INITIAL: Preset = { x1: 0.7, x2: 0.3, target: 0.8, w11: 0.8, w1o: 0.6 };
const PRESETS: { label: string; value: Preset }[] = [
  { label: 'Balanced', value: INITIAL },
  { label: 'Both inputs on', value: { x1: 1, x2: 0.8, target: 0.9, w11: 0.7, w1o: 0.8 } },
  { label: 'Opposing inputs', value: { x1: 1, x2: -1, target: 0.2, w11: 0.5, w1o: 0.4 } },
  { label: 'Saturated', value: { x1: 1, x2: 1, target: 1, w11: 2.4, w1o: 2.2 } },
];

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export function ForwardBackwardPassFigure() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [mode, setMode] = useState<Mode>('forward');
  const [x1, setX1] = useState(INITIAL.x1);
  const [x2, setX2] = useState(INITIAL.x2);
  const [target, setTarget] = useState(INITIAL.target);
  const [w11, setW11] = useState(INITIAL.w11);
  const [w1o, setW1o] = useState(INITIAL.w1o);

  const m = useMemo(() => {
    const w12 = -0.35, w21 = 0.25, w22 = 0.9, w2o = -0.45;
    const b1 = 0.1, b2 = -0.1, bo = 0.05;
    const z1 = x1 * w11 + x2 * w21 + b1;
    const z2 = x1 * w12 + x2 * w22 + b2;
    const a1 = sigmoid(z1), a2 = sigmoid(z2);
    const zo = a1 * w1o + a2 * w2o + bo;
    const yhat = sigmoid(zo);
    const loss = 0.5 * (yhat - target) ** 2;
    const dOut = (yhat - target) * yhat * (1 - yhat);
    const dH1 = dOut * w1o * a1 * (1 - a1);
    const dH2 = dOut * w2o * a2 * (1 - a2);
    return { w12, w21, w22, w2o, z1, z2, a1, a2, zo, yhat, loss, dOut, dH1, dH2 };
  }, [x1, x2, target, w11, w1o]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    const g = svg.append('g');
    const positions = [
      { id: 'x1', x: 95, y: 90, label: `x₁  ${x1.toFixed(2)}`, kind: 'input', grad: 0 },
      { id: 'x2', x: 95, y: 240, label: `x₂  ${x2.toFixed(2)}`, kind: 'input', grad: 0 },
      { id: 'h1', x: 350, y: 90, label: mode === 'forward' ? `σ(z₁) ${m.a1.toFixed(2)}` : `δ₁ ${m.dH1.toFixed(3)}`, kind: 'hidden', grad: m.dH1 },
      { id: 'h2', x: 350, y: 240, label: mode === 'forward' ? `σ(z₂) ${m.a2.toFixed(2)}` : `δ₂ ${m.dH2.toFixed(3)}`, kind: 'hidden', grad: m.dH2 },
      { id: 'out', x: 620, y: 165, label: mode === 'forward' ? `ŷ ${m.yhat.toFixed(2)}` : `δout ${m.dOut.toFixed(3)}`, kind: 'output', grad: m.dOut },
    ];
    const byId = new Map(positions.map((p) => [p.id, p]));
    const edges = [
      ['x1', 'h1', w11, 'w₁₁'], ['x1', 'h2', m.w12, 'w₁₂'],
      ['x2', 'h1', m.w21, 'w₂₁'], ['x2', 'h2', m.w22, 'w₂₂'],
      ['h1', 'out', w1o, 'v₁'], ['h2', 'out', m.w2o, 'v₂'],
    ] as const;
    g.selectAll('line.connection').data(edges).join('line')
      .attr('class', 'connection')
      .attr('x1', (d) => byId.get(d[0])!.x + 34).attr('y1', (d) => byId.get(d[0])!.y)
      .attr('x2', (d) => byId.get(d[1])!.x - 34).attr('y2', (d) => byId.get(d[1])!.y)
      .attr('stroke', (d) => d[2] >= 0 ? '#4f46e5' : '#d97706')
      .attr('stroke-width', (d) => 1.5 + Math.min(3, Math.abs(d[2])))
      .attr('opacity', 0.65);
    g.selectAll('text.weight').data(edges).join('text')
      .attr('class', 'weight').attr('x', (d) => (byId.get(d[0])!.x + byId.get(d[1])!.x) / 2)
      .attr('y', (d) => (byId.get(d[0])!.y + byId.get(d[1])!.y) / 2 - 7)
      .attr('text-anchor', 'middle').attr('font-size', 13).attr('font-family', 'monospace')
      .attr('fill', '#475569').text((d) => `${d[3]} ${d[2].toFixed(2)}`);
    const node = g.selectAll('g.node').data(positions).join('g').attr('class', 'node')
      .attr('transform', (d) => `translate(${d.x},${d.y})`);
    node.append('circle').attr('r', 31)
      .attr('fill', (d) => d.kind === 'input' ? '#e0e7ff' : d.kind === 'output' ? '#dcfce7' : '#fef3c7')
      .attr('stroke', (d) => d.kind === 'input' ? '#6366f1' : d.kind === 'output' ? '#16a34a' : '#d97706')
      .attr('stroke-width', 2);
    node.append('text').attr('text-anchor', 'middle').attr('dy', 4).attr('font-size', 13)
      .attr('font-weight', 700).attr('fill', '#1e293b').text((d) => d.id === 'out' ? 'ŷ' : d.id);
    node.append('text').attr('text-anchor', 'middle').attr('y', 49).attr('font-size', 12)
      .attr('fill', '#334155').text((d) => d.label);
    g.append('text').attr('x', 95).attr('y', 30).attr('text-anchor', 'middle').attr('font-size', 12).attr('fill', '#64748b').text('inputs');
    g.append('text').attr('x', 350).attr('y', 30).attr('text-anchor', 'middle').attr('font-size', 12).attr('fill', '#64748b').text('hidden layer');
    g.append('text').attr('x', 620).attr('y', 95).attr('text-anchor', 'middle').attr('font-size', 12).attr('fill', '#64748b').text('prediction');
  }, [mode, x1, x2, w11, w1o, m]);

  const apply = (p: Preset) => { setX1(p.x1); setX2(p.x2); setTarget(p.target); setW11(p.w11); setW1o(p.w1o); };
  return (
    <FigureBox
      title="A tiny network, one forward pass and one backward pass"
      caption="Blue edges have positive weights; orange edges have negative weights. Switch views to see activations or the error signals that backpropagation sends toward earlier layers."
      liveValues={<LiveValuesPanel values={[
        { label: 'prediction', value: m.yhat.toFixed(3), color: '#86efac' },
        { label: 'target', value: target.toFixed(2) },
        { label: 'loss', value: m.loss.toFixed(4), color: '#fca5a5' },
        { label: 'output δ', value: m.dOut.toFixed(4) },
        { label: '∂L/∂v₁', value: (m.dOut * m.a1).toFixed(4) },
        { label: '∂L/∂w₁₁', value: (m.dH1 * x1).toFixed(4) },
      ]} />}
      controls={<div className="p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Presets presets={PRESETS.map((p) => ({ label: p.label, onApply: () => apply(p.value) }))} onReset={() => apply(INITIAL)} />
          <Toggle label={mode === 'forward' ? 'Show backward gradients' : 'Show forward activations'} value={mode === 'backward'} onChange={(v) => setMode(v ? 'backward' : 'forward')} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Slider label="Input x₁" min={-1} max={1} step={0.05} value={x1} onChange={setX1} />
          <Slider label="Input x₂" min={-1} max={1} step={0.05} value={x2} onChange={setX2} />
          <Slider label="Target y" min={0} max={1} step={0.05} value={target} onChange={setTarget} />
          <Slider label="Weight w₁₁" min={-2.5} max={2.5} step={0.1} value={w11} onChange={setW11} />
          <Slider label="Weight v₁" min={-2.5} max={2.5} step={0.1} value={w1o} onChange={setW1o} />
        </div>
      </div>}
    >
      <svg ref={svgRef} viewBox="0 0 720 310" className="w-full h-auto" role="img" aria-label={`${mode} view of a two-input neural network`} />
    </FigureBox>
  );
}
