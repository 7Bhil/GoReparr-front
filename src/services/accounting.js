import { api } from './api'
import { DEFAULT_COMMISSION_RATE, TRANSACTION_STATUSES, TRANSACTION_TYPES } from './billing'
import { BENIN_TVA_RATE } from '@/utils/invoicePdf'

export const SYSCOHADA_ACCOUNTS = Object.freeze({
  BANK_MAIN: { code: '5211', label: 'Banque locale (BOA / Ecobank)', classe: 'Classe 5 (Trésorerie)' },
  MOMO_MTN: { code: '5711', label: 'Portefeuille Marchand MTN MoMo', classe: 'Classe 5 (Trésorerie)' },
  MOMO_MOOV_SASPAY: { code: '5721', label: 'Portefeuille Marchand Moov / SasPay', classe: 'Classe 5 (Trésorerie)' },
  MOMO_KKIAPAY: { code: '5731', label: 'Portefeuille Passerelle Kkiapay / Celtiis', classe: 'Classe 5 (Trésorerie)' },
  CASH: { code: '5710', label: 'Caisse Espèces', classe: 'Classe 5 (Trésorerie)' },
  ARTISAN_PAYABLE: { code: '4011', label: 'Fournisseurs Artisans (Reversements à payer)', classe: 'Classe 4 (Tiers)' },
  CLIENT_RECEIVABLE: { code: '4111', label: 'Clients GoRéparr', classe: 'Classe 4 (Tiers)' },
  TVA_COLLECTED: { code: '4431', label: 'État, TVA facturée (18% DGI Bénin)', classe: 'Classe 4 (Tiers)' },
  PLATFORM_COMMISSION: { code: '7061', label: 'Prestations de services — Commissions nettes HT', classe: 'Classe 7 (Produits)' }
})

export function resolveSyscohadaClass(accountCode) {
  const code = String(accountCode || '').trim()
  if (code.startsWith('1')) return 'Classe 1 (Capitaux)'
  if (code.startsWith('2')) return 'Classe 2 (Immobilisations)'
  if (code.startsWith('3')) return 'Classe 3 (Stocks)'
  if (code.startsWith('4')) return 'Classe 4 (Tiers)'
  if (code.startsWith('5')) return 'Classe 5 (Trésorerie)'
  if (code.startsWith('6')) return 'Classe 6 (Charges)'
  if (code.startsWith('7')) return 'Classe 7 (Produits)'
  return 'Compte Divers'
}

export function resolveTreasuryAccount(gateway = 'saspay') {
  const g = String(gateway || '').toLowerCase()
  if (g === 'bank') return SYSCOHADA_ACCOUNTS.BANK_MAIN
  if (g === 'mtn_momo') return SYSCOHADA_ACCOUNTS.MOMO_MTN
  if (g === 'kkiapay' || g === 'celtiis_cash') return SYSCOHADA_ACCOUNTS.MOMO_KKIAPAY
  if (g === 'cash') return SYSCOHADA_ACCOUNTS.CASH
  return SYSCOHADA_ACCOUNTS.MOMO_MOOV_SASPAY
}

/**
 * Génère les écritures comptables en partie double (Débit = Crédit) conformes SYSCOHADA
 * à partir d'une transaction confirmée.
 *
 * Règle sécurité : aucune écriture n'est générée pour un flux en attente, non vérifié ou échoué.
 */
