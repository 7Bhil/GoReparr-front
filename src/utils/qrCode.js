/**
 * Générateur QR Code ISO/IEC 18004 (Mode Byte, Niveau ECC M, Versions 1 à 4)
 * autonome, sans dépendance externe, + dérivation du code de vérification client/artisan.
 */

const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)

;(() => {
  let x = 1
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
})()

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGeneratorPoly(degree) {
  let poly = [1]
  for (let i = 0; i < degree; i += 1) {
    const factor = [1, GF_EXP[i]]
    const next = new Array(poly.length + 1).fill(0)
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= gfMul(poly[j], factor[0])
      next[j + 1] ^= gfMul(poly[j], factor[1])
    }
    poly = next
  }
  return poly
}

function rsComputeEcc(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount)
  const buf = new Array(data.length + ecCount).fill(0)
  for (let i = 0; i < data.length; i += 1) buf[i] = data[i]
  for (let i = 0; i < data.length; i += 1) {
    const coef = buf[i]
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        buf[i + j] ^= gfMul(gen[j], coef)
      }
    }
  }
  return buf.slice(data.length)
}

// Version specs for ECC Level M: [version, size, totalDataCodewords, ecCodewordsPerBlock, numBlocks, alignmentCoords]
const VERSION_SPECS_M = [
  { version: 1, size: 21, dataBytes: 16, ecPerBlock: 10, blocks: 1, align: [] },
  { version: 2, size: 25, dataBytes: 28, ecPerBlock: 16, blocks: 1, align: [6, 18] },
  { version: 3, size: 29, dataBytes: 44, ecPerBlock: 26, blocks: 1, align: [6, 22] },
  { version: 4, size: 33, dataBytes: 64, ecPerBlock: 18, blocks: 2, align: [6, 26] },
]

// Format strings for ECC M (00) + mask 0..7, pre-masked with 0x5412 (15 bits)
const FORMAT_INFO_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
]

function encodeBytesForVersion(bytes, spec) {
  const bits = []
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1)
    }
  }

  // Byte mode indicator (0100) + 8-bit length
  pushBits(0b0100, 4)
  pushBits(bytes.length, 8)
  for (const b of bytes) pushBits(b, 8)

  const maxBits = spec.dataBytes * 8
  const terminator = Math.min(4, maxBits - bits.length)
  pushBits(0, terminator)
  while (bits.length % 8 !== 0) bits.push(0)

  const codewords = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j]
    codewords.push(byte)
  }

  const padBytes = [0xec, 0x11]
  let padIdx = 0
  while (codewords.length < spec.dataBytes) {
    codewords.push(padBytes[padIdx % 2])
    padIdx += 1
  }

  const blockDataSize = Math.floor(spec.dataBytes / spec.blocks)
  const dataBlocks = []
  const ecBlocks = []
  for (let b = 0; b < spec.blocks; b += 1) {
    const slice = codewords.slice(b * blockDataSize, (b + 1) * blockDataSize)
    dataBlocks.push(slice)
    ecBlocks.push(rsComputeEcc(slice, spec.ecPerBlock))
  }

  const interleaved = []
  for (let i = 0; i < blockDataSize; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) interleaved.push(dataBlocks[b][i])
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) interleaved.push(ecBlocks[b][i])
  }

  return interleaved
}

function buildQrBaseGrid(spec) {
  const n = spec.size
  const grid = Array.from({ length: n }, () => new Int8Array(n).fill(-1))
  const reserved = Array.from({ length: n }, () => new Uint8Array(n))

  const setModule = (r, c, val) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      grid[r][c] = val ? 1 : 0
      reserved[r][c] = 1
    }
  }

  const drawFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = r0 + r
        const cc = c0 + c
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          setModule(rr, cc, 0)
        } else if (
          r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          setModule(rr, cc, 1)
        } else {
          setModule(rr, cc, 0)
        }
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, n - 7)
  drawFinder(n - 7, 0)

  // Alignment pattern (Versions 2..4 have 1 center coordinate at [align[1], align[1]])
  if (spec.align.length >= 2) {
    const center = spec.align[1]
    for (let r = -2; r <= 2; r += 1) {
      for (let c = -2; c <= 2; c += 1) {
        const val = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0) ? 1 : 0
        setModule(center + r, center + c, val)
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i += 1) {
    if (!reserved[6][i]) setModule(6, i, i % 2 === 0 ? 1 : 0)
    if (!reserved[i][6]) setModule(i, 6, i % 2 === 0 ? 1 : 0)
  }

  // Dark module & reserve format info areas
  setModule(n - 8, 8, 1)
  for (let i = 0; i < 9; i += 1) {
    if (!reserved[8][i]) reserved[8][i] = 1
    if (!reserved[i][8]) reserved[i][8] = 1
  }
  for (let i = n - 8; i < n; i += 1) {
    if (!reserved[8][i]) reserved[8][i] = 1
    if (!reserved[i][8]) reserved[i][8] = 1
  }

  return { grid, reserved }
}

