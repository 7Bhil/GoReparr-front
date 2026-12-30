import React, { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { PenTool, Plus, Trash2, CheckCircle2, FileEdit, Loader2, LogOut, Home } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { CAPABILITIES, hasCapability } from '@/auth/permissions'
import { api } from '@/services/api'
import AppLoader from '@/components/ui/AppLoader'

export default function BlogEditorDashboard() {
  const { user, loading: authLoading, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('actualites')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [status, setStatus] = useState('draft')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')

  const canEdit = isAuthenticated && hasCapability(user, CAPABILITIES.PORTAL_EDITORIAL)

  const loadPosts = async () => {
    setLoading(true)
    try {
      const res = await api.get('/editorial/posts')
      setPosts(res?.data?.data || [])
    } catch {
      setPosts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (canEdit) loadPosts()
  }, [canEdit])

  if (authLoading) {
    return <AppLoader message="Vérification de l'espace rédaction..." />
  }

  if (!canEdit) {
    return <Navigate to="/login" replace />
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFeedback('')
    try {
      await api.post('/editorial/posts', { title, category, excerpt, content, status })
      setTitle('')
      setExcerpt('')
      setContent('')
      setStatus('draft')
      setFeedback('Article enregistré avec succès.')
      await loadPosts()
    } catch (err) {
      setFeedback(err.message || "Erreur lors de l'enregistrement.")
    } finally {
      setSaving(false)
    }
  }

  const togglePublish = async (post) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published'
    await api.put(`/editorial/posts/${post.id}`, { status: nextStatus })
    await loadPosts()
  }

  const handleDelete = async (id) => {
    await api.delete(`/editorial/posts/${id}`)
    await loadPosts()
  }

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="bg-[#0E3864] text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-bold text-orange-300 uppercase">
              <PenTool className="w-4 h-4 text-[#FD6D00]" />
              Espace Rédaction GoRéparr
            </span>
            <h1 className="text-2xl sm:text-3xl font-black font-heading mt-1">Gestion du Blog &amp; Actualités</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs bg-white/10 px-3 py-1.5 rounded-xl font-semibold">{user?.name}</span>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Site</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FD6D00] hover:bg-orange-600 text-xs font-extrabold text-white transition-colors disabled:opacity-60"
            >
              {loggingOut ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
              <span>Déconnexion</span>
            </button>
          </div>
        </header>

        <form onSubmit={handleCreate} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 space-y-4">
          <h2 className="text-lg font-black font-heading text-[#0E3864] flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#FD6D00]" />
            <span>Nouvel article</span>
          </h2>
          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{feedback}</span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titre de l'article"
              className="sm:col-span-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="actualites">Actualités</option>
              <option value="scoop">Scoops Artisanat</option>
              <option value="opportunites">Opportunités</option>
              <option value="conseils">Conseils Pratiques</option>
            </select>
          </div>
          <input
            type="text"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Résumé court (extrait affiché dans la liste)"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <textarea
            required
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Contenu complet de l'article..."
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <div className="flex items-center justify-between">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
            >
              <option value="draft">Enregistrer en brouillon</option>
              <option value="published">Publier immédiatement</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#FD6D00] hover:bg-orange-600 text-white font-bold text-sm inline-flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Enregistrer</span>
            </button>
          </div>
        </form>

        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 space-y-4">
          <h2 className="text-lg font-black font-heading text-[#0E3864]">Articles ({posts.length})</h2>
          {loading ? (
            <Loader2 className="w-6 h-6 animate-spin text-[#FD6D00]" />
          ) : posts.length === 0 ? (
            <p className="text-sm text-slate-500">Aucun article rédigé pour le moment.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {posts.map((post) => (
                <div key={post.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase mr-2 ${post.status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
                      {post.status === 'published' ? 'Publié' : 'Brouillon'}
                    </span>
                    <span className="font-bold text-slate-900 text-sm">{post.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePublish(post)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-[#0E3864] hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>{post.status === 'published' ? 'Dépublier' : 'Publier'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      aria-label="Supprimer l'article"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
