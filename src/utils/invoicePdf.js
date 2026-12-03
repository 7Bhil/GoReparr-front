/**
 * Générateur PDF 1.4 autonome et conforme (A4, polices Helvetica/Helvetica-Bold,
 * encodage WinAnsi pour les accents français) pour les factures clients GoRéparr.
 */

export const BENIN_TVA_RATE = 0.18

// Table de correspondance Unicode -> WinAnsiEncoding (octal PDF) pour les caractères français
const WIN_ANSI_MAP = {
  '€': '\\200',
  '’': "'",
  '‘': "'",
  '“': '"',
  '”': '"',
  '–': '-',
  '—': '-',
  '•': '\\225',
  'À': '\\300',
  'Â': '\\302',
  'Ç': '\\307',
  'È': '\\310',
  'É': '\\311',
  'Ê': '\\312',
  'Ë': '\\313',
  'Î': '\\316',
  'Ï': '\\317',
  'Ô': '\\324',
  'Ù': '\\331',
  'Û': '\\333',
  'Ü': '\\334',
  'à': '\\340',
  'â': '\\342',
  'ç': '\\347',
  'è': '\\350',
  'é': '\\351',
  'ê': '\\352',
  'ë': '\\353',
  'î': '\\356',
  'ï': '\\357',
  'ô': '\\364',
  'ù': '\\371',
  'û': '\\373',
  'ü': '\\374',
  '°': '\\260',
  '«': '\\253',
  '»': '\\273',
  'Œ': '\\214',
  'œ': '\\234',
  '\u00A0': ' ',
  '\u202F': ' '
}

export function escapePdfText(input) {
  const str = String(input ?? '').replace(/[\r\n\t]+/g, ' ').trim()
  let out = ''
  for (const ch of str) {
    if (ch === '\\') {
      out += '\\\\'
    } else if (ch === '(') {
      out += '\\('
    } else if (ch === ')') {
      out += '\\)'
    } else if (WIN_ANSI_MAP[ch]) {
      out += WIN_ANSI_MAP[ch]
    } else {
      const code = ch.charCodeAt(0)
      if (code >= 32 && code <= 126) {
        out += ch
      } else {
        out += ' '
      }
    }
  }
  return out
}

export function formatFcfa(amount) {
  const value = Math.round(Number(amount) || 0)
  return `${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`
}

function truncateText(text, maxLen = 58) {
  const clean = String(text || '').trim()
  if (clean.length <= maxLen) return clean
  return `${clean.slice(0, Math.max(0, maxLen - 3))}...`
}

/**
 * Normalise une commande ou une facture API en modèle de facture complet.
 */
export function buildInvoiceFromOrder(order = {}, user = null) {
  const rawId = order.rawId ?? order.order_id ?? order.id ?? '0'
  const orderRef = order.order_ref || (typeof order.id === 'string' && order.id.startsWith('GR-') ? order.id : `GR-${rawId}`)
  const year = new Date(order.paid_at || order.paidAt || order.issued_at || order.created_at || Date.now()).getFullYear()
  const invoiceNumber = order.invoice_number || `FAC-${year}-${String(orderRef).replace(/^GR-?/i, '')}`

  const totalTtc = Math.round(
    Number(order.total_ttc ?? order.amount ?? order.numericPrice ?? order.financials?.price ?? order.price ?? 0) || 0
  )
  const totalHt = order.total_ht !== undefined
    ? Math.round(Number(order.total_ht) || 0)
    : Math.round(totalTtc / (1 + BENIN_TVA_RATE))
  const tvaAmount = order.tva_amount !== undefined
    ? Math.round(Number(order.tva_amount) || 0)
    : Math.max(0, totalTtc - totalHt)

  const isPaid = Boolean(
    order.isPaid ||
    order.paid_at ||
    order.paidAt ||
    order.payment_ref ||
    ['paid', 'payee', 'payée', 'verified'].includes(String(order.payment_status || order.status || '').toLowerCase())
  )

  const rawDate = order.issued_at || order.paid_at || order.paidAt || order.created_at || new Date().toISOString()
  let issuedDateLabel = order.date || ''
  if (!issuedDateLabel || issuedDateLabel === 'Récent') {
    const parsed = new Date(rawDate)
    issuedDateLabel = Number.isNaN(parsed.getTime())
      ? new Date().toLocaleDateString('fr-FR')
      : parsed.toLocaleDateString('fr-FR')
  }

  const clientName =
    order.client_name ||
    order.client?.name ||
    user?.name ||
    user?.full_name ||
    'Client GoRéparr'
  const clientContact =
    order.client_phone ||
    order.client?.phone ||
    order.client?.email ||
    user?.phone ||
    user?.email ||
    '-'
  const clientAddress =
    order.address ||
    order.location?.full_address ||
    [order.location?.neighborhood || order.neighborhood, order.location?.city || order.city || 'Cotonou, Bénin']
      .filter(Boolean)
      .join(', ')

  const artisanName =
    order.artisan_name ||
    order.artisan?.name ||
    order.artisan?.workshop_name ||
    order.artisan?.user?.name ||
    'Artisan certifié GoRéparr'

  const serviceLabel = order.service || order.service_name || order.domain || 'Prestation de dépannage à domicile'
  const description = order.description || 'Intervention technique réalisée via la plateforme GoRéparr'

  const items = Array.isArray(order.items) && order.items.length > 0
    ? order.items
    : [
        {
          label: serviceLabel,
          description,
          quantity: 1,
          unitPriceHt: totalHt,
          totalTtc
        }
      ]

  return {
    id: order.invoice_id || rawId,
    rawOrderId: rawId,
    invoiceNumber,
    orderRef,
    issuedAt: rawDate,
    issuedDateLabel,
    status: isPaid ? 'paid' : 'pending',
    statusLabel: isPaid ? 'PAYÉE' : 'EN ATTENTE DE RÈGLEMENT',
    paymentMethod: order.payment_method || order.gateway || (isPaid ? 'Mobile Money (SasPay / Kkiapay)' : 'En attente'),
    paymentRef: order.payment_ref || order.transaction_id || (isPaid ? `TX-${orderRef}` : 'Non réglée'),
    mecefNim: order.mecef_nim || order.emecef_code || null,
    client: {
      name: clientName,
      contact: clientContact,
      address: clientAddress
    },
    artisan: {
      name: artisanName,
      specialty: order.artisan?.specialty || order.artisan?.trade || order.category || 'Intervention certifiée'
    },
    items,
    currency: 'FCFA',
    tvaRate: BENIN_TVA_RATE,
    totalHt,
    tvaAmount,
    totalTtc
  }
}

