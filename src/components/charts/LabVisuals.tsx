import React, { useMemo, useState } from 'react';
import { ComputedLabMetrics, LabStateParams } from '../../types/lab';

export interface DonutSliceItem {
  label: string;
  value: number;
  color: string;
  sublabel?: string;
}

export const DonutSliceChart: React.FC<{
  slices: DonutSliceItem[];
  centerValue: string;
  centerLabel: string;
  unit?: string;
  size?: number;
}> = ({ slices, centerValue, centerLabel, unit = '', size = 188 }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = Math.max(
    slices.reduce((sum, s) => sum + Math.max(0, s.value), 0),
    0.0001
  );

  const radius = 66;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#EEF2F6"
            strokeWidth={strokeWidth}
          />
          {slices.map((slice, idx) => {
            const val = Math.max(0, slice.value);
            const fraction = val / total;
            const dashLength = fraction * circumference;
            const dashOffset = -cumulativePercent * circumference;
            cumulativePercent += fraction;
            const isHovered = hoveredIdx === idx;

            return (
              <circle
                key={slice.label}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${Math.max(0, dashLength - 1.5)} ${circumference}`}
                strokeDashoffset={dashOffset}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-[11px] text-[#64748B] truncate max-w-full">
            {hoveredIdx !== null ? slices[hoveredIdx].label : centerLabel}
          </span>
          <span className="text-lg font-semibold text-[#0F172A] font-mono-num mt-0.5">
            {hoveredIdx !== null
              ? `${slices[hoveredIdx].value.toLocaleString('zh-CN', { maximumFractionDigits: 1 })}${unit}`
              : centerValue}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {slices.map((slice, idx) => {
          const pct = ((Math.max(0, slice.value) / total) * 100).toFixed(1);
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={slice.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-md transition-colors cursor-default ${
                isHovered ? 'bg-[#F1F5F9]' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#1E293B] truncate">{slice.label}</div>
                  {slice.sublabel && (
                    <div className="text-[11px] text-[#64748B] truncate">{slice.sublabel}</div>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0 font-mono-num">
                <div className="text-xs font-semibold text-[#0F172A]">
                  {slice.value.toLocaleString('zh-CN', { maximumFractionDigits: 1 })}
                  {unit}
                </div>
                <div className="text-[11px] text-[#64748B]">{pct}%</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface StackedSliceSegment {
  label: string;
  value: number;
  color: string;
}

export const StackedSliceBar: React.FC<{
  segments: StackedSliceSegment[];
  unit?: string;
  heightClass?: string;
}> = ({ segments, unit = '', heightClass = 'h-3.5' }) => {
  const total = Math.max(
    segments.reduce((s, item) => s + Math.max(0, item.value), 0),
    0.0001
  );

  return (
    <div className="space-y-2.5">
      <div className={`w-full ${heightClass} rounded-md overflow-hidden flex bg-[#EEF2F6]`}>
        {segments.map((seg) => {
          const pct = (Math.max(0, seg.value) / total) * 100;
          if (pct <= 0.3) return null;
          return (
            <div
              key={seg.label}
              title={`${seg.label}: ${seg.value}${unit} (${pct.toFixed(1)}%)`}
              className="h-full transition-all duration-300 border-r border-white/60 last:border-r-0"
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
        {segments.map((seg) => {
          const pct = ((Math.max(0, seg.value) / total) * 100).toFixed(1);
          return (
            <div key={seg.label} className="flex items-center gap-1.5 text-xs text-[#475569]">
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span>{seg.label}</span>
              <span className="font-mono-num font-medium text-[#0F172A]">
                {seg.value.toLocaleString('zh-CN', { maximumFractionDigits: 1 })}
                {unit}
              </span>
              <span className="font-mono-num text-[#64748B]">({pct}%)</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface CurveSeries {
  name: string;
  color: string;
  points: { x: number; y: number }[];
  dashed?: boolean;
  fillArea?: boolean;
}

export const LineCurveChart: React.FC<{
  series: CurveSeries[];
  xLabels?: string[];
  yUnit?: string;
  xLabelTitle?: string;
  yLabelTitle?: string;
  height?: number;
  referenceLineY?: { value: number; label: string; color: string };
}> = ({
  series,
  xLabels,
  yUnit = '',
  xLabelTitle,
  yLabelTitle,
  height = 220,
  referenceLineY,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const padL = 48;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const width = 560;

  const allPoints = series.flatMap((s) => s.points);
  const minX = Math.min(...allPoints.map((p) => p.x), 0);
  const maxX = Math.max(...allPoints.map((p) => p.x), 1);
  const rawMinY = Math.min(
    ...allPoints.map((p) => p.y),
    referenceLineY ? referenceLineY.value : Infinity
  );
  const rawMaxY = Math.max(
    ...allPoints.map((p) => p.y),
    referenceLineY ? referenceLineY.value : -Infinity
  );
  const yPadding = Math.max((rawMaxY - rawMinY) * 0.12, 1);
  const minY = Math.floor(rawMinY - yPadding);
  const maxY = Math.ceil(rawMaxY + yPadding);

  const mapX = (x: number) =>
    padL + ((x - minX) / Math.max(maxX - minX, 1e-6)) * (width - padL - padR);
  const mapY = (y: number) =>
    height - padB - ((y - minY) / Math.max(maxY - minY, 1e-6)) * (height - padT - padB);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minY + t * (maxY - minY));
  const primaryPoints = series[0]?.points ?? [];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-4">
          {series.map((s) => (
            <div key={s.name} className="flex items-center gap-1.5 text-xs text-[#475569]">
              <span
                className="w-3 h-0.5 inline-block"
                style={{
                  backgroundColor: s.color,
                  borderTop: s.dashed ? `1.5px dashed ${s.color}` : undefined,
                }}
              />
              <span>{s.name}</span>
            </div>
          ))}
        </div>
        {hoverIndex !== null && primaryPoints[hoverIndex] && (
          <div className="text-xs font-mono-num text-[#1E293B] bg-[#F1F5F9] px-2.5 py-0.5 rounded">
            {xLabels?.[hoverIndex] ?? `X=${primaryPoints[hoverIndex].x}`} ·{' '}
            {series
              .map(
                (s) =>
                  `${s.name}: ${
                    s.points[hoverIndex]?.y.toLocaleString('zh-CN', {
                      maximumFractionDigits: 1,
                    }) ?? '-'
                  }${yUnit}`
              )
              .join(' / ')}
          </div>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        {yTicks.map((tick, idx) => {
          const yPos = mapY(tick);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={yPos}
                x2={width - padR}
                y2={yPos}
                stroke="#E8EDF3"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={yPos + 3.5}
                textAnchor="end"
                className="fill-[#64748B] text-[10px]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {tick.toFixed(Math.abs(maxY - minY) < 15 ? 1 : 0)}
                {yUnit}
              </text>
            </g>
          );
        })}

        {referenceLineY && (
          <g>
            <line
              x1={padL}
              y1={mapY(referenceLineY.value)}
              x2={width - padR}
              y2={mapY(referenceLineY.value)}
              stroke={referenceLineY.color}
              strokeWidth="1.25"
              strokeDasharray="4 4"
            />
            <text
              x={width - padR}
              y={mapY(referenceLineY.value) - 5}
              textAnchor="end"
              fill={referenceLineY.color}
              className="text-[10px] font-medium"
            >
              {referenceLineY.label}
            </text>
          </g>
        )}

        {series.map((s) => {
          if (s.points.length === 0) return null;
          const d = s.points
            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY(p.y).toFixed(1)}`)
            .join(' ');

          const areaD = `${d} L ${mapX(s.points[s.points.length - 1].x).toFixed(1)} ${mapY(minY).toFixed(1)} L ${mapX(s.points[0].x).toFixed(1)} ${mapY(minY).toFixed(1)} Z`;

          return (
            <g key={s.name}>
              {s.fillArea && <path d={areaD} fill={s.color} fillOpacity="0.08" />}
              <path
                d={d}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeDasharray={s.dashed ? '5 4' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}

        {primaryPoints.map((pt, idx) => {
          const cx = mapX(pt.x);
          const showLabel =
            xLabels &&
            (xLabels.length <= 8 || idx % Math.ceil(xLabels.length / 6) === 0 || idx === xLabels.length - 1);
          return (
            <g key={idx}>
              {showLabel && (
                <text
                  x={cx}
                  y={height - 12}
                  textAnchor="middle"
                  className="fill-[#64748B] text-[10px]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {xLabels[idx]}
                </text>
              )}
              <rect
                x={cx - 12}
                y={padT}
                width={24}
                height={height - padT - padB}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIndex(idx)}
                onMouseLeave={() => setHoverIndex(null)}
              />
              {hoverIndex === idx && (
                <g>
                  <line
                    x1={cx}
                    y1={padT}
                    x2={cx}
                    y2={height - padB}
                    stroke="#94A3B8"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  {series.map((s) => {
                    const p = s.points[idx];
                    if (!p) return null;
                    return (
                      <circle
                        key={s.name}
                        cx={mapX(p.x)}
                        cy={mapY(p.y)}
                        r="4"
                        fill="#FFFFFF"
                        stroke={s.color}
                        strokeWidth="2"
                      />
                    );
                  })}
                </g>
              )}
            </g>
          );
        })}

        {xLabelTitle && (
          <text x={width / 2} y={height} textAnchor="middle" className="fill-[#64748B] text-[10px]">
            {xLabelTitle}
          </text>
        )}
        {yLabelTitle && (
          <text x={padL} y={10} textAnchor="start" className="fill-[#64748B] text-[10px]">
            {yLabelTitle}
          </text>
        )}
      </svg>
    </div>
  );
};

export const RadarCreditChart: React.FC<{
  axes: { label: string; value: number; benchmark: number }[];
  size?: number;
}> = ({ axes, size = 250 }) => {
  const cx = 135;
  const cy = 128;
  const maxR = 86;
  const count = axes.length;

  const getPoint = (idx: number, val: number) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, val)) / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const rings = [25, 50, 75, 100];
  const valuePolygon = axes
    .map((a, i) => {
      const p = getPoint(i, a.value);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');
  const benchPolygon = axes
    .map((a, i) => {
      const p = getPoint(i, a.benchmark);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 270 256" style={{ width: size, height: size }} className="overflow-visible">
        {rings.map((ring) => {
          const pts = axes
            .map((_, i) => {
              const p = getPoint(i, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}
        {axes.map((axis, i) => {
          const end = getPoint(i, 100);
          const lbl = getPoint(i, 118);
          return (
            <g key={axis.label}>
              <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#E2E8F0" strokeWidth="1" />
              <text
                x={lbl.x}
                y={lbl.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-[#334155] text-[10.5px] font-medium"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        <polygon
          points={benchPolygon}
          fill="#94A3B8"
          fillOpacity="0.12"
          stroke="#94A3B8"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <polygon
          points={valuePolygon}
          fill="#1B4D5C"
          fillOpacity="0.18"
          stroke="#1B4D5C"
          strokeWidth="2"
        />
        {axes.map((axis, i) => {
          const pt = getPoint(i, axis.value);
          return <circle key={axis.label} cx={pt.x} cy={pt.y} r="3.5" fill="#1B4D5C" />;
        })}
      </svg>
      <div className="flex items-center gap-5 text-xs text-[#475569] mt-1">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#1B4D5C] inline-block" />
          当前评估主体
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t border-dashed border-[#94A3B8] inline-block" />
          行业准入基准
        </span>
      </div>
    </div>
  );
};

export const SliderControl: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  hint?: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step = 1, unit = '', hint, onChange }) => {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-xs font-medium text-[#334155] truncate">{label}</label>
        <span className="text-xs font-semibold font-mono-num text-[#1B4D5C] shrink-0">
          {value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="lab-slider"
      />
      {hint && <p className="text-[11px] text-[#64748B] leading-snug">{hint}</p>}
    </div>
  );
};

export const MetricStrip: React.FC<{
  items: { label: string; value: string; subtext?: string; tone?: 'default' | 'nominal' | 'warn' | 'risk' }[];
}> = ({ items }) => {
  const toneClass = {
    default: 'text-[#0F172A]',
    nominal: 'text-[#0D9488]',
    warn: 'text-[#D97706]',
    risk: 'text-[#DC2626]',
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E6EE] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6EE]">
      {items.map((item) => (
        <div key={item.label} className="px-5 py-4">
          <div className="text-xs text-[#64748B] truncate">{item.label}</div>
          <div
            className={`text-xl font-semibold font-mono-num mt-1 tracking-tight ${
              toneClass[item.tone ?? 'default']
            }`}
          >
            {item.value}
          </div>
          {item.subtext && <div className="text-[11px] text-[#64748B] mt-0.5 truncate">{item.subtext}</div>}
        </div>
      ))}
    </div>
  );
};

interface SankeyNode {
  id: string;
  col: number;
  label: string;
  value: number;
  color: string;
  x: number;
  y: number;
  h: number;
}

interface SankeyLink {
  id: string;
  source: string;
  target: string;
  value: number;
  color: string;
  label: string;
  d: string;
}

export const SankeyFlowChart: React.FC<{
  params: LabStateParams;
  metrics: ComputedLabMetrics;
}> = ({ params, metrics }) => {
  const [hoverLinkId, setHoverLinkId] = useState<string | null>(null);
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);

  const flowData = useMemo(() => {
    const arConfirmed = params.receivableAmount * (params.confirmRatio / 100);
    const arGross = arConfirmed * (params.arAdvanceRatio / 100);
    const rawSum = arGross + metrics.invMaxLoan + metrics.orderBankFinancing;
    const scale = rawSum > 0 ? Math.min(1, metrics.totalFinancingAvailable / rawSum) : 0;

    const arDisbursed = Number((arGross * scale).toFixed(1));
    const invDisbursed = Number((metrics.invMaxLoan * scale).toFixed(1));
    const orderDisbursed = Number(
      Math.max(0, metrics.totalFinancingAvailable - arDisbursed - invDisbursed).toFixed(1)
    );

    const poolTotal = Number(
      Math.max(metrics.approvedCreditLimit, metrics.totalFinancingAvailable, 1).toFixed(1)
    );
    const unusedBuffer = Number(
      Math.max(0, poolTotal - (arDisbursed + invDisbursed + orderDisbursed)).toFixed(1)
    );

    // Cycle-aligned costs & margin retention (strictly bounded & conserved)
    const arCost = Number(
      Math.min(arDisbursed * 0.32, (metrics.arInterestCost + metrics.arFeeCost) * scale).toFixed(1)
    );
    const arNet = Number(Math.max(0, arDisbursed - arCost).toFixed(1));

    const invCost = Number(
      Math.min(
        invDisbursed * 0.32,
        invDisbursed * (metrics.invEffectiveApr / 100) * (params.termDays / 360)
      ).toFixed(1)
    );
    const invNet = Number(Math.max(0, invDisbursed - invCost).toFixed(1));

    const orderCost = Number(
      Math.min(
        orderDisbursed * 0.4,
        orderDisbursed *
          ((params.marginDepositRatio / 100) * 0.35 +
            (metrics.orderEffectiveApr / 100) * (params.productionCycleDays / 360))
      ).toFixed(1)
    );
    const orderNet = Number(Math.max(0, orderDisbursed - orderCost).toFixed(1));
    const orderToUpstream = Number((orderNet * 0.55).toFixed(1));
    const orderToDownstream = Number(Math.max(0, orderNet - orderToUpstream).toFixed(1));

    const upstreamTotal = Number((arNet + orderToUpstream).toFixed(1));
    const downstreamTotal = Number((invNet + orderToDownstream).toFixed(1));
    const frictionTotal = Number((arCost + invCost + orderCost).toFixed(1));
    const closedLoopReturn = Number((upstreamTotal + downstreamTotal).toFixed(1));

    const showUnused = unusedBuffer >= 1.0;

    type RawNode = { id: string; col: number; label: string; value: number; color: string };
    const rawNodes: RawNode[] = [
      {
        id: 'pool',
        col: 0,
        label: '核心企业确权额度',
        value: poolTotal,
        color: '#1B4D5C',
      },
      {
        id: 'ch_ar',
        col: 1,
        label: '银行保理放款',
        value: arDisbursed,
        color: '#1B4D5C',
      },
      {
        id: 'ch_inv',
        col: 1,
        label: '仓单质押放款',
        value: invDisbursed,
        color: '#0D9488',
      },
      {
        id: 'ch_order',
        col: 1,
        label: '预付/保兑仓放款',
        value: orderDisbursed,
        color: '#2B6CB0',
      },
      ...(showUnused
        ? [{ id: 'ch_unused', col: 1, label: '未动用授信冗余', value: unusedBuffer, color: '#94A3B8' }]
        : []),
      {
        id: 'alloc_up',
        col: 2,
        label: '上游供应商实收',
        value: upstreamTotal,
        color: '#1B4D5C',
      },
      {
        id: 'alloc_down',
        col: 2,
        label: '下游备货与动产周转',
        value: downstreamTotal,
        color: '#0D9488',
      },
      {
        id: 'alloc_loss',
        col: 2,
        label: '息费与保证金损耗',
        value: frictionTotal,
        color: '#D97706',
      },
      ...(showUnused
        ? [{ id: 'alloc_unused', col: 2, label: '授信池留存余量', value: unusedBuffer, color: '#94A3B8' }]
        : []),
      {
        id: 'ret_closed',
        col: 3,
        label: '销售回款闭环归集',
        value: closedLoopReturn,
        color: '#0D9488',
      },
      {
        id: 'ret_loss',
        col: 3,
        label: '融资摩擦与留存',
        value: frictionTotal,
        color: '#DC2626',
      },
      ...(showUnused
        ? [{ id: 'ret_unused', col: 3, label: '可用授信储备', value: unusedBuffer, color: '#94A3B8' }]
        : []),
    ].filter((n) => n.value > 0.05);

    const colXs = [22, 268, 520, 774];
    const nodeWidth = 14;
    const topPad = 24;
    const availH = 264;
    const gap = 14;

    // Layout columns proportionally
    const nodeMap = new Map<string, SankeyNode>();
    for (let c = 0; c < 4; c++) {
      const colItems = rawNodes.filter((n) => n.col === c);
      const colSum = Math.max(
        colItems.reduce((s, n) => s + n.value, 0),
        1
      );
      const totalGap = Math.max(0, colItems.length - 1) * gap;
      const drawH = Math.max(80, availH - totalGap);
      let curY = topPad + (colItems.length === 1 ? 18 : 0);
      const colEffectiveH = colItems.length === 1 ? drawH - 36 : drawH;

      colItems.forEach((item) => {
        const h = Math.max(6, (item.value / colSum) * colEffectiveH);
        nodeMap.set(item.id, {
          ...item,
          x: colXs[c],
          y: curY,
          h,
        });
        curY += h + gap;
      });
    }

    type RawLink = { source: string; target: string; value: number; color: string; label: string };
    const rawLinks: RawLink[] = [
      { source: 'pool', target: 'ch_ar', value: arDisbursed, color: '#1B4D5C', label: '确权授信 → 银行保理放款' },
      { source: 'pool', target: 'ch_inv', value: invDisbursed, color: '#0D9488', label: '确权授信 → 仓单质押放款' },
      { source: 'pool', target: 'ch_order', value: orderDisbursed, color: '#2B6CB0', label: '确权授信 → 预付/保兑仓放款' },
      { source: 'pool', target: 'ch_unused', value: unusedBuffer, color: '#94A3B8', label: '确权授信 → 未动用授信冗余' },

      { source: 'ch_ar', target: 'alloc_up', value: arNet, color: '#1B4D5C', label: '保理放款 → 上游供应商净得' },
      { source: 'ch_ar', target: 'alloc_loss', value: arCost, color: '#D97706', label: '保理放款 → 贴息与保理手续费损耗' },

      { source: 'ch_inv', target: 'alloc_down', value: invNet, color: '#0D9488', label: '仓单放款 → 动产与在库周转资金' },
      { source: 'ch_inv', target: 'alloc_loss', value: invCost, color: '#D97706', label: '仓单放款 → 监管仓储及利息损耗' },

      { source: 'ch_order', target: 'alloc_up', value: orderToUpstream, color: '#2B6CB0', label: '预付放款 → 上游原料备货拨付' },
      { source: 'ch_order', target: 'alloc_down', value: orderToDownstream, color: '#0D9488', label: '预付放款 → 下游经销商提货周转' },
      { source: 'ch_order', target: 'alloc_loss', value: orderCost, color: '#D97706', label: '预付放款 → 保证金沉淀与利息损耗' },

      { source: 'ch_unused', target: 'alloc_unused', value: unusedBuffer, color: '#94A3B8', label: '未用授信 → 授信池备用余量' },

      { source: 'alloc_up', target: 'ret_closed', value: upstreamTotal, color: '#1B4D5C', label: '上游交付生产 → 销售回款闭环归集' },
      { source: 'alloc_down', target: 'ret_closed', value: downstreamTotal, color: '#0D9488', label: '下游动产销售 → 销售回款闭环归集' },
      { source: 'alloc_loss', target: 'ret_loss', value: frictionTotal, color: '#DC2626', label: '息费与保证金 → 财务摩擦及风险留存' },
      { source: 'alloc_unused', target: 'ret_unused', value: unusedBuffer, color: '#94A3B8', label: '授信留存 → 可用授信储备池' },
    ].filter((l) => l.value > 0.05 && nodeMap.has(l.source) && nodeMap.has(l.target));

    const outOffset = new Map<string, number>();
    const inOffset = new Map<string, number>();
    nodeMap.forEach((node, id) => {
      outOffset.set(id, node.y);
      inOffset.set(id, node.y);
    });

    const links: SankeyLink[] = rawLinks.map((lk, idx) => {
      const src = nodeMap.get(lk.source)!;
      const dst = nodeMap.get(lk.target)!;

      const srcH = Math.max(2, (lk.value / Math.max(src.value, 0.01)) * src.h);
      const dstH = Math.max(2, (lk.value / Math.max(dst.value, 0.01)) * dst.h);

      const y0 = outOffset.get(lk.source)!;
      const y1 = inOffset.get(lk.target)!;
      outOffset.set(lk.source, y0 + srcH);
      inOffset.set(lk.target, y1 + dstH);

      const x0 = src.x + nodeWidth;
      const x1 = dst.x;
      const midX = (x0 + x1) / 2;

      const d = `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${midX.toFixed(1)} ${y0.toFixed(1)}, ${midX.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x1.toFixed(1)} ${(y1 + dstH).toFixed(1)} C ${midX.toFixed(1)} ${(y1 + dstH).toFixed(1)}, ${midX.toFixed(1)} ${(y0 + srcH).toFixed(1)}, ${x0.toFixed(1)} ${(y0 + srcH).toFixed(1)} Z`;

      return {
        id: `${lk.source}_${lk.target}_${idx}`,
        ...lk,
        d,
      };
    });

    const conversionRatePct =
      metrics.totalFinancingAvailable > 0
        ? Number(((closedLoopReturn / metrics.totalFinancingAvailable) * 100).toFixed(1))
        : 0;

    return {
      nodes: Array.from(nodeMap.values()),
      links,
      poolTotal,
      closedLoopReturn,
      frictionTotal,
      conversionRatePct,
    };
  }, [params, metrics]);

  const activeLink = flowData.links.find((l) => l.id === hoverLinkId);
  const activeNode = flowData.nodes.find((n) => n.id === hoverNodeId);

  return (
    <div className="space-y-3">
      {/* Live Path Readout Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-[#E8EDF3] text-xs">
        <div className="text-[#334155] truncate">
          {activeLink ? (
            <>
              <span className="font-semibold text-[#0F172A]">{activeLink.label}</span>
              <span className="ml-3 font-mono-num text-[#1B4D5C] font-semibold">
                {activeLink.value} 万元
              </span>
              <span className="ml-2 font-mono-num text-[#64748B]">
                (占授信池 {((activeLink.value / flowData.poolTotal) * 100).toFixed(1)}%)
              </span>
            </>
          ) : activeNode ? (
            <>
              <span className="font-semibold text-[#0F172A]">节点：{activeNode.label}</span>
              <span className="ml-3 font-mono-num text-[#1B4D5C] font-semibold">
                {activeNode.value} 万元
              </span>
              <span className="ml-2 font-mono-num text-[#64748B]">
                (占授信池 {((activeNode.value / flowData.poolTotal) * 100).toFixed(1)}%)
              </span>
            </>
          ) : (
            <span className="text-[#64748B]">
              悬停任意资金流带或节点，查看各阶段资金切分体量与损耗路径占比
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 text-[11px] font-mono-num shrink-0">
          <span className="text-[#0D9488] font-medium">
            闭环归集 {flowData.closedLoopReturn} 万 ({flowData.conversionRatePct}%)
          </span>
          <span className="text-[#D97706] font-medium">
            息费及留存损耗 {flowData.frictionTotal} 万
          </span>
        </div>
      </div>

      {/* Responsive SVG Sankey Diagram */}
      <div className="bg-[#F8FAFC] border border-[#E8EDF3] rounded-xl p-3 overflow-x-auto">
        <svg viewBox="0 0 820 315" className="w-full min-w-[640px] h-auto">
          {/* Column headers */}
          {[
            { x: 22, title: '01 核心企业确权额度', anchor: 'start' as const },
            { x: 268, title: '02 银行分产品放款', anchor: 'start' as const },
            { x: 520, title: '03 上下游分配与损耗', anchor: 'start' as const },
            { x: 788, title: '04 销售回款闭环归集', anchor: 'end' as const },
          ].map((hdr) => (
            <text
              key={hdr.title}
              x={hdr.x}
              y={13}
              textAnchor={hdr.anchor}
              className="fill-[#64748B] text-[10.5px] font-medium"
            >
              {hdr.title}
            </text>
          ))}

          {/* Sankey Ribbons */}
          {flowData.links.map((lk) => {
            const isHighlighted =
              hoverLinkId === lk.id ||
              hoverNodeId === lk.source ||
              hoverNodeId === lk.target;
            const anyHover = hoverLinkId !== null || hoverNodeId !== null;
            const opacity = anyHover ? (isHighlighted ? 0.62 : 0.1) : 0.28;

            return (
              <path
                key={lk.id}
                d={lk.d}
                fill={lk.color}
                fillOpacity={opacity}
                className="transition-opacity duration-150 cursor-pointer"
                onMouseEnter={() => setHoverLinkId(lk.id)}
                onMouseLeave={() => setHoverLinkId(null)}
              />
            );
          })}

          {/* Sankey Nodes */}
          {flowData.nodes.map((node) => {
            const isRightCol = node.col === 3;
            const textX = isRightCol ? node.x - 8 : node.x + 20;
            const textAnchor = isRightCol ? 'end' : 'start';
            const centerY = node.y + node.h / 2;
            const isHighlighted = hoverNodeId === node.id;

            return (
              <g
                key={node.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoverNodeId(node.id)}
                onMouseLeave={() => setHoverNodeId(null)}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={14}
                  height={node.h}
                  rx="2.5"
                  fill={node.color}
                  stroke={isHighlighted ? '#0F172A' : 'none'}
                  strokeWidth="1.5"
                />
                <text
                  x={textX}
                  y={centerY - 5}
                  textAnchor={textAnchor}
                  dominantBaseline="middle"
                  className="fill-[#0F172A] text-[11px] font-medium"
                >
                  {node.label}
                </text>
                <text
                  x={textX}
                  y={centerY + 9}
                  textAnchor={textAnchor}
                  dominantBaseline="middle"
                  className="fill-[#475569] text-[10px]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {node.value.toLocaleString('zh-CN', { maximumFractionDigits: 1 })}万
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export interface MultiSchemeRadarSeries {
  id: string;
  name: string;
  color: string;
  subtitle?: string;
  axes: {
    label: string;
    score: number; // 0 - 100
    rawText: string;
  }[];
}

export const MultiSchemeRadarChart: React.FC<{
  schemes: MultiSchemeRadarSeries[];
  axisLabels: string[];
}> = ({ schemes, axisLabels }) => {
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const cx = 160;
  const cy = 142;
  const maxR = 96;
  const count = Math.max(axisLabels.length, 3);
  const rings = [25, 50, 75, 100];

  const getPoint = (idx: number, val: number) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    const safeVal = Number.isFinite(val) ? Math.max(0, Math.min(100, val)) : 0;
    const r = (safeVal / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      {/* Left: Overlaid 5-Dimension Pentagon Radar SVG */}
      <div className="lg:col-span-5 flex flex-col items-center">
        <svg viewBox="0 0 320 286" className="w-full max-w-[320px] h-auto overflow-visible">
          {rings.map((ring) => {
            const pts = axisLabels
              .map((_, i) => {
                const p = getPoint(i, ring);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ');
            const topPt = getPoint(0, ring);
            return (
              <g key={ring}>
                <polygon points={pts} fill="none" stroke="#E2E8F0" strokeWidth="1" />
                <text
                  x={topPt.x + 4}
                  y={topPt.y + 3}
                  className="fill-[#94A3B8] text-[9px]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {ring}
                </text>
              </g>
            );
          })}

          {axisLabels.map((label, i) => {
            const end = getPoint(i, 100);
            const lbl = getPoint(i, 121);
            return (
              <g key={label}>
                <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#E2E8F0" strokeWidth="1" />
                <text
                  x={lbl.x}
                  y={lbl.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-[#334155] text-[11px] font-medium"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Overlaid Scheme Polygons */}
          {schemes.map((scheme) => {
            const isFocused = focusedId === scheme.id;
            const anyFocused = focusedId !== null;
            const fillOpacity = anyFocused ? (isFocused ? 0.24 : 0.04) : 0.12;
            const strokeOpacity = anyFocused ? (isFocused ? 1 : 0.3) : 0.92;
            const strokeWidth = isFocused ? 2.5 : 1.85;

            const polyPts = scheme.axes
              .map((a, i) => {
                const p = getPoint(i, a.score);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ');

            return (
              <g
                key={scheme.id}
                className="cursor-pointer transition-opacity duration-150"
                onMouseEnter={() => setFocusedId(scheme.id)}
                onMouseLeave={() => setFocusedId(null)}
              >
                <polygon
                  points={polyPts}
                  fill={scheme.color}
                  fillOpacity={fillOpacity}
                  stroke={scheme.color}
                  strokeOpacity={strokeOpacity}
                  strokeWidth={strokeWidth}
                />
                {scheme.axes.map((a, i) => {
                  const pt = getPoint(i, a.score);
                  return (
                    <circle
                      key={a.label}
                      cx={pt.x}
                      cy={pt.y}
                      r={isFocused ? 4 : 3}
                      fill="#FFFFFF"
                      stroke={scheme.color}
                      strokeOpacity={strokeOpacity}
                      strokeWidth="1.75"
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>

        {/* Interactive Legend */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-1">
          {schemes.map((scheme) => {
            const isFocused = focusedId === scheme.id;
            return (
              <button
                key={scheme.id}
                type="button"
                onMouseEnter={() => setFocusedId(scheme.id)}
                onMouseLeave={() => setFocusedId(null)}
                onClick={() => setFocusedId((prev) => (prev === scheme.id ? null : scheme.id))}
                className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded transition-colors ${
                  isFocused ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold' : 'text-[#475569]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: scheme.color }}
                />
                <span>{scheme.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Five-Dimension Normalized Score & Raw Value Comparison Matrix */}
      <div className="lg:col-span-7 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#E2E6EE] text-[#64748B] text-left">
              <th className="py-2 pr-3 font-medium whitespace-nowrap">评估维度</th>
              {schemes.map((s) => (
                <th
                  key={s.id}
                  onMouseEnter={() => setFocusedId(s.id)}
                  onMouseLeave={() => setFocusedId(null)}
                  className="py-2 px-2 font-medium text-right cursor-pointer whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1.5 justify-end">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="text-[#0F172A]">{s.name}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {axisLabels.map((dimLabel, dimIdx) => {
              const bestScore = Math.max(
                ...schemes.map((s) => s.axes[dimIdx]?.score ?? 0)
              );
              return (
                <tr key={dimLabel} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 pr-3 font-medium text-[#334155] whitespace-nowrap">
                    {dimLabel}
                  </td>
                  {schemes.map((s) => {
                    const cell = s.axes[dimIdx];
                    const isBest = cell && cell.score >= bestScore && schemes.length > 1;
                    return (
                      <td
                        key={s.id}
                        onMouseEnter={() => setFocusedId(s.id)}
                        onMouseLeave={() => setFocusedId(null)}
                        className="py-2.5 px-2 text-right font-mono-num cursor-default"
                      >
                        <div
                          className={`font-semibold ${
                            isBest ? 'text-[#0D9488]' : 'text-[#0F172A]'
                          }`}
                        >
                          {cell ? `${cell.score.toFixed(0)} 分` : '-'}
                        </div>
                        <div className="text-[10.5px] text-[#64748B]">
                          {cell?.rawText ?? '-'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            <tr className="bg-[#F8FAFC] font-semibold">
              <td className="py-2.5 pr-3 text-[#0F172A]">综合雷达均值</td>
              {schemes.map((s) => {
                const avg =
                  s.axes.reduce((sum, a) => sum + a.score, 0) / Math.max(s.axes.length, 1);
                return (
                  <td
                    key={s.id}
                    className="py-2.5 px-2 text-right font-mono-num text-[#1B4D5C]"
                  >
                    {avg.toFixed(1)} 分
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
