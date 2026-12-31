import { useState } from 'react';
import { formatShortBeijingDate } from '../lib/beijingTime';
import type { WeightEntry } from '../types/fitness';

interface WeightTrendChartProps {
  weights: WeightEntry[];
  heightCm: number;
}

export function WeightTrendChart({ weights, heightCm }: WeightTrendChartProps) {
  const recent = weights.slice(-14);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (recent.length === 0) {
    return (
      <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[var(--ink-border-strong)] bg-[var(--paper-subtle)]/45 px-4 text-center text-xs text-[var(--ink-muted)]">
        暂无体重数据
      </div>
    );
  }

  const activeEntry =
    recent.find((entry) => entry.id === selectedId) ?? recent[recent.length - 1];

  const values = recent.map((w) => w.weightKg);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = Math.max(0.8, (rawMax - rawMin) * 0.25);
  const minVal = Math.floor((rawMin - pad) * 10) / 10;
  const maxVal = Math.ceil((rawMax + pad) * 10) / 10;
  const span = Math.max(0.5, maxVal - minVal);

  const svgWidth = 560;
  const svgHeight = 190;
  const margin = { top: 18, right: 18, bottom: 28, left: 40 };
  const plotW = svgWidth - margin.left - margin.right;
  const plotH = svgHeight - margin.top - margin.bottom;

  const points = recent.map((entry, idx) => {
    const x =
      recent.length === 1
        ? margin.left + plotW / 2
        : margin.left + (idx / (recent.length - 1)) * plotW;
    const y = margin.top + plotH - ((entry.weightKg - minVal) / span) * plotH;
    return { entry, x, y };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(margin.top + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(margin.top + plotH).toFixed(1)} Z`
      : '';

  const yTicks = [minVal, minVal + span / 2, maxVal];
  const heightM = heightCm / 100;
  const activeBmi =
    heightM > 0 ? (activeEntry.weightKg / (heightM * heightM)).toFixed(1) : '—';

  const totalChange =
    recent.length >= 2
      ? Math.round((recent[recent.length - 1].weightKg - recent[0].weightKg) * 10) / 10
      : null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--paper-subtle)]/75 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-num font-semibold text-[var(--ink-primary)]">
            {activeEntry.weightKg.toFixed(1)} kg
          </span>
          <span className="font-num text-[var(--ink-muted)]">BMI {activeBmi}</span>
          <span className="font-num text-[var(--indigo)]">{activeEntry.date}</span>
          {activeEntry.note && (
            <span className="text-[var(--ink-secondary)]">{activeEntry.note}</span>
          )}
        </div>
        {totalChange !== null && (
          <span
            className={`font-num rounded-full px-2 py-0.5 text-[11px] font-medium ${
              totalChange <= 0
                ? 'bg-[var(--malachite-soft)] text-[var(--malachite)]'
                : 'bg-[var(--ochre-soft)] text-[var(--ochre)]'
            }`}
          >
            {totalChange > 0 ? `+${totalChange.toFixed(1)}` : totalChange.toFixed(1)} kg
          </span>
        )}
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[var(--ink-border)] bg-[#FFFDF8] p-2">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="体重变化趋势折线图"
          className="h-42 w-full select-none sm:h-48"
        >
          <defs>
            <linearGradient id="weightAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2B547E" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2B547E" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((tick, idx) => {
            const y = margin.top + plotH - ((tick - minVal) / span) * plotH;
            return (
              <g key={`ytick-${idx}`}>
                <line
                  x1={margin.left}
                  y1={y}
                  x2={svgWidth - margin.right}
                  y2={y}
                  stroke="rgba(54, 44, 32, 0.1)"
                  strokeDasharray="3 3"
                />
                <text
                  x={margin.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#665E53"
                  fontSize="11"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {tick.toFixed(1)}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#weightAreaFill)" />}

          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#2B547E"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map(({ entry, x, y }, idx) => {
            const isLatest = idx === points.length - 1;
            const isSelected = entry.id === activeEntry.id;
            const showXLabel =
              points.length <= 6 ||
              idx === 0 ||
              idx === points.length - 1 ||
              idx % Math.ceil(points.length / 5) === 0;

            return (
              <g
                key={entry.id}
                onClick={() => setSelectedId(entry.id)}
                onMouseEnter={() => setSelectedId(entry.id)}
                className="cursor-pointer"
              >
                <circle cx={x} cy={y} r="14" fill="transparent" />

                {isSelected && (
                  <circle
                    cx={x}
                    cy={y}
                    r="8"
                    fill={isLatest ? 'rgba(166, 43, 36, 0.16)' : 'rgba(43, 84, 126, 0.16)'}
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 4.8 : 3.6}
                  fill={isLatest ? '#A62B24' : '#2B547E'}
                  stroke="#FBF8F1"
                  strokeWidth="1.8"
                />

                {showXLabel && (
                  <text
                    x={x}
                    y={svgHeight - 8}
                    textAnchor="middle"
                    fill="#665E53"
                    fontSize="11"
                    fontFamily="Inter, system-ui, sans-serif"
                  >
                    {formatShortBeijingDate(entry.date)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
