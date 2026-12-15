/**
 * Worker front dédié à l'écoute périodique des notifications backend
 * hors du thread UI principal (avec repli automatique si Web Worker indisponible, ex: tests).
 */
export function startNotificationWorker({ intervalMs = 30000, onTick } = {}) {
  if (typeof onTick !== 'function') return () => {}

  let worker = null
  let fallbackTimer = null

  if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL?.createObjectURL === 'function') {
    try {
      const workerCode = `
        let timerId = null;
        self.onmessage = function(e) {
          if (e.data && e.data.type === 'START') {
            if (timerId) clearInterval(timerId);
            const ms = Number(e.data.intervalMs) || 30000;
            timerId = setInterval(() => {
              self.postMessage({ type: 'TICK', ts: Date.now() });
            }, ms);
          } else if (e.data && e.data.type === 'STOP') {
            if (timerId) clearInterval(timerId);
            timerId = null;
          }
        };
      `
      const blob = new Blob([workerCode], { type: 'application/javascript' })
      const blobUrl = URL.createObjectURL(blob)
      worker = new Worker(blobUrl)
      worker.onmessage = (event) => {
        if (event?.data?.type === 'TICK') {
          onTick()
        }
      }
      worker.postMessage({ type: 'START', intervalMs })

      return () => {
        try {
          worker.postMessage({ type: 'STOP' })
          worker.terminate()
          URL.revokeObjectURL(blobUrl)
        } catch {
          // Ignore cleanup errors
        }
      }
    } catch {
      worker = null
    }
  }

  fallbackTimer = setInterval(() => {
    onTick()
  }, intervalMs)

  return () => {
    if (fallbackTimer) clearInterval(fallbackTimer)
  }
}
