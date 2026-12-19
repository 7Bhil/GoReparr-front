import { api, getToken } from '@/services/api'

const DEFAULT_API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api/v1'

export function triggerBlobDownload(blob, filename) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function buildCsvBlob(headers = [], rows = []) {
  const escapeCell = (val) => {
    const str = String(val ?? '')
    return `"${str.replace(/"/g, '""')}"`
  }
  const lines = [
    headers.map(escapeCell).join(';'),
    ...rows.map((row) => row.map(escapeCell).join(';')),
  ]
  return new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
}

export async function downloadFinanceReport({
  endpoint,
  format = 'csv',
  filename,
  fallbackHeaders = [],
  fallbackRows = [],
  skipRemote = false,
}) {
  if (!skipRemote) {
    try {
      let blob = null
      if (typeof api.getBlob === 'function') {
        blob = await api.getBlob(`${endpoint}?format=${format}`)
      } else if (typeof fetch === 'function') {
        const token = typeof getToken === 'function' ? getToken() : null
        const res = await fetch(`${DEFAULT_API_BASE}${endpoint}?format=${format}`, {
          method: 'GET',
          credentials: 'include',
          headers: {
            Accept: format === 'pdf' ? 'application/pdf' : 'text/csv',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        })
        if (res.ok) {
          blob = await res.blob()
        }
      }

      if (blob && blob.size > 0) {
        triggerBlobDownload(blob, filename)
        return { source: 'server' }
      }
    } catch {
      // Fallback cleanly to client export when backend export endpoint returns non-blob or unavailable
    }
  }

  if (format === 'csv') {
    const csvBlob = buildCsvBlob(fallbackHeaders, fallbackRows)
    triggerBlobDownload(csvBlob, filename)
    return { source: 'client_csv' }
  }

  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print()
  }
  return { source: 'print_pdf' }
}