export function generateJournalEntriesForTransaction(
  tx,
  { commissionRate = DEFAULT_COMMISSION_RATE, tvaRate = BENIN_TVA_RATE } = {}
) {
  if (!tx || !tx.id) return []
  const amount = Math.round(Number(tx.amount) || 0)
  if (amount <= 0) return []

  const date = tx.dateIso || new Date().toISOString().slice(0, 10)
  const piece = tx.reference || tx.orderRef || `TX-${tx.id}`
  const batchId = `AUTO-${piece}`
  const treasury = resolveTreasuryAccount(tx.gateway)

  // 1. Encaissement client validé -> Ventile Trésorerie (Débit) vs Artisan 85% + Commission HT + TVA 18% (Crédit)
  if (tx.type === TRANSACTION_TYPES.CLIENT_PAYMENT && tx.status === TRANSACTION_STATUSES.PAID) {
    const commissionTtc =
      tx.commissionAmount > 0 ? Math.min(amount, Math.round(tx.commissionAmount)) : Math.round(amount * commissionRate)
    const commissionHt = Math.round(commissionTtc / (1 + tvaRate))
    const tvaAmount = Math.max(0, commissionTtc - commissionHt)
    const artisanShare = Math.max(0, amount - commissionTtc)

    const lines = [
      {
        id: `${batchId}-1`,
        batchId,
        sourceTransactionId: String(tx.id),
        date,
        compte: treasury.code,
        libelle: `Encaissement client ${tx.clientName} (${tx.orderRef || piece})`,
        debit: amount,
        credit: 0,
        piece,
        classe: treasury.classe,
        origin: 'auto'
      }
    ]

    if (artisanShare > 0) {
      lines.push({
        id: `${batchId}-2`,
        batchId,
        sourceTransactionId: String(tx.id),
        date,
        compte: SYSCOHADA_ACCOUNTS.ARTISAN_PAYABLE.code,
        libelle: `Quote-part artisan à reverser — ${tx.artisanName}`,
        debit: 0,
        credit: artisanShare,
        piece,
        classe: SYSCOHADA_ACCOUNTS.ARTISAN_PAYABLE.classe,
        origin: 'auto'
      })
    }

    if (commissionHt > 0) {
      lines.push({
        id: `${batchId}-3`,
        batchId,
        sourceTransactionId: String(tx.id),
        date,
        compte: SYSCOHADA_ACCOUNTS.PLATFORM_COMMISSION.code,
        libelle: `Commission plateforme HT GoRéparr (${tx.orderRef || piece})`,
        debit: 0,
        credit: commissionHt,
        piece,
        classe: SYSCOHADA_ACCOUNTS.PLATFORM_COMMISSION.classe,
        origin: 'auto'
      })
    }

    if (tvaAmount > 0) {
      lines.push({
        id: `${batchId}-4`,
        batchId,
        sourceTransactionId: String(tx.id),
        date,
        compte: SYSCOHADA_ACCOUNTS.TVA_COLLECTED.code,
        libelle: `TVA collectée 18% sur commission (${tx.orderRef || piece})`,
        debit: 0,
        credit: tvaAmount,
        piece,
        classe: SYSCOHADA_ACCOUNTS.TVA_COLLECTED.classe,
        origin: 'auto'
      })
    }

    return lines
  }

  // 2. Virement artisan approuvé -> Débit 4011 (apurement dette) / Crédit Trésorerie
  if (tx.type === TRANSACTION_TYPES.ARTISAN_PAYOUT && tx.status === TRANSACTION_STATUSES.PAID) {
    return [
      {
        id: `${batchId}-1`,
        batchId,
        sourceTransactionId: String(tx.id),
        date,
        compte: SYSCOHADA_ACCOUNTS.ARTISAN_PAYABLE.code,
        libelle: `Règlement solde artisan — ${tx.artisanName}`,
        debit: amount,
        credit: 0,
        piece,
        classe: SYSCOHADA_ACCOUNTS.ARTISAN_PAYABLE.classe,
        origin: 'auto'
      },
      {
        id: `${batchId}-2`,
        batchId,
        sourceTransactionId: String(tx.id),
        date,
        compte: treasury.code,
        libelle: `Décaissement virement artisan (${piece})`,
        debit: 0,
        credit: amount,
        piece,
        classe: treasury.classe,
        origin: 'auto'
      }
    ]
  }

  // 3. Remboursement client confirmé -> Contrepassation équilibrée
  if (tx.type === TRANSACTION_TYPES.REFUND && tx.status === TRANSACTION_STATUSES.REFUNDED) {
    const commissionTtc =
      tx.commissionAmount > 0 ? Math.min(amount, Math.round(tx.commissionAmount)) : Math.round(amount * commissionRate)
    const commissionHt = Math.round(commissionTtc / (1 + tvaRate))
    const tvaAmount = Math.max(0, commissionTtc - commissionHt)
    const artisanShare = Math.max(0, amount - commissionTtc)

    const lines = []
    if (artisanShare > 0) {
      lines.push({
        id: `${batchId}-1`,
        batchId,
        sourceTransactionId: String(tx.id),
        date,
        compte: SYSCOHADA_ACCOUNTS.ARTISAN_PAYABLE.code,
        libelle: `Annulation quote-part artisan suite remboursement (${piece})`,
        debit: artisanShare,
        credit: 0,
        piece,
        classe: SYSCOHADA_ACCOUNTS.ARTISAN_PAYABLE.classe,
        origin: 'auto'
      })
    }
    if (commissionHt > 0) {
      lines.push({
        id: `${batchId}-2`,
        batchId,
        sourceTransactionId: String(tx.id),
        date,
        compte: SYSCOHADA_ACCOUNTS.PLATFORM_COMMISSION.code,
        libelle: `Extourne commission HT suite remboursement (${piece})`,
        debit: commissionHt,
        credit: 0,
        piece,
        classe: SYSCOHADA_ACCOUNTS.PLATFORM_COMMISSION.classe,
        origin: 'auto'
      })
    }
    if (tvaAmount > 0) {
      lines.push({
        id: `${batchId}-3`,
        batchId,
        sourceTransactionId: String(tx.id),
        date,
        compte: SYSCOHADA_ACCOUNTS.TVA_COLLECTED.code,
        libelle: `Régularisation TVA 18% sur remboursement (${piece})`,
        debit: tvaAmount,
        credit: 0,
        piece,
        classe: SYSCOHADA_ACCOUNTS.TVA_COLLECTED.classe,
        origin: 'auto'
      })
    }
    lines.push({
      id: `${batchId}-4`,
      batchId,
      sourceTransactionId: String(tx.id),
      date,
      compte: treasury.code,
      libelle: `Remboursement client ${tx.clientName} (${piece})`,
      debit: 0,
      credit: amount,
      piece,
      classe: treasury.classe,
      origin: 'auto'
    })
    return lines
  }

  return []
}