function placeFormatInfo(grid, n, maskId) {
  const fmt = FORMAT_INFO_M[maskId]
  const coords1 = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ]
  const coords2 = [
    [n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8],
    [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1],
  ]

  for (let i = 0; i < 15; i += 1) {
    const bit = (fmt >> (14 - i)) & 1
    const [r1, c1] = coords1[i]
    const [r2, c2] = coords2[i]
    grid[r1][c1] = bit
    grid[r2][c2] = bit
  }
}

function evaluatePenalty(grid, n) {
  let penalty = 0
  for (let r = 0; r < n; r += 1) {
    let run = 1
    for (let c = 1; c < n; c += 1) {
      if (grid[r][c] === grid[r][c - 1]) {
        run += 1
        if (run === 5) penalty += 3
        else if (run > 5) penalty += 1
      } else {
        run = 1
      }
    }
  }
  for (let c = 0; c < n; c += 1) {
    let run = 1
    for (let r = 1; r < n; r += 1) {
      if (grid[r][c] === grid[r - 1][c]) {
        run += 1
        if (run === 5) penalty += 3
        else if (run > 5) penalty += 1
      } else {
        run = 1
      }
    }
  }
  return penalty
}

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
]

/**
 * Génère la matrice booléenne (0/1) d'un QR Code standard scannable.
 */
export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || ''))
  // Max bytes for version 4-M is 62 (after 2-byte header)
  const clamped = bytes.slice(0, 60)
  const spec =
    VERSION_SPECS_M.find((s) => clamped.length + 2 <= s.dataBytes) ||
    VERSION_SPECS_M[VERSION_SPECS_M.length - 1]

  const allBytes = encodeBytesForVersion(clamped, spec)
  const bits = []
  for (const b of allBytes) {
    for (let i = 7; i >= 0; i -= 1) bits.push((b >> i) & 1)
  }

  const { grid: baseGrid, reserved } = buildQrBaseGrid(spec)
  const n = spec.size

  // Place data bits in standard zig-zag
  let bitIdx = 0
  let upward = true
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1
    for (let i = 0; i < n; i += 1) {
      const r = upward ? n - 1 - i : i
      for (let dc = 0; dc < 2; dc += 1) {
        const c = col - dc
        if (!reserved[r][c]) {
          baseGrid[r][c] = bitIdx < bits.length ? bits[bitIdx] : 0
          bitIdx += 1
        }
      }
    }
    upward = !upward
  }

  let bestMask = 0
  let bestPenalty = Infinity
  let bestGrid = null

  for (let maskId = 0; maskId < MASK_FNS.length; maskId += 1) {
    const candidate = baseGrid.map((row) => Int8Array.from(row))
    const maskFn = MASK_FNS[maskId]
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        if (!reserved[r][c] && maskFn(r, c)) {
          candidate[r][c] ^= 1
        }
      }
    }
    placeFormatInfo(candidate, n, maskId)
    const p = evaluatePenalty(candidate, n)
    if (p < bestPenalty) {
      bestPenalty = p
      bestMask = maskId
      bestGrid = candidate
    }
  }

  return bestGrid.map((row) => Array.from(row))
}

/**
 * Dérive un code de vérification court (ex: "GR4F92") à partir de la référence
 * de commande (et d'un code serveur si fourni) pour le contrôle artisan <-> client.
 */
export function deriveOrderVerificationCode(orderRef = '', serverCode = '') {
  if (serverCode && String(serverCode).trim()) {
    return String(serverCode).trim().toUpperCase()
  }
  const clean = String(orderRef || 'GR0').trim().toUpperCase()
  let hash = 2166136261
  for (let i = 0; i < clean.length; i += 1) {
    hash ^= clean.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  const suffix = (hash >>> 0).toString(36).toUpperCase().padStart(4, '0').slice(0, 4)
  const digits = clean.replace(/[^A-Z0-9]/g, '').slice(-2).padStart(2, '0')
  return `${digits}${suffix}`
}

export function buildOrderQrPayload({ orderRef = '', clientName = '', serverCode = '' } = {}) {
  const cleanRef = String(orderRef || 'GR-0').trim().toUpperCase()
  const code = deriveOrderVerificationCode(cleanRef, serverCode)
  const safeClient = String(clientName || 'Client').trim().slice(0, 18)
  return {
    code,
    orderRef: cleanRef,
    payload: `GOREPARR|${cleanRef}|${code}|${safeClient}`,
  }
}

export function verifyOrderQrInput(input = '', { orderRef = '', serverCode = '' } = {}) {
  const normalized = String(input || '').trim().toUpperCase()
  if (!normalized) return false
  const expected = buildOrderQrPayload({ orderRef, serverCode })
  if (normalized === expected.code) return true
  if (normalized.startsWith('GOREPARR|')) {
    const parts = normalized.split('|')
    return parts[1] === expected.orderRef && parts[2] === expected.code
  }
  return false
}
