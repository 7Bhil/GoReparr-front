import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { ArrowLeft, Calendar, Eye, User, Loader2 } from 'lucide-react'
import Header from './Header'
import Footer from './Footer'
import { api } from '@/services/api'

export default function BlogDetailPage() {
  const { slug } = useParams()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setNotFound(false)
      try {
        const res = await api.get(`/blog/${slug}`)
        if (active) setPost(res?.data || null)
      } catch {
        if (active) setNotFound(true)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [slug])

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Helmet>
        <title>{post ? `${post.title} | Blog GoRéparr` : 'Article | Blog GoRéparr'}</title>
      </Helmet>

      <Header />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <Link to="/blog" className="inline-flex items-center gap-2 text-sm font-bold text-[#0E3864] hover:text-[#FD6D00]">
            <ArrowLeft className="w-4 h-4" />
            <span>Retour au Blog</span>
          </Link>

          {loading ? (
            <div className="py-16 flex justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#FD6D00]" />
            </div>
          ) : notFound || !post ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-600">
              Cet article est introuvable ou n&apos;est pas encore publié.
            </div>
          ) : (
            <article className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xs space-y-6">
              <span className="inline-block px-3 py-1 rounded-lg bg-orange-50 text-[#FD6D00] text-xs font-bold uppercase tracking-wider">
                {post.category}
              </span>
              <h1 className="text-2xl sm:text-4xl font-black font-heading text-[#0E3864] leading-tight">
                {post.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 border-b border-slate-100 pb-4">
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  {post.author?.name || 'Rédaction GoRéparr'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {post.published_at ? new Date(post.published_at).toLocaleDateString('fr-FR') : ''}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  {post.views_count || 0} vues
                </span>
              </div>
              <div className="prose prose-slate max-w-none font-sans text-slate-700 whitespace-pre-line leading-relaxed">
                {post.content}
              </div>
            </article>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