/**
 * Génère de façon idempotente les écritures comptables automatiques pour toutes les
 * transactions confirmées non encore comptabilisées.
 */
export function generateAutomaticJournalEntries(transactions = [], existingEntries = []) {
  const accountedTxIds = new Set(
    existingEntries
      .map((entry) => entry.sourceTransactionId || entry.source_transaction_id)
      .filter(Boolean)
      .map(String)
  )

  const newEntries = []
  let processedTransactionsCount = 0
  let skippedCount = 0

  for (const tx of transactions) {
    const txId = String(tx?.id || '')
    if (!txId || accountedTxIds.has(txId)) {
      skippedCount += 1
      continue
    }

    const generated = generateJournalEntriesForTransaction(tx)
    if (generated.length > 0) {
      newEntries.push(...generated)
      accountedTxIds.add(txId)
      processedTransactionsCount += 1
    } else {
      skippedCount += 1
    }
  }

  return {
    newEntries,
    processedTransactionsCount,
    skippedCount
  }
}

export function validateDoubleEntryBalance(entries = []) {
  const totalDebit = entries.reduce((sum, e) => sum + (Number(e.debit) || 0), 0)
  const totalCredit = entries.reduce((sum, e) => sum + (Number(e.credit) || 0), 0)
  const difference = totalDebit - totalCredit
  return {
    totalDebit,
    totalCredit,
    difference,
    isBalanced: difference === 0
  }
}

/**
 * Crée une paire d'écritures manuelles équilibrée (Débit = Crédit).
 */
export function buildManualDoubleEntry({
  date,
  debitAccount,
  creditAccount,
  amount,
  libelle,
  piece
}) {
  const numericAmount = Math.round(Number(amount) || 0)
  if (!debitAccount || !creditAccount || !libelle || numericAmount <= 0) {
    throw new Error('Veuillez renseigner les comptes Débit/Crédit, le libellé et un montant valide.')
  }
  const refPiece = piece || `MAN-${Date.now().toString().slice(-5)}`
  const batchId = `MAN-${Date.now()}`

  return [
    {
      id: `${batchId}-D`,
      batchId,
      sourceTransactionId: null,
      date: date || new Date().toISOString().slice(0, 10),
      compte: String(debitAccount).trim(),
      libelle: String(libelle).trim(),
      debit: numericAmount,
      credit: 0,
      piece: refPiece,
      classe: resolveSyscohadaClass(debitAccount),
      origin: 'manual'
    },
    {
      id: `${batchId}-C`,
      batchId,
      sourceTransactionId: null,
      date: date || new Date().toISOString().slice(0, 10),
      compte: String(creditAccount).trim(),
      libelle: String(libelle).trim(),
      debit: 0,
      credit: numericAmount,
      piece: refPiece,
      classe: resolveSyscohadaClass(creditAccount),
      origin: 'manual'
    }
  ]
}

