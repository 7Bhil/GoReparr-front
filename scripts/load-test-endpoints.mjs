#!/usr/bin/env node
/**
 * Script de test de charge léger pour les endpoints clés des tableaux de bord,
 * commandes et notifications GoRéparr.
 *
 * Usage :
 *   LOAD_TEST_BASE_URL=https://api.goreparr.com/api/v1 \
 *   LOAD_TEST_TOKEN=<bearer_token> \
 *   LOAD_TEST_CONCURRENCY=10 \
 *   LOAD_TEST_ITERATIONS=50 \
 *   npm run test:load
 */

const BASE_URL = (process.env.LOAD_TEST_BASE_URL || 'http://localhost:8001/api/v1').replace(/\/$/, '')
const TOKEN = process.env.LOAD_TEST_TOKEN || ''
const CONCURRENCY = Math.max(1, Number(process.env.LOAD_TEST_CONCURRENCY || 5))
const ITERATIONS = Math.max(1, Number(process.env.LOAD_TEST_ITERATIONS || 20))
const TIMEOUT_MS = Math.max(1000, Number(process.env.LOAD_TEST_TIMEOUT_MS || 10000))

const TARGET_ENDPOINTS = [
  '/orders/summary',
  '/orders?per_page=25',
  '/support/complaints?per_page=25',
  '/admin/stats'
]

function percentile(sorted, p) {
  if (sorted.length === 0) return 0
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)
  return Number(sorted[idx].toFixed(1))
}

async function runEndpointBenchmark(endpoint) {
  const latencies = []
  let successCount = 0
  let errorCount = 0
  const statusCounts = {}

  let nextIndex = 0
  const worker = async () => {
    while (nextIndex < ITERATIONS) {
      nextIndex += 1
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
      const t0 = performance.now()
      try {
        const headers = { Accept: 'application/json' }
        if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`
        const res = await fetch(`${BASE_URL}${endpoint}`, {
          method: 'GET',
          headers,
          signal: controller.signal
        })
        await res.arrayBuffer()
        const elapsed = performance.now() - t0
        latencies.push(elapsed)
        statusCounts[res.status] = (statusCounts[res.status] || 0) + 1
        if (res.ok) successCount += 1
        else errorCount += 1
      } catch {
        const elapsed = performance.now() - t0
        latencies.push(elapsed)
        statusCounts.NETWORK_OR_TIMEOUT = (statusCounts.NETWORK_OR_TIMEOUT || 0) + 1
        errorCount += 1
      } finally {
        clearTimeout(timer)
      }
    }
  }

  const startWall = performance.now()
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, ITERATIONS) }, () => worker()))
  const totalSec = Math.max(0.001, (performance.now() - startWall) / 1000)

  latencies.sort((a, b) => a - b)
  return {
    endpoint,
    requests: ITERATIONS,
    concurrency: CONCURRENCY,
    rps: Number((ITERATIONS / totalSec).toFixed(1)),
    ok: successCount,
    errors: errorCount,
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    p99Ms: percentile(latencies, 99),
    statuses: statusCounts
  }
}

async function main() {
  console.log(`[GoRéparr Load Test] Base URL: ${BASE_URL} | Concurrency: ${CONCURRENCY} | Requests/endpoint: ${ITERATIONS}`)
  const results = []
  for (const endpoint of TARGET_ENDPOINTS) {
    results.push(await runEndpointBenchmark(endpoint))
  }
  console.table(results.map(({ statuses, ...rest }) => ({ ...rest, statuses: JSON.stringify(statuses) })))
}

main().catch((err) => {
  console.error('[GoRéparr Load Test] Fatal error:', err)
  process.exit(1)
})
