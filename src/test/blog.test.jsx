import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import BlogListPage from '@/components/BlogListPage'
import { api } from '@/services/api'

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, logout: vi.fn() }),
}))

describe('BlogListPage (Blog & Actualités)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
  })

  it('affiche les articles publiés retournés par GET /blog', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      success: true,
      data: {
        data: [
          {
            id: 1,
            title: 'Opportunités artisans Bénin 2026',
            slug: 'opportunites-artisans-benin-2026',
            category: 'opportunites',
            excerpt: 'Nouveau programme de financement.',
            published_at: '2026-11-28T10:00:00Z',
            views_count: 42,
          },
        ],
      },
    })

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/blog']}>
          <BlogListPage />
        </MemoryRouter>
      </HelmetProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Opportunités artisans Bénin 2026')).toBeInTheDocument()
    })
  })
})
