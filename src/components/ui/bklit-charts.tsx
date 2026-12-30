import { useState, useMemo } from 'react'
import { scaleBand, scaleLinear, scalePoint } from 'd3-scale'

export interface ChartDatum {
  label: string
  count: number
  date?: string
}

interface BklitChartProps {
  data: ChartDatum[]
  accentColor?: string
  unit?: string
  height?: number
}

const CHART_W = 460
const PAD = { top: 14, right: 12, bottom: 26, left: 32 }

/**
 * bklit-ui inspired SVG Bar Chart powered by d3-scale with dashed gridlines,
 * gradient bars, and interactive floating tooltip.
 */
export function BklitBarChart({
  data,
  accentColor = '#4772FA',
  unit = 'tasks',
  height = 220,
}: BklitChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const innerW = CHART_W - PAD.left - PAD.right
  const innerH = height - PAD.top - PAD.bottom

  const maxVal = Math.max(4, ...data.map((d) => d.count))
  const xScale = useMemo(
    () =>
      scaleBand<number>()
        .domain(data.map((_, i) => i))
        .range([0, innerW])
        .padding(0.28),
    [data, innerW]
  )
  const yScale = useMemo(
    () => scaleLinear().domain([0, maxVal]).nice(4).range([innerH, 0]),
    [maxVal, innerH]
  )
  const ticks = yScale.ticks(4)
  const hovered = hoverIdx !== null ? data[hoverIdx] : null

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${CHART_W} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="bklitBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.95" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.32" />
          </linearGradient>
        </defs>

        <g transform={`translate(${PAD.left},${PAD.top})`}>
          {/* Dashed Y gridlines */}
          {ticks.map((t) => {
            const y = yScale(t)
            return (
              <g key={t}>
                <line
                  x1={0}
                  x2={innerW}
                  y1={y}
                  y2={y}
                  stroke="var(--color-border)"
                  strokeDasharray="3 4"
                />
                <text
                  x={-8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[var(--color-text-secondary)] text-[10px] tabular-nums"
                >
                  {t}
                </text>
              </g>
            )
          })}

          {/* Bars */}
          {data.map((d, i) => {
            const x = xScale(i) ?? 0
            const bw = xScale.bandwidth()
            const y = yScale(d.count)
            const bh = Math.max(0, innerH - y)
            const isHovered = hoverIdx === i

            return (
              <g
                key={`${d.label}-${i}`}
                onMouseEnter={() => setHoverIdx(i)}
                className="cursor-pointer"
              >
                <rect
                  x={x - 3}
                  y={0}
                  width={bw + 6}
                  height={innerH}
                  rx={6}
                  fill={isHovered ? 'var(--color-bg-hover)' : 'transparent'}
                />
                <rect
                  x={x}
                  y={bh > 0 ? y : innerH - 2}
                  width={bw}
                  height={bh > 0 ? bh : 2}
                  rx={5}
                  fill={isHovered ? accentColor : 'url(#bklitBarGrad)'}
                  className="transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
                {(i === 0 || i === Math.floor(data.length / 2) || i === data.length - 1) && (
                  <text
                    x={x + bw / 2}
                    y={innerH + 17}
                    textAnchor="middle"
                    className="fill-[var(--color-text-secondary)] text-[10px]"
                  >
                    {d.label}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      </svg>

      {hovered && hoverIdx !== null && (
        <div
          className="pointer-events-none absolute top-1 right-2 px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] shadow-lg text-[11.5px] tabular-nums"
        >
          <span className="text-[var(--color-text-secondary)] mr-2">{hovered.label}</span>
          <span className="font-semibold text-[var(--color-text-primary)]">
            {hovered.count} {unit}
          </span>
        </div>
      )}
    </div>
  )
}

/**
 * bklit-ui inspired smooth SVG Area Chart powered by d3-scale.
 */
export function BklitAreaChart({
  data,
  accentColor = '#7066EE',
  unit = 'min',
  height = 220,
}: BklitChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const innerW = CHART_W - PAD.left - PAD.right
  const innerH = height - PAD.top - PAD.bottom

  const maxVal = Math.max(4, ...data.map((d) => d.count))
  const xScale = useMemo(
    () =>
      scalePoint<number>()
        .domain(data.map((_, i) => i))
        .range([0, innerW]),
    [data, innerW]
  )
  const yScale = useMemo(
    () => scaleLinear().domain([0, maxVal]).nice(4).range([innerH, 0]),
    [maxVal, innerH]
  )
  const ticks = yScale.ticks(4)

  const points = data.map((d, i) => ({
    x: xScale(i) ?? 0,
    y: yScale(d.count),
    d,
  }))

  const linePath = useMemo(() => {
    if (points.length === 0) return ''
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
    let path = `M ${points[0].x} ${points[0].y}`
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i]
      const p1 = points[i + 1]
      const mx = (p0.x + p1.x) / 2
      path += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`
    }
    return path
  }, [points])

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${innerH} L ${points[0].x} ${innerH} Z`
      : ''

  const hovered = hoverIdx !== null ? points[hoverIdx] : null

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${CHART_W} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="bklitAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.38" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <g transform={`translate(${PAD.left},${PAD.top})`}>
          {ticks.map((t) => {
            const y = yScale(t)
            return (
              <g key={t}>
                <line
                  x1={0}
                  x2={innerW}
                  y1={y}
                  y2={y}
                  stroke="var(--color-border)"
                  strokeDasharray="3 4"
                />
                <text
                  x={-8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[var(--color-text-secondary)] text-[10px] tabular-nums"
                >
                  {t}
                </text>
              </g>
            )
          })}

          {areaPath && <path d={areaPath} fill="url(#bklitAreaGrad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={accentColor}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          )}

          {hovered && (
            <>
              <line
                x1={hovered.x}
                x2={hovered.x}
                y1={0}
                y2={innerH}
                stroke={accentColor}
                strokeOpacity={0.45}
                strokeDasharray="3 3"
              />
              <circle
                cx={hovered.x}
                cy={hovered.y}
                r={5}
                fill={accentColor}
                stroke="var(--color-bg-popover)"
                strokeWidth={2}
              />
            </>
          )}

          {/* Hover hit columns */}
          {points.map((pt, i) => {
            const step = data.length > 1 ? innerW / (data.length - 1) : innerW
            return (
              <g key={`${pt.d.label}-${i}`}>
                <rect
                  x={pt.x - step / 2}
                  y={0}
                  width={step}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(i)}
                  className="cursor-pointer"
                />
                {(i === 0 || i === Math.floor(data.length / 2) || i === data.length - 1) && (
                  <text
                    x={pt.x}
                    y={innerH + 17}
                    textAnchor="middle"
                    className="fill-[var(--color-text-secondary)] text-[10px]"
                  >
                    {pt.d.label}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute top-1 right-2 px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] shadow-lg text-[11.5px] tabular-nums">
          <span className="text-[var(--color-text-secondary)] mr-2">{hovered.d.label}</span>
          <span className="font-semibold text-[var(--color-text-primary)]">
            {hovered.d.count} {unit}
          </span>
        </div>
      )}
    </div>
  )
}

/**
 * bklit-ui inspired 28-Day Completion Heatmap with hover pill and staggered intensity.
 */
export function BklitHeatmapChart({ data }: { data: ChartDatum[] }) {
  const [hovered, setHovered] = useState<ChartDatum | null>(null)

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[11.5px] text-[var(--color-text-secondary)]">
        <span>
          {hovered
            ? `${hovered.date ?? hovered.label}: ${hovered.count} completed`
            : 'Hover a day to inspect activity'}
        </span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          <span className="w-3 h-3 rounded bg-[var(--color-bg-input)] border border-[var(--color-border)]" />
          <span className="w-3 h-3 rounded bg-[#4772FA]/35" />
          <span className="w-3 h-3 rounded bg-[#4772FA]/70" />
          <span className="w-3 h-3 rounded bg-[#4772FA]" />
          <span>More</span>
        </div>
      </div>

      <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
        {data.map((day, idx) => {
          const intensity =
            day.count === 0
              ? 'bg-[var(--color-bg-input)]'
              : day.count <= 2
              ? 'bg-[#4772FA]/35'
              : day.count <= 4
              ? 'bg-[#4772FA]/70'
              : 'bg-[#4772FA]'
          return (
            <div
              key={day.date ?? idx}
              onMouseEnter={() => setHovered(day)}
              onMouseLeave={() => setHovered(null)}
              className={`h-8 rounded-lg border border-[var(--color-border)] flex items-center justify-center text-[10.5px] font-medium tabular-nums transition-transform duration-200 hover:scale-110 ${intensity} ${
                day.count > 2 ? 'text-white' : 'text-[var(--color-text-secondary)]'
              }`}
            >
              {day.count > 0 ? day.count : ''}
            </div>
          )
        })}
      </div>
    </div>
  )
}