function normalizeServerEntry(entry) {
  return {
    id: String(entry.id || entry.entry_ref || `ECR-${Date.now()}`),
    batchId: entry.batch_id || entry.batchId || null,
    sourceTransactionId: entry.source_transaction_id ? String(entry.source_transaction_id) : (entry.sourceTransactionId || null),
    date: entry.entry_date || entry.date || new Date().toISOString().slice(0, 10),
    compte: String(entry.account_code || entry.compte || ''),
    libelle: entry.label || entry.libelle || '',
    debit: Math.round(Number(entry.debit) || 0),
    credit: Math.round(Number(entry.credit) || 0),
    piece: entry.reference || entry.piece || '-',
    classe: entry.classe || resolveSyscohadaClass(entry.account_code || entry.compte),
    origin: entry.origin === 'auto' || entry.is_automatic ? 'auto' : 'manual'
  }
}

export async function fetchJournalEntries({ signal } = {}) {
  try {
    const res = await api.get('/finance/journal-entries?per_page=200', { signal, retries: 1 })
    const rawList = Array.isArray(res) ? res : (res?.entries || res?.data || [])
    return {
      source: 'server',
      entries: rawList.map(normalizeServerEntry)
    }
  } catch (err) {
    if (err?.isAborted || signal?.aborted) throw err
    if (err?.status === 404 || err?.status === 405) {
      return { source: 'local_fallback', entries: [] }
    }
    throw err
  }
}

export async function syncAutomaticJournalEntries(transactions = [], existingEntries = []) {
  const localPlan = generateAutomaticJournalEntries(transactions, existingEntries)
  if (localPlan.newEntries.length === 0) {
    return { ...localPlan, syncMode: 'up_to_date' }
  }

  try {
    const res = await api.post('/finance/journal-entries/auto-generate', {
      transaction_ids: Array.from(
        new Set(localPlan.newEntries.map((e) => e.sourceTransactionId).filter(Boolean))
      ),
      entries: localPlan.newEntries
    })
    const serverEntries = Array.isArray(res?.entries || res?.data)
      ? (res.entries || res.data).map(normalizeServerEntry)
      : localPlan.newEntries

    return {
      newEntries: serverEntries,
      processedTransactionsCount: localPlan.processedTransactionsCount,
      skippedCount: localPlan.skippedCount,
      syncMode: 'server_synced'
    }
  } catch (err) {
    if (err?.status === 404 || err?.status === 405) {
      return {
        ...localPlan,
        syncMode: 'local_preview'
      }
    }
    throw err
  }
}

export async function postManualJournalEntry(payload) {
  const pair = buildManualDoubleEntry(payload)
  try {
    const res = await api.post('/finance/journal-entries', { entries: pair })
    const serverEntries = Array.isArray(res?.entries || res?.data)
      ? (res.entries || res.data).map(normalizeServerEntry)
      : pair
    return { entries: serverEntries, syncMode: 'server_synced' }
  } catch (err) {
    if (err?.status === 404 || err?.status === 405) {
      return { entries: pair, syncMode: 'local_preview' }
    }
    throw err
  }
}

function escapeCsvCell(value) {
  let str = String(value ?? '')
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`
  }
  if (/[;"\r\n,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function journalEntriesToCsv(entries = []) {
  const headers = [
    'Réf Écriture',
    'Date',
    'Origine',
    'Compte SYSCOHADA',
    'Classe',
    'Libellé',
    'Pièce Réf.',
    'Débit (FCFA)',
    'Crédit (FCFA)'
  ]
  const rows = entries.map((e) => [
    e.id,
    e.date,
    e.origin === 'auto' ? 'Automatique' : 'Manuelle',
    e.compte,
    e.classe,
    e.libelle,
    e.piece,
    e.debit,
    e.credit
  ])
  return `\uFEFF${[headers, ...rows].map((row) => row.map(escapeCsvCell).join(';')).join('\n')}`
}
