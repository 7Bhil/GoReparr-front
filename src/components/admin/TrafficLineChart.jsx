import React, { useMemo, useState } from 'react'

/**
 * Construit un chemin SVG lissé (courbe de Bézier cubique) à partir d'une liste de points { x, y }.
 */
function buildSmoothPath(points) {
  if (!points || points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1]

    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return d
}

const CHART_WIDTH = 760
const CHART_HEIGHT = 240
const PAD_LEFT = 44
const PAD_RIGHT = 20
const PAD_TOP = 20
const PAD_BOTTOM = 36
const PLOT_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT
const PLOT_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM
const BASE_Y = PAD_TOP + PLOT_H

const formatDate = (dateStr) => {
  const parsed = new Date(dateStr)
  if (Number.isNaN(parsed.getTime())) return String(dateStr)
  return parsed.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
}

/**
 * Graphe en courbe SVG professionnel pour l'évolution des visiteurs (Vues & Visiteurs uniques).
 * Emplacement de tooltip à hauteur fixe (zéro layout shift) + support survol et clic épinglé.
 */
export default function TrafficLineChart({ points = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)
  const [selectedIdx, setSelectedIdx] = useState(null)

  const chartData = useMemo(() => {
    if (!Array.isArray(points) || points.length === 0) return null

    const safePoints = points.map((p) => ({
      date: p.date || '',
      views: Math.max(0, Number(p.views) || 0),
      unique_visitors: Math.max(0, Number(p.unique_visitors) || 0),
    }))

    const rawMax = Math.max(...safePoints.map((p) => Math.max(p.views, p.unique_visitors)), 1)
    const maxVal = Math.max(Math.ceil(rawMax / 5) * 5, 5)

    const getX = (idx) => {
      if (safePoints.length === 1) return PAD_LEFT + PLOT_W / 2
      return PAD_LEFT + (idx / (safePoints.length - 1)) * PLOT_W
    }
    const getY = (val) => PAD_TOP + PLOT_H - (val / maxVal) * PLOT_H

    const viewsCoords = safePoints.map((p, idx) => ({ x: getX(idx), y: getY(p.views) }))
    const uniqueCoords = safePoints.map((p, idx) => ({ x: getX(idx), y: getY(p.unique_visitors) }))

    const viewsPath = buildSmoothPath(viewsCoords)
    const uniquePath = buildSmoothPath(uniqueCoords)

    const viewsAreaPath =
      viewsCoords.length > 1
        ? `${viewsPath} L ${viewsCoords[viewsCoords.length - 1].x.toFixed(2)} ${BASE_Y.toFixed(2)} L ${viewsCoords[0].x.toFixed(2)} ${BASE_Y.toFixed(2)} Z`
        : ''

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      value: Math.round(maxVal * ratio),
      y: PAD_TOP + PLOT_H - ratio * PLOT_H,
    }))

    const maxLabels = 8
    const labelStep = Math.max(1, Math.ceil(safePoints.length / maxLabels))

    const hitColumns = safePoints.map((_, idx) => {
      const x = viewsCoords[idx].x
      const prevX = idx > 0 ? viewsCoords[idx - 1].x : PAD_LEFT
      const nextX = idx < safePoints.length - 1 ? viewsCoords[idx + 1].x : CHART_WIDTH - PAD_RIGHT
      const colStart = idx === 0 ? PAD_LEFT : (prevX + x) / 2
      const colEnd = idx === safePoints.length - 1 ? CHART_WIDTH - PAD_RIGHT : (x + nextX) / 2
      return {
        x: Math.max(PAD_LEFT, colStart),
        width: Math.max(12, colEnd - colStart),
      }
    })

    return {
      safePoints,
      viewsCoords,
      uniqueCoords,
      viewsPath,
      uniquePath,
      viewsAreaPath,
      yTicks,
      labelStep,
      hitColumns,
    }
  }, [points])

  if (!chartData) {
    return (
      <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
        Aucune donnée de fréquentation enregistrée pour cette période.
      </div>
    )
  }

  const {
    safePoints,
    viewsCoords,
    uniqueCoords,
    viewsPath,
    uniquePath,
    viewsAreaPath,
    yTicks,
    labelStep,
    hitColumns,
  } = chartData

  const resolvedHovered = hoveredIdx !== null && hoveredIdx < safePoints.length ? hoveredIdx : null
  const resolvedSelected = selectedIdx !== null && selectedIdx < safePoints.length ? selectedIdx : null
  const activeIdx = resolvedHovered !== null ? resolvedHovered : resolvedSelected
  const activePoint = activeIdx !== null ? safePoints[activeIdx] : null
  const activeCoord = activeIdx !== null ? viewsCoords[activeIdx] : null

  const handleToggleSelect = (idx) => {
    setSelectedIdx((prev) => (prev === idx ? null : idx))
  }

  return (
    <div className="space-y-3">
      <div className="relative w-full bg-slate-50/70 border border-slate-200/70 rounded-2xl p-3 sm:p-4 overflow-hidden">
        {/* Bandeau de valeur à hauteur fixe : évite tout décalage vertical (layout shift) qui provoquait un freeze au survol */}
        <div className="h-9 mb-2 flex items-center justify-between gap-2">
          {activePoint ? (
            <div
              data-testid="traffic-chart-tooltip"
              className="inline-flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-sans shadow-sm"
            >
              <span className="font-mono font-bold text-slate-300">{formatDate(activePoint.date)}</span>
              <span className="font-semibold text-sky-300">Vues : {activePoint.views.toLocaleString('fr-FR')}</span>
              <span className="font-semibold text-orange-300">
                Uniques : {activePoint.unique_visitors.toLocaleString('fr-FR')}
              </span>
              {resolvedSelected === activeIdx && (
                <button
                  type="button"
                  onClick={() => setSelectedIdx(null)}
                  className="ml-1 text-[10px] text-slate-400 hover:text-white underline cursor-pointer"
                  aria-label="Désélectionner le point"
                >
                  Effacer
                </button>
              )}
            </div>
          ) : (
            <span className="text-[11px] font-medium text-slate-400">
              Survolez ou cliquez sur un point pour afficher le détail exact.
            </span>
          )}
        </div>

        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-56 sm:h-64 overflow-visible select-none"
          role="img"
          aria-label="Courbe d'évolution journalière des pages vues et visiteurs uniques"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="goreparrViewsArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0E3864" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0E3864" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Grille horizontale et axe Y */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={PAD_LEFT}
                y1={tick.y}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={tick.y}
                stroke="#E2E8F0"
                strokeDasharray={i === 0 ? undefined : '4 4'}
                strokeWidth="1"
              />
              <text
                x={PAD_LEFT - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {tick.value}
              </text>
            </g>
          ))}

          {/* Aire dégradée sous la courbe des vues */}
          {viewsAreaPath && (
            <path d={viewsAreaPath} fill="url(#goreparrViewsArea)" className="pointer-events-none" />
          )}

          {/* Courbe Pages Vues (#0E3864) */}
          {viewsCoords.length > 1 && (
            <path
              data-testid="traffic-views-line"
              d={viewsPath}
              fill="none"
              stroke="#0E3864"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none"
            />
          )}

          {/* Courbe Visiteurs Uniques (#FD6D00) */}
          {uniqueCoords.length > 1 && (
            <path
              data-testid="traffic-unique-line"
              d={uniquePath}
              fill="none"
              stroke="#FD6D00"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none"
            />
          )}

          {/* Ligne guide verticale au survol / clic */}
          {activeCoord && (
            <line
              x1={activeCoord.x}
              y1={PAD_TOP}
              x2={activeCoord.x}
              y2={BASE_Y}
              stroke="#94A3B8"
              strokeDasharray="3 3"
              strokeWidth="1"
              className="pointer-events-none"
            />
          )}

          {/* Zones interactives par colonne + points et labels axe X */}
          {safePoints.map((point, idx) => {
            const v = viewsCoords[idx]
            const u = uniqueCoords[idx]
            const col = hitColumns[idx]
            const isActive = activeIdx === idx
            const showLabel = idx % labelStep === 0 || idx === safePoints.length - 1

            return (
              <g key={idx}>
                <rect
                  data-testid={`traffic-column-${idx}`}
                  x={col.x}
                  y={PAD_TOP}
                  width={col.width}
                  height={PLOT_H}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => handleToggleSelect(idx)}
                />
                <circle
                  data-testid={`traffic-point-${idx}`}
                  cx={v.x}
                  cy={v.y}
                  r={isActive ? 5.5 : 3.5}
                  fill="#0E3864"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="cursor-pointer"
                  tabIndex={0}
                  role="button"
                  aria-label={`${formatDate(point.date)} : ${point.views} vues, ${point.unique_visitors} visiteurs uniques`}
                  aria-pressed={resolvedSelected === idx}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => handleToggleSelect(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleToggleSelect(idx)
                    }
                  }}
                />
                <circle
                  cx={u.x}
                  cy={u.y}
                  r={isActive ? 5 : 3}
                  fill="#FD6D00"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => handleToggleSelect(idx)}
                />
                {showLabel && (
                  <text
                    x={v.x}
                    y={CHART_HEIGHT - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] font-mono font-semibold pointer-events-none"
                  >
                    {formatDate(point.date)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      {/* Légende */}
      <div className="flex items-center justify-end gap-5 text-[11px] font-semibold text-slate-600 font-sans">
        <div className="flex items-center gap-2">
          <span className="inline-block w-3 h-0.5 bg-[#0E3864] rounded-full" />
          <span>Pages Vues</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block w-3 h-0.5 bg-[#FD6D00] rounded-full" />
          <span>Visiteurs Uniques</span>
        </div>
      </div>
    </div>
  )
}
