import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Activity,
  Terminal,
  Database,
  Server,
  RefreshCw,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  Layers,
  ArrowLeft,
  Search,
  Loader2,
  Check
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { CAPABILITIES, hasCapability, getDefaultRouteForUser } from '@/auth/permissions'
import AppLoader from '@/components/ui/AppLoader'

const POLL_INTERVAL_MS = 5000

/**
 * Masquage défensif côté client des motifs sensibles (jetons, secrets, mots de passe).
 * Ne remplace pas le filtrage obligatoire côté serveur Laravel.
 */
export function redactSensitiveLogLine(line) {
  if (typeof line !== 'string') return ''
  return line
    .replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[REDACTED_JWT]')
    .replace(/((?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?token|refresh[_-]?token|authorization)\s*[:=]\s*["']?)([^\s"',;}{]+)/gi, '$1[REDACTED]')
}

export default function DevDashboard() {
  const { user, loading: authLoading, isAuthenticated, isSessionVerified } = useAuth()
  const navigate = useNavigate()

  const canAccessDev = isAuthenticated && isSessionVerified && hasCapability(user, CAPABILITIES.PORTAL_DEV)

  const [health, setHealth] = useState(null)
  const [logs, setLogs] = useState([])
  const [loadingHealth, setLoadingHealth] = useState(true)
  const [loadingLogs, setLoadingLogs] = useState(true)
  const [actionLoading, setActionLoading] = useState(null) // 'cache' | 'clearLogs'
  const [toastMessage, setToastMessage] = useState(null)
  const [serverAccessDenied, setServerAccessDenied] = useState(false)

  // Logs filters
  const [logFilter, setLogFilter] = useState('ALL') // ALL, ERROR, WARNING, INFO
  const [searchLog, setSearchLog] = useState('')
  const [autoRefresh, setAutoRefresh] = useState(false)

  const logsContainerRef = useRef(null)
  const healthAbortRef = useRef(null)
  const logsAbortRef = useRef(null)
  const toastTimerRef = useRef(null)
  const isFetchingHealthRef = useRef(false)
  const isFetchingLogsRef = useRef(false)

  const showToast = useCallback((msg, type = 'success') => {
    setToastMessage({ text: msg, type })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3500)
  }, [])

  const handleServerAuthFailure = useCallback((err) => {
    if (err?.status === 403) {
      setServerAccessDenied(true)
      setAutoRefresh(false)
      return true
    }
    if (err?.status === 401) {
      setAutoRefresh(false)
      navigate('/login', { replace: true })
      return true
    }
    return false
  }, [navigate])

  const fetchHealth = useCallback(async ({ signal: externalSignal, skipIfInFlight = false } = {}) => {
    if (!canAccessDev || serverAccessDenied) return null
    if (skipIfInFlight && isFetchingHealthRef.current) return null

    if (healthAbortRef.current && !externalSignal) {
      healthAbortRef.current.abort()
    }

    const controller = externalSignal ? null : new AbortController()
    if (controller) healthAbortRef.current = controller
    const signal = externalSignal || controller.signal

    isFetchingHealthRef.current = true
    setLoadingHealth(true)
    try {
      const res = await api.get('/dev/health', { signal, retries: 0 })
      if (!signal.aborted) {
        setHealth(res)
      }
      return res
    } catch (err) {
      if (err?.isAborted || signal.aborted) return null
      if (!handleServerAuthFailure(err)) {
        showToast(err.message || 'Erreur lors du bilan de santé', 'error')
      }
      return null
    } finally {
      isFetchingHealthRef.current = false
      if (!signal.aborted) {
        setLoadingHealth(false)
      }
    }
  }, [canAccessDev, serverAccessDenied, handleServerAuthFailure, showToast])

  const fetchLogs = useCallback(async (level = logFilter, { signal: externalSignal, skipIfInFlight = false } = {}) => {
    if (!canAccessDev || serverAccessDenied) return null
    if (skipIfInFlight && isFetchingLogsRef.current) return null

    if (logsAbortRef.current && !externalSignal) {
      logsAbortRef.current.abort()
    }

    const controller = externalSignal ? null : new AbortController()
    if (controller) logsAbortRef.current = controller
    const signal = externalSignal || controller.signal

    isFetchingLogsRef.current = true
    setLoadingLogs(true)
    try {
      const endpoint = level === 'ALL' ? '/dev/logs?limit=150' : `/dev/logs?limit=150&level=${level.toLowerCase()}`
      const res = await api.get(endpoint, { signal, retries: 0 })
      if (!signal.aborted) {
        const rawLogs = Array.isArray(res?.logs) ? res.logs : []
        setLogs(rawLogs.map((entry) => redactSensitiveLogLine(String(entry))))
      }
      return res
    } catch (err) {
      if (err?.isAborted || signal.aborted) return null
      if (!handleServerAuthFailure(err)) {
        showToast(err.message || 'Impossible de charger les logs', 'error')
      }
      return null
    } finally {
      isFetchingLogsRef.current = false
      if (!signal.aborted) {
        setLoadingLogs(false)
      }
    }
  }, [canAccessDev, serverAccessDenied, logFilter, handleServerAuthFailure, showToast])

  // Redirection si la session vérifiée ne dispose pas du rôle technique
  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated || !isSessionVerified || !user) {
      navigate('/login', { replace: true })
      return
    }
    if (!canAccessDev) {
      navigate(getDefaultRouteForUser(user), { replace: true })
    }
  }, [authLoading, isAuthenticated, isSessionVerified, user, canAccessDev, navigate])

  // Chargement initial sécurisé uniquement lorsque le rôle technique est vérifié
  useEffect(() => {
    if (!canAccessDev || serverAccessDenied) return

    const controller = new AbortController()
    fetchHealth({ signal: controller.signal })
    fetchLogs('ALL', { signal: controller.signal })

    return () => {
      controller.abort()
    }
  }, [canAccessDev, serverAccessDenied, fetchHealth, fetchLogs])

  // Nettoyage global à la destruction du composant
  useEffect(() => {
    return () => {
      if (healthAbortRef.current) healthAbortRef.current.abort()
      if (logsAbortRef.current) logsAbortRef.current.abort()
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  // Polling séquentiel anti-chevauchement avec AbortController :
  // le prochain délai n'est programmé qu'après la fin complète de la requête en cours.
  useEffect(() => {
    if (!autoRefresh || !canAccessDev || serverAccessDenied) return

    let cancelled = false
    let timerId = null
    let activeController = null

    const runPollCycle = async () => {
      if (cancelled) return
      activeController = new AbortController()

      await Promise.allSettled([
        fetchHealth({ signal: activeController.signal, skipIfInFlight: true }),
        fetchLogs(logFilter, { signal: activeController.signal, skipIfInFlight: true })
      ])

      if (!cancelled) {
        timerId = setTimeout(runPollCycle, POLL_INTERVAL_MS)
      }
    }

    timerId = setTimeout(runPollCycle, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      if (timerId !== null) clearTimeout(timerId)
      if (activeController) activeController.abort()
    }
  }, [autoRefresh, logFilter, canAccessDev, serverAccessDenied, fetchHealth, fetchLogs])

  const handleClearCache = async () => {
    if (!canAccessDev || serverAccessDenied) return
    if (!window.confirm('Voulez-vous purger tous les caches applicatifs (config, route, cache) ?')) return
    setActionLoading('cache')
    try {
      const res = await api.post('/dev/cache/clear', {})
      showToast(res?.message || 'Caches purgés avec succès.')
      fetchHealth()
    } catch (err) {
      if (!handleServerAuthFailure(err)) {
        showToast(err.message || 'Erreur lors de la purge', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  const handleClearLogs = async () => {
    if (!canAccessDev || serverAccessDenied) return
    if (!window.confirm('Voulez-vous réinitialiser le fichier laravel.log ?')) return
    setActionLoading('clearLogs')
    try {
      const res = await api.post('/dev/logs/clear', {})
      showToast(res?.message || 'Logs réinitialisés.')
      setLogs([])
    } catch (err) {
      if (!handleServerAuthFailure(err)) {
        showToast(err.message || 'Erreur lors de la réinitialisation', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  if (authLoading) {
    return <AppLoader message="Vérification des droits techniques..." />
  }

  if (!canAccessDev) {
    return null
  }

  if (serverAccessDenied) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-rose-800/60 rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-950 text-rose-400 border border-rose-800 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-black text-white font-heading">Accès technique refusé par le serveur</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            L&apos;API GoRéparr a rejeté l&apos;accès aux endpoints <code className="text-rose-300">/dev/*</code> (HTTP 403).
            Seul un compte disposant du rôle technique explicite côté serveur peut consulter cette console.
          </p>
          <Link
            to={getDefaultRouteForUser(user)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FD6D00] hover:bg-orange-600 text-white text-xs font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retourner à mon espace</span>
          </Link>
        </div>
      </div>
    )
  }

  const filteredLogs = logs.filter((log) => {
    if (!searchLog) return true
    return log.toLowerCase().includes(searchLog.toLowerCase())
  })

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-4 sm:p-8 space-y-6 text-left selection:bg-orange-500 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed top-5 right-5 z-50 text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 animate-in fade-in duration-200 border ${
          toastMessage.type === 'error'
            ? 'bg-rose-950 border-rose-800 text-rose-200'
            : 'bg-emerald-950 border-emerald-800 text-emerald-200'
        }`}>
          {toastMessage.type === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <Link to="/go" className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <Terminal className="w-6 h-6 text-[#FD6D00]" />
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight font-heading">
                Console Développeur &amp; Observabilité
              </h1>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FD6D00]/20 text-[#FD6D00] border border-[#FD6D00]/30">
              Rôle technique ({user?.role || 'dev'})
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 pl-11">
            Surveillance en direct des performances de l&apos;API, connectivité base de données et diagnostic des exceptions (autorisation vérifiée côté serveur).
          </p>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-2 flex-wrap pl-11 md:pl-0">
          <button
            onClick={() => { fetchHealth(); fetchLogs(logFilter) }}
            disabled={loadingHealth || loadingLogs}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-bold border border-slate-800 transition-colors flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingHealth || loadingLogs ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          <button
            onClick={handleClearCache}
            disabled={actionLoading === 'cache'}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-amber-950 text-amber-300 hover:text-amber-200 text-xs font-bold border border-amber-900/50 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {actionLoading === 'cache' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Layers className="w-3.5 h-3.5" />}
            <span>Purger les Caches</span>
          </button>

          <button
            onClick={handleClearLogs}
            disabled={actionLoading === 'clearLogs'}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-rose-950 text-rose-300 hover:text-rose-200 text-xs font-bold border border-rose-900/50 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {actionLoading === 'clearLogs' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            <span>Vider Logs</span>
          </button>
        </div>
      </div>

      {/* Health Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Database Status */}
        <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">Base de données</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black text-white font-mono">
              {health?.database?.status === 'ok' ? 'Opérationnelle' : 'Erreur'}
            </span>
            <span className="text-xs text-emerald-400 font-mono font-bold">
              {health?.database?.latency_ms ?? 0} ms
            </span>
          </div>
          <p className="text-[11px] text-slate-400 font-mono">
            Pilote : {health?.environment?.db_connection || 'N/A'}
          </p>
        </div>

        {/* Card 2: Runtime Engine */}
        <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">Runtime &amp; Framework</span>
            <Server className="w-4 h-4 text-blue-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black text-white font-mono">PHP {health?.php_version?.split('-')[0] || '8.3'}</span>
          </div>
          <p className="text-[11px] text-slate-400 font-mono">
            Laravel {health?.laravel_version || '11'} • Env: {health?.environment?.app_env || 'production'}
          </p>
        </div>

        {/* Card 3: Connecteurs & Gateways */}
        <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">Passerelles &amp; Cloud</span>
            <ShieldCheck className="w-4 h-4 text-orange-400" />
          </div>
          <div className="flex items-center gap-3 pt-1">
            <span className={`inline-flex items-center gap-1 text-xs font-mono font-bold ${
              health?.environment?.saspay_configured ? 'text-emerald-400' : 'text-slate-500'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${health?.environment?.saspay_configured ? 'bg-emerald-400' : 'bg-slate-500'}`}></span>
              SasPay
            </span>
            <span className={`inline-flex items-center gap-1 text-xs font-mono font-bold ${
              health?.environment?.kkiapay_configured ? 'text-emerald-400' : 'text-slate-500'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${health?.environment?.kkiapay_configured ? 'bg-emerald-400' : 'bg-slate-500'}`}></span>
              Kkiapay
            </span>
            <span className={`inline-flex items-center gap-1 text-xs font-mono font-bold ${
              health?.environment?.cloudinary_ready ? 'text-emerald-400' : 'text-slate-500'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${health?.environment?.cloudinary_ready ? 'bg-emerald-400' : 'bg-slate-500'}`}></span>
              Cloudinary
            </span>
          </div>
          <p className="text-[11px] text-slate-400 font-mono">
            WebPush : {health?.environment?.webpush_ready ? 'VAPID configuré' : 'Non configuré'}
          </p>
        </div>

        {/* Card 4: Données Référencées */}
        <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">Volumes Métier</span>
            <Activity className="w-4 h-4 text-purple-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black text-white font-mono">{health?.stats?.services_count ?? 150}</span>
            <span className="text-xs text-slate-400 font-mono">prestations</span>
          </div>
          <p className="text-[11px] text-slate-400 font-mono">
            {health?.stats?.users_count ?? 0} utilisateurs • {health?.stats?.orders_count ?? 0} commandes
          </p>
        </div>
      </div>

      {/* Terminal Logs Viewer */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        {/* Terminal Header & Toolbar */}
        <div className="bg-slate-900 px-5 py-3.5 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-rose-500/80"></span>
              <span className="w-3 h-3 rounded-full bg-amber-500/80"></span>
              <span className="w-3 h-3 rounded-full bg-emerald-500/80"></span>
            </div>
            <span className="text-xs font-mono font-bold text-slate-300">
              laravel.log — {filteredLogs.length} ligne(s)
            </span>
          </div>

          {/* Level Filter & Search Bar */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800">
              {['ALL', 'ERROR', 'WARNING', 'INFO'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => { setLogFilter(lvl); fetchLogs(lvl) }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors ${
                    logFilter === lvl
                      ? 'bg-[#FD6D00] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filtrer texte..."
                value={searchLog}
                onChange={(e) => setSearchLog(e.target.value)}
                className="bg-slate-950 text-slate-200 text-xs rounded-xl pl-8 pr-3 py-1.5 border border-slate-800 focus:outline-none focus:border-[#FD6D00] font-mono w-44"
              />
            </div>

            {/* Auto refresh toggle */}
            <button
              onClick={() => setAutoRefresh((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold border transition-colors flex items-center gap-1.5 ${
                autoRefresh
                  ? 'bg-emerald-950 border-emerald-700 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${autoRefresh ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`}></span>
              <span>Live (5s)</span>
            </button>
          </div>
        </div>

        {/* Terminal Body */}
        <div
          ref={logsContainerRef}
          className="p-4 sm:p-6 font-mono text-xs overflow-x-auto max-h-[600px] overflow-y-auto space-y-1.5 bg-black/60 scrollbar-thin scrollbar-thumb-slate-800"
        >
          {loadingLogs ? (
            <div className="py-16 text-center text-slate-500 flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#FD6D00]" />
              <span>Chargement du journal d&apos;événements...</span>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-16 text-center text-slate-500">
              <Check className="w-6 h-6 mx-auto mb-2 text-emerald-500" />
              <span>Aucun log correspondant. Le serveur fonctionne sans incident.</span>
            </div>
          ) : (
            filteredLogs.map((line, idx) => {
              const isError = line.includes('.ERROR') || line.includes('exception') || line.includes('Stack trace')
              const isWarning = line.includes('.WARNING')
              const isInfo = line.includes('.INFO')

              return (
                <div
                  key={idx}
                  className={`p-2 rounded-lg font-mono text-[11px] leading-relaxed break-all transition-colors ${
                    isError
                      ? 'bg-rose-950/40 text-rose-200 border-l-2 border-rose-500'
                      : isWarning
                      ? 'bg-amber-950/40 text-amber-200 border-l-2 border-amber-500'
                      : isInfo
                      ? 'bg-slate-900/60 text-slate-300 border-l-2 border-blue-500'
                      : 'text-slate-400 hover:bg-slate-900/40'
                  }`}
                >
                  <span className="text-slate-600 select-none mr-2 font-mono">{idx + 1}</span>
                  {line}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
