import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Newspaper, Search, Calendar, Eye, ArrowRight, Loader2 } from 'lucide-react'
import Header from './Header'
import Footer from './Footer'
import { api } from '@/services/api'

const CATEGORIES = [
  { key: '', label: 'Tous les articles' },
  { key: 'actualites', label: 'Actualités' },
  { key: 'scoop', label: 'Scoops Artisanat' },
  { key: 'opportunites', label: 'Opportunités' },
  { key: 'conseils', label: 'Conseils Pratiques' },
]

export default function BlogListPage() {
  const [posts, setPosts] = useState([])
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const loadPosts = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (category) params.set('category', category)
        if (search.trim()) params.set('search', search.trim())
        const qs = params.toString() ? `?${params.toString()}` : ''
        const res = await api.get(`/blog${qs}`)
        if (active) {
          setPosts(res?.data?.data || [])
        }
      } catch {
        if (active) setPosts([])
      } finally {
        if (active) setLoading(false)
      }
    }
    loadPosts()
    return () => { active = false }
  }, [category, search])

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Helmet>
        <title>Blog &amp; Actualités de l&apos;Artisanat | GoRéparr Bénin</title>
        <meta name="description" content="Actualités, scoops sur l'artisanat au Bénin, opportunités et conseils pratiques par la rédaction GoRéparr." />
      </Helmet>

      <Header />

      <main className="flex-1 pt-20">
        <section className="bg-[#0E3864] text-white py-14 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto text-center space-y-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-orange-300">
              <Newspaper className="w-4 h-4 text-[#FD6D00]" />
              Blog &amp; Actualités GoRéparr
            </span>
            <h1 className="text-3xl sm:text-5xl font-black font-heading">
              L&apos;actualité de l&apos;artisanat et des services au Bénin
            </h1>
            <p className="text-slate-200 max-w-2xl mx-auto text-sm sm:text-base font-sans">
              Scoops métiers, opportunités pour artisans, conseils d&apos;entretien et nouveautés de la plateforme.
            </p>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategory(cat.key)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                    category === cat.key
                      ? 'bg-[#0E3864] text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-[#0E3864]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un article..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#0E3864]"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-16 flex justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#FD6D00]" />
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 text-slate-500 text-sm">
              Aucun article publié pour le moment dans cette catégorie.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.map((post) => (
                <article key={post.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
                  <div className="p-6 space-y-3">
                    <span className="inline-block px-2.5 py-1 rounded-lg bg-orange-50 text-[#FD6D00] text-[11px] font-bold uppercase tracking-wider">
                      {post.category}
                    </span>
                    <h2 className="text-lg font-black font-heading text-[#0E3864] leading-snug">
                      <Link to={`/blog/${post.slug}`} className="hover:text-[#FD6D00] transition-colors">
                        {post.title}
                      </Link>
                    </h2>
                    {post.excerpt && (
                      <p className="text-sm text-slate-600 font-sans line-clamp-3">{post.excerpt}</p>
                    )}
                  </div>
                  <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {post.published_at ? new Date(post.published_at).toLocaleDateString('fr-FR') : ''}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        {post.views_count || 0}
                      </span>
                    </div>
                    <Link to={`/blog/${post.slug}`} className="font-bold text-[#FD6D00] inline-flex items-center gap-1 hover:underline">
                      <span>Lire</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  )
}
