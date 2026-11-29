import React from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TrafficLineChart from '@/components/admin/TrafficLineChart'

describe('TrafficLineChart (Graphe visiteurs en courbe)', () => {
  it('affiche un état vide propre si aucun point n est fourni', () => {
    render(<TrafficLineChart points={[]} />)
    expect(screen.getByText(/Aucune donnée de fréquentation/i)).toBeInTheDocument()
  })

  it('gère un point unique sans erreur NaN dans le SVG', () => {
    render(
      <TrafficLineChart
        points={[{ date: '2026-11-28', views: 14, unique_visitors: 8 }]}
      />
    )
    const pt = screen.getByTestId('traffic-point-0')
    expect(Number.isNaN(Number(pt.getAttribute('cx')))).toBe(false)
    expect(Number.isNaN(Number(pt.getAttribute('cy')))).toBe(false)
  })

  it('rend les deux courbes (Vues et Visiteurs Uniques) et affiche le tooltip au survol', () => {
    const sample = [
      { date: '2026-11-24', views: 12, unique_visitors: 5 },
      { date: '2026-11-25', views: 28, unique_visitors: 14 },
      { date: '2026-11-26', views: 19, unique_visitors: 11 },
      { date: '2026-11-27', views: 45, unique_visitors: 23 },
    ]
    render(<TrafficLineChart points={sample} />)

    const viewsLine = screen.getByTestId('traffic-views-line')
    const uniqueLine = screen.getByTestId('traffic-unique-line')
    expect(viewsLine.getAttribute('d')).not.toContain('NaN')
    expect(uniqueLine.getAttribute('d')).not.toContain('NaN')

    fireEvent.mouseEnter(screen.getByTestId('traffic-point-3'))
    const tooltip = screen.getByTestId('traffic-chart-tooltip')
    expect(tooltip).toHaveTextContent('45')
    expect(tooltip).toHaveTextContent('23')
  })
})