/**
 * Construit un document PDF 1.4 binaire valide (Uint8Array) pour une facture GoRéparr.
 */
export function generateInvoicePdfBytes(rawInvoice) {
  const invoice = rawInvoice?.invoiceNumber ? rawInvoice : buildInvoiceFromOrder(rawInvoice)
  const cmds = []

  const drawRect = (x, y, w, h, fillRgb = null, strokeRgb = null) => {
    if (fillRgb) cmds.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg`)
    if (strokeRgb) cmds.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG`)
    cmds.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S'}`)
  }

  const drawText = (x, y, text, { font = 'F1', size = 10, rgb = [0.1, 0.15, 0.25] } = {}) => {
    cmds.push(`BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfText(text)}) Tj ET`)
  }

  // Palette GoRéparr (RGB normalisé 0..1)
  const NAVY = [0.055, 0.22, 0.392]     // #0E3864
  const ORANGE = [0.992, 0.427, 0.0]    // #FD6D00
  const SLATE = [0.28, 0.34, 0.42]
  const DARK = [0.08, 0.12, 0.2]
  const LIGHT_BG = [0.96, 0.97, 0.985]
  const BORDER = [0.85, 0.88, 0.92]
  const EMERALD = [0.02, 0.59, 0.41]
  const AMBER = [0.85, 0.47, 0.02]
  const WHITE = [1, 1, 1]

  // 1. En-tête Corporate GoRéparr
  drawRect(0, 740, 595.28, 101.89, NAVY)
  drawRect(0, 735, 595.28, 5, ORANGE)

  drawText(42, 804, 'GoRéparr Bénin', { font: 'F2', size: 22, rgb: WHITE })
  drawText(42, 784, 'Plateforme de Dépannage & Artisans Certifiés à Domicile', { font: 'F1', size: 9.5, rgb: [0.82, 0.88, 0.96] })
  drawText(42, 767, 'Porto-Novo / Cotonou, République du Bénin  |  +229 01 43 45 17 50  |  goreparr.com', { font: 'F1', size: 8.5, rgb: [0.75, 0.83, 0.92] })

  drawText(400, 806, 'FACTURE CLIENT', { font: 'F2', size: 15, rgb: WHITE })
  drawText(400, 788, `N° : ${invoice.invoiceNumber}`, { font: 'F2', size: 10, rgb: [1, 0.78, 0.55] })
  drawText(400, 773, `Date : ${invoice.issuedDateLabel}`, { font: 'F1', size: 9, rgb: WHITE })
  drawText(400, 758, `Commande : ${invoice.orderRef}`, { font: 'F1', size: 9, rgb: [0.82, 0.88, 0.96] })

  // 2. Badge Statut Paiement
  const statusRgb = invoice.status === 'paid' ? EMERALD : AMBER
  drawRect(42, 692, 511, 28, LIGHT_BG, BORDER)
  drawText(54, 702, `Statut du règlement : ${invoice.statusLabel}`, { font: 'F2', size: 10, rgb: statusRgb })
  drawText(330, 702, `Réf. paiement : ${truncateText(invoice.paymentRef, 28)}`, { font: 'F1', size: 9, rgb: SLATE })

  // 3. Blocs Client & Intervenant
  drawRect(42, 588, 248, 90, LIGHT_BG, BORDER)
  drawText(54, 661, 'FACTURÉ À (CLIENT)', { font: 'F2', size: 8.5, rgb: ORANGE })
  drawText(54, 644, truncateText(invoice.client.name, 36), { font: 'F2', size: 11, rgb: DARK })
  drawText(54, 627, `Contact : ${truncateText(invoice.client.contact, 34)}`, { font: 'F1', size: 9, rgb: SLATE })
  drawText(54, 611, `Adresse : ${truncateText(invoice.client.address, 34)}`, { font: 'F1', size: 9, rgb: SLATE })
  drawText(54, 596, `Mode : ${truncateText(invoice.paymentMethod, 36)}`, { font: 'F1', size: 8.5, rgb: SLATE })

  drawRect(305, 588, 248, 90, LIGHT_BG, BORDER)
  drawText(317, 661, 'INTERVENANT / PRESTATAIRE', { font: 'F2', size: 8.5, rgb: NAVY })
  drawText(317, 644, truncateText(invoice.artisan.name, 36), { font: 'F2', size: 11, rgb: DARK })
  drawText(317, 627, `Domaine : ${truncateText(invoice.artisan.specialty, 34)}`, { font: 'F1', size: 9, rgb: SLATE })
  drawText(317, 611, 'Facturation conforme SYSCOHADA Révisé', { font: 'F1', size: 8.5, rgb: SLATE })
  drawText(317, 596, invoice.mecefNim ? `Code e-MECeF : ${invoice.mecefNim}` : 'Régime TVA Bénin (18% - DGI)', { font: 'F1', size: 8.5, rgb: SLATE })

  // 4. Tableau des Prestations
  drawRect(42, 540, 511, 26, NAVY)
  drawText(52, 549, 'DÉSIGNATION DE LA PRESTATION', { font: 'F2', size: 9, rgb: WHITE })
  drawText(330, 549, 'QTÉ', { font: 'F2', size: 9, rgb: WHITE })
  drawText(380, 549, 'MONTANT HT', { font: 'F2', size: 9, rgb: WHITE })
  drawText(468, 549, 'TOTAL TTC', { font: 'F2', size: 9, rgb: WHITE })

  let cursorY = 516
  const visibleItems = invoice.items.slice(0, 6)
  for (const item of visibleItems) {
    drawRect(42, cursorY - 22, 511, 44, WHITE, BORDER)
    drawText(52, cursorY + 4, truncateText(item.label, 46), { font: 'F2', size: 10, rgb: DARK })
    drawText(52, cursorY - 12, truncateText(item.description || '', 54), { font: 'F1', size: 8.5, rgb: SLATE })
    drawText(335, cursorY, String(item.quantity || 1), { font: 'F1', size: 9.5, rgb: DARK })
    drawText(380, cursorY, formatFcfa(item.unitPriceHt ?? invoice.totalHt), { font: 'F1', size: 9.5, rgb: DARK })
    drawText(468, cursorY, formatFcfa(item.totalTtc ?? invoice.totalTtc), { font: 'F2', size: 9.5, rgb: DARK })
    cursorY -= 44
  }

  // 5. Récapitulatif HT / TVA / TTC
  const summaryTop = Math.max(220, cursorY - 24)
  drawRect(320, summaryTop - 86, 233, 94, LIGHT_BG, BORDER)
  drawText(334, summaryTop - 14, 'Sous-total HT :', { font: 'F1', size: 9.5, rgb: SLATE })
  drawText(452, summaryTop - 14, formatFcfa(invoice.totalHt), { font: 'F2', size: 9.5, rgb: DARK })

  drawText(334, summaryTop - 36, 'TVA (18% - DGI Bénin) :', { font: 'F1', size: 9.5, rgb: SLATE })
  drawText(452, summaryTop - 36, formatFcfa(invoice.tvaAmount), { font: 'F2', size: 9.5, rgb: DARK })

  drawRect(320, summaryTop - 86, 233, 32, NAVY)
  drawText(334, summaryTop - 74, 'NET À PAYER (TTC) :', { font: 'F2', size: 10, rgb: WHITE })
  drawText(448, summaryTop - 74, formatFcfa(invoice.totalTtc), { font: 'F2', size: 11, rgb: [1, 0.82, 0.5] })

  // 6. Mentions légales & Pied de page
  drawRect(42, 68, 511, 1, BORDER)
  drawText(42, 52, 'GoRéparr Bénin SARL — Facture générée automatiquement par la plateforme GoRéparr.', { font: 'F2', size: 8.5, rgb: NAVY })
  drawText(42, 38, 'En cas de réclamation, contactez le support 24/7 au +229 01 43 45 17 50 en précisant votre référence de commande.', { font: 'F1', size: 8, rgb: SLATE })
  drawText(42, 24, `Document émis électroniquement • Référence : ${invoice.invoiceNumber} • Devise : XOF (FCFA)`, { font: 'F1', size: 7.5, rgb: SLATE })

  const contentStream = cmds.join('\n')

  // Assemblage des objets PDF 1.4 + table xref exacte
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    `6 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (const obj of objects) {
    offsets.push(pdf.length)
    pdf += obj
  }

  const xrefOffset = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`

  const bytes = new Uint8Array(pdf.length)
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff
  }
  return bytes
}

export function generateInvoicePdfBlob(invoice) {
  const bytes = generateInvoicePdfBytes(invoice)
  return new Blob([bytes], { type: 'application/pdf' })
}
