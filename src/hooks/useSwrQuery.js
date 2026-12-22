import { useState, useEffect, useCallback, useRef } from 'react'
import { api, getCachedResponse, subscribeApiCache, DEFAULT_STALE_TIME_MS } from '@/services/api'

/**
 * Hook Stale-While-Revalidate (SWR) léger branché sur le cache mémoire de src/services/api.js.
 * - Affiche immédiatement les données en cache lors de la navigation vers une page déjà visitée.
 * - Rafraîchit silencieusement en arrière-plan (avec déduplication des requêtes en cours).
 * - Se réactualise automatiquement après invalidation du cache (mutations, 401, logout).
 */
export function useSwrQuery(endpoint, options = {}) {
  const {
    enabled = true,
    staleTimeMs = DEFAULT_STALE_TIME_MS,
    select,
    fallbackData = null,
    revalidateOnMount = true,
  } = options

  const selectRef = useRef(select)
  selectRef.current = select
  const fallbackRef = useRef(fallbackData)
  fallbackRef.current = fallbackData

  const applySelect = useCallback((raw) => {
    if (raw === undefined || raw === null) return fallbackRef.current
    return typeof selectRef.current === 'function' ? selectRef.current(raw) : raw
  }, [])

  const initialCached = enabled && endpoint
    ? getCachedResponse(endpoint, { maxAgeMs: staleTimeMs })
    : undefined

  const [data, setData] = useState(() =>
    initialCached !== undefined ? applySelect(initialCached) : fallbackData
  )
  const [loading, setLoading] = useState(() => enabled && Boolean(endpoint) && initialCached === undefined)
  const [isValidating, setIsValidating] = useState(false)
  const [error, setError] = useState(null)

  const fetchLatest = useCallback(
    async ({ bypassCache = false, signal } = {}) => {
      if (!enabled || !endpoint) return null
      setIsValidating(true)
      try {
        const res = await api.get(endpoint, {
          signal,
          bypassCache,
          staleTimeMs: bypassCache ? 0 : staleTimeMs,
        })
        const nextData = applySelect(res)
        setData(nextData)
        setError(null)
        return nextData
      } catch (err) {
        if (!err?.isAborted) {
          setError(err)
        }
        return null
      } finally {
        setLoading(false)
        setIsValidating(false)
      }
    },
    [enabled, endpoint, staleTimeMs, applySelect]
  )

  useEffect(() => {
    if (!enabled || !endpoint) {
      setLoading(false)
      return undefined
    }

    const cached = getCachedResponse(endpoint, { maxAgeMs: staleTimeMs })
    if (cached !== undefined) {
      setData(applySelect(cached))
      setLoading(false)
    } else {
      setLoading(true)
    }

    const controller = new AbortController()
    const revalidationController = new AbortController()
    if (revalidateOnMount || cached === undefined) {
      fetchLatest({ signal: controller.signal })
    }

    const unsubscribe = subscribeApiCache((event) => {
      if (event.type === 'updated' && event.endpoint === endpoint) {
        setData(applySelect(event.data))
        setLoading(false)
      } else if (event.type === 'cleared') {
        setData(fallbackRef.current)
        setLoading(false)
        setIsValidating(false)
      } else if (
        event.type === 'invalidated' &&
        Array.isArray(event.prefixes) &&
        event.prefixes.some((prefix) => endpoint.startsWith(prefix))
      ) {
        fetchLatest({ bypassCache: true, signal: revalidationController.signal })
      }
    })

    return () => {
      controller.abort()
      revalidationController.abort()
      unsubscribe()
    }
  }, [enabled, endpoint, revalidateOnMount, fetchLatest, applySelect, staleTimeMs])

  return {
    data,
    loading,
    isValidating,
    error,
    refresh: () => fetchLatest({ bypassCache: true }),
  }
}

export default useSwrQuery
