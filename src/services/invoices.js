import { api } from './api'
import { buildInvoiceFromOrder, generateInvoicePdfBlob } from '@/utils/invoicePdf'

/**
 * Récupère la liste des factures client.
 * 1. Tente GET /invoices (endpoint dédié backend si disponible).
 * 2. À défaut (404/405), génère automatiquement les factures à partir de GET /orders.
 */
export async function fetchClientInvoices({ user = null, signal } = {}) {
  try {
    const res = await api.get('/invoices?per_page=50', { signal, retries: 1 })
    const rawList = Array.isArray(res) ? res : (res?.invoices || res?.data || [])
    return {
      source: 'server',
      invoices: rawList.map((item) => buildInvoiceFromOrder(item, user))
    }
  } catch (err) {
    if (err?.isAborted || signal?.aborted) throw err
    if (err?.status !== 404 && err?.status !== 405) {
      throw err
    }
  }

  const ordersRes = await api.get('/orders?per_page=50', { signal, retries: 1 })
  const ordersList = Array.isArray(ordersRes) ? ordersRes : (ordersRes?.orders || ordersRes?.data || [])

  // Exclure uniquement les commandes annulées non payées
  const billableOrders = ordersList.filter((o) => {
    const st = String(o?.status || '').toLowerCase()
    const isPaid = Boolean(o?.paid_at || o?.payment_ref)
    return isPaid || (st !== 'annulee' && st !== 'annule')
  })

  return {
    source: 'orders_fallback',
    invoices: billableOrders.map((o) => buildInvoiceFromOrder(o, user))
  }
}

/**
 * Télécharge le fichier PDF réel d'une facture :
 * - Tente d'abord le PDF signé/e-MECeF du serveur (GET /invoices/:id/pdf)
 * - Si absent (404/501), génère localement un PDF 1.4 valide et déclenche son téléchargement.
 */
export async function downloadInvoicePdf(orderOrInvoice, user = null) {
  const invoice = orderOrInvoice?.invoiceNumber
    ? orderOrInvoice
    : buildInvoiceFromOrder(orderOrInvoice, user)

  let pdfBlob = null
  let source = 'client_pdf'

  if ((invoice.rawOrderId || invoice.id) && invoice.rawOrderId !== 'PROFORMA') {
    try {
      const serverBlob = await api.getBlob(`/invoices/${encodeURIComponent(invoice.id || invoice.rawOrderId)}/pdf`, {
        timeout: 8000
      })
      if (serverBlob && serverBlob.size > 0 && (!serverBlob.type || serverBlob.type.includes('pdf'))) {
        pdfBlob = serverBlob
        source = 'server_pdf'
      }
    } catch {
      // Fallback silencieux vers la génération PDF 1.4 locale
    }
  }

  if (!pdfBlob) {
    pdfBlob = generateInvoicePdfBlob(invoice)
  }

  const docPrefix = invoice.documentType === 'proforma' ? 'Proforma' : 'Facture'
  const filename = `${docPrefix}-${invoice.invoiceNumber.replace(/[^A-Za-z0-9_-]/g, '_')}.pdf`

  if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const blobUrl = URL.createObjectURL(pdfBlob)
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = filename
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(blobUrl), 3000)
  }

  return {
    invoice,
    filename,
    source,
    blob: pdfBlob
  }
}
