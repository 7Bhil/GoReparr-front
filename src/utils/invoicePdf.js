/**
 * Générateur PDF 1.4 autonome et conforme (A4, polices Helvetica/Helvetica-Bold,
 * encodage WinAnsi pour les accents français, transparence ExtGState et filigrane
 * vectoriel logo GoRéparr) pour les proformas et factures clients GoRéparr.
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
 * Normalise une commande ou une facture API en modèle de facture/proforma complet.
 * - Avant paiement (non réglée) : documentType = 'proforma' (FACTURE PROFORMA)
 * - Après paiement (réglée)     : documentType = 'invoice'  (FACTURE CLIENT acquittée)
 */
export function buildInvoiceFromOrder(order = {}, user = null) {
  const rawId = order.rawId ?? order.order_id ?? order.id ?? '0'
  const orderRef =
    order.order_ref ||
    (typeof order.id === 'string' && order.id.startsWith('GR-') ? order.id : `GR-${rawId}`)

  const isPaid = Boolean(
    order.isPaid ||
      order.paid_at ||
      order.paidAt ||
      order.payment_ref ||
      ['paid', 'payee', 'payée', 'verified'].includes(
        String(order.payment_status || order.status || '').toLowerCase()
      )
  )

  const documentType = order.documentType || (isPaid ? 'invoice' : 'proforma')
  const year = new Date(
    order.paid_at || order.paidAt || order.issued_at || order.created_at || Date.now()
  ).getFullYear()
  const refSuffix = String(orderRef).replace(/^GR-?/i, '')
  const invoiceNumber =
    order.invoice_number ||
    (documentType === 'proforma' ? `PRO-${year}-${refSuffix}` : `FAC-${year}-${refSuffix}`)

  const promoDiscount = Math.max(0, Math.round(Number(order.promo_discount_xof ?? 0) || 0))
  const discountAmount = Math.max(
    0,
    Math.round(Number(order.discount_amount ?? order.discountAmount ?? promoDiscount) || 0)
  )
  const couponCode = order.coupon_code || order.couponCode || order.promo_code || null

  const baseTtc = Math.round(
    Number(
      order.total_ttc ??
        order.amount ??
        order.numericPrice ??
        order.financials?.price ??
        order.price ??
        0
    ) || 0
  )

  // Si gross_ttc est fourni explicitement, on le conserve ; sinon si une remise est fournie
  // sur un montant déjà net (total_ttc) ou brut, on normalise proprement.
  const grossTtc =
    order.gross_ttc !== undefined
      ? Math.round(Number(order.gross_ttc) || 0)
      : order.total_ttc !== undefined && discountAmount > 0
      ? baseTtc + discountAmount
      : baseTtc

  const totalTtc =
    order.total_ttc !== undefined
      ? Math.max(0, baseTtc)
      : Math.max(0, grossTtc - discountAmount)

  const totalHt =
    order.total_ht !== undefined
      ? Math.round(Number(order.total_ht) || 0)
      : Math.round(totalTtc / (1 + BENIN_TVA_RATE))
  const tvaAmount =
    order.tva_amount !== undefined
      ? Math.round(Number(order.tva_amount) || 0)
      : Math.max(0, totalTtc - totalHt)

  const rawDate =
    order.issued_at || order.paid_at || order.paidAt || order.created_at || new Date().toISOString()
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
    [
      order.location?.neighborhood || order.neighborhood,
      order.location?.city || order.city || 'Cotonou, Bénin'
    ]
      .filter(Boolean)
      .join(', ')

  const artisanName =
    order.artisan_name ||
    order.artisan?.name ||
    order.artisan?.workshop_name ||
    order.artisan?.user?.name ||
    'Artisan certifié GoRéparr'

  const serviceLabel =
    order.service || order.service_name || order.domain || 'Prestation de dépannage à domicile'
  const description =
    order.description || 'Intervention technique réalisée via la plateforme GoRéparr'

  const items =
    Array.isArray(order.items) && order.items.length > 0
      ? order.items
      : [
          {
            label: serviceLabel,
            description,
            quantity: 1,
            unitPriceHt: Math.round(grossTtc / (1 + BENIN_TVA_RATE)),
            totalTtc: grossTtc
          }
        ]

  return {
    id: order.invoice_id || rawId,
    rawOrderId: rawId,
    documentType,
    invoiceNumber,
    orderRef,
    issuedAt: rawDate,
    issuedDateLabel,
    status: isPaid ? 'paid' : 'pending',
    statusLabel: isPaid ? 'PAYÉE — FACTURE ACQUITTÉE' : 'PROFORMA — EN ATTENTE DE RÈGLEMENT',
    paymentMethod:
      order.payment_method ||
      order.gateway ||
      (isPaid ? 'Mobile Money (SasPay / Kkiapay)' : 'Paiement après validation artisan'),
    paymentRef: order.payment_ref || order.transaction_id || (isPaid ? `TX-${orderRef}` : 'Avant règlement'),
    mecefNim: order.mecef_nim || order.emecef_code || null,
    client: {
      name: clientName,
      contact: clientContact,
      address: clientAddress
    },
    artisan: {
      name: artisanName,
      specialty:
        order.artisan?.specialty || order.artisan?.trade || order.category || 'Intervention certifiée'
    },
    items,
    currency: 'FCFA',
    tvaRate: BENIN_TVA_RATE,
    grossTtc,
    discountAmount,
    couponCode,
    totalHt,
    tvaAmount,
    totalTtc
  }
}

/**
 * Dessine l'emblème vectoriel GoRéparr (anneau G + épingle + flèche orange)
 * dans le flux de commandes PDF, centré en (0, 0) dans un repère 100x100.
 */
function buildGoReparrLogoMarkCommands(navyRgb, orangeRgb, ringStrokeWidth = 10) {
  const k = 0.55228475 // constante Bézier pour arc de cercle
  const r = 36
  const c = (r * k).toFixed(2)
  const cmds = []

  // Cercle principal GoRéparr (arc G stylisé en bleu marine)
  cmds.push(`${navyRgb[0]} ${navyRgb[1]} ${navyRgb[2]} RG`)
  cmds.push(`${ringStrokeWidth} w 1 J 1 j`)
  cmds.push(`0 ${r} m`)
  cmds.push(`-${c} ${r} -${r} ${c} -${r} 0 c`)
  cmds.push(`-${r} -${c} -${c} -${r} 0 -${r} c`)
  cmds.push(`${c} -${r} ${r} -${c} ${r} -6 c`)
  cmds.push('S')

  // Barre horizontale intérieure du "G"
  cmds.push('4 0 m 34 0 l S')

  // Goutte / repère central en orange GoRéparr
  cmds.push(`${orangeRgb[0]} ${orangeRgb[1]} ${orangeRgb[2]} rg`)
  cmds.push('0 14 m 11 14 14 3 0 -13 c -14 3 -11 14 0 14 c f')

  // Flèche dynamique ascendante en orange GoRéparr
  cmds.push(`${orangeRgb[0]} ${orangeRgb[1]} ${orangeRgb[2]} RG`)
  cmds.push(`${Math.max(4, ringStrokeWidth * 0.65).toFixed(2)} w 1 J`)
  cmds.push('10 -28 m 38 -8 l S')
  cmds.push('26 -6 m 40 -7 l 35 -21 l S')

  return cmds
}

/**
 * Construit un document PDF 1.4 binaire valide (Uint8Array) pour une facture ou un proforma GoRéparr,
 * incluant le filigrane vectoriel officiel GoRéparr (transparence ExtGState) et les remises fidélité.
 */
export function generateInvoicePdfBytes(rawInvoice) {
  const invoice = rawInvoice?.invoiceNumber ? rawInvoice : buildInvoiceFromOrder(rawInvoice)
  const cmds = []

  const drawRect = (x, y, w, h, fillRgb = null, strokeRgb = null, lineWidth = 0.8) => {
    cmds.push('q')
    if (lineWidth) cmds.push(`${lineWidth} w`)
    if (fillRgb) cmds.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg`)
    if (strokeRgb) cmds.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG`)
    cmds.push(
      `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${
        fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S'
      }`
    )
    cmds.push('Q')
  }

  const drawText = (x, y, text, { font = 'F1', size = 10, rgb = [0.1, 0.15, 0.25] } = {}) => {
    cmds.push(
      `BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(
        2
      )} Tm (${escapePdfText(text)}) Tj ET`
    )
  }

  // Palette GoRéparr (RGB normalisé 0..1)
  const NAVY = [0.055, 0.22, 0.392] // #0E3864
  const ORANGE = [0.992, 0.427, 0.0] // #FD6D00
  const SLATE = [0.28, 0.34, 0.42]
  const DARK = [0.08, 0.12, 0.2]
  const LIGHT_BG = [0.96, 0.97, 0.985]
  const BORDER = [0.85, 0.88, 0.92]
  const EMERALD = [0.02, 0.59, 0.41]
  const AMBER = [0.85, 0.47, 0.02]
  const WHITE = [1, 1, 1]

  const isPaid = invoice.status === 'paid'

  // 1. En-tête Corporate GoRéparr + Mini-emblème vectoriel
  drawRect(0, 740, 595.28, 101.89, NAVY)
  drawRect(0, 735, 595.28, 5, ORANGE)

  // Mini logo vectoriel dans l'en-tête (à gauche de "GoRéparr Bénin")
  cmds.push('q')
  cmds.push('0.34 0 0 0.34 58 806 cm')
  cmds.push(...buildGoReparrLogoMarkCommands(WHITE, ORANGE, 11))
  cmds.push('Q')

  drawText(80, 804, 'GoRéparr Bénin', { font: 'F2', size: 22, rgb: WHITE })
  drawText(42, 782, 'Plateforme de Dépannage & Artisans Certifiés à Domicile', {
    font: 'F1',
    size: 9.5,
    rgb: [0.82, 0.88, 0.96]
  })
  drawText(42, 766, 'Porto-Novo / Cotonou, République du Bénin  |  +229 01 43 45 17 50  |  goreparr.com', {
    font: 'F1',
    size: 8.5,
    rgb: [0.75, 0.83, 0.92]
  })

  const headerTitle = isPaid ? 'FACTURE CLIENT' : 'FACTURE PROFORMA'
  drawText(392, 806, headerTitle, { font: 'F2', size: 15, rgb: WHITE })
  drawText(392, 788, `N° : ${invoice.invoiceNumber}`, {
    font: 'F2',
    size: 10,
    rgb: [1, 0.78, 0.55]
  })
  drawText(392, 773, `Date : ${invoice.issuedDateLabel}`, { font: 'F1', size: 9, rgb: WHITE })
  drawText(392, 758, `Commande : ${invoice.orderRef}`, {
    font: 'F1',
    size: 9,
    rgb: [0.82, 0.88, 0.96]
  })

  // 2. Badge Statut Paiement
  const statusRgb = isPaid ? EMERALD : AMBER
  drawRect(42, 692, 511, 28, LIGHT_BG, BORDER)
  drawText(54, 702, `Statut : ${invoice.statusLabel}`, { font: 'F2', size: 9.5, rgb: statusRgb })
  drawText(340, 702, `Réf. : ${truncateText(invoice.paymentRef, 26)}`, {
    font: 'F1',
    size: 9,
    rgb: SLATE
  })

  // 3. Blocs Client & Intervenant
  drawRect(42, 588, 248, 90, LIGHT_BG, BORDER)
  drawText(54, 661, 'FACTURÉ À (CLIENT)', { font: 'F2', size: 8.5, rgb: ORANGE })
  drawText(54, 644, truncateText(invoice.client.name, 36), { font: 'F2', size: 11, rgb: DARK })
  drawText(54, 627, `Contact : ${truncateText(invoice.client.contact, 34)}`, {
    font: 'F1',
    size: 9,
    rgb: SLATE
  })
  drawText(54, 611, `Adresse : ${truncateText(invoice.client.address, 34)}`, {
    font: 'F1',
    size: 9,
    rgb: SLATE
  })
  drawText(54, 596, `Mode : ${truncateText(invoice.paymentMethod, 36)}`, {
    font: 'F1',
    size: 8.5,
    rgb: SLATE
  })

  drawRect(305, 588, 248, 90, LIGHT_BG, BORDER)
  drawText(317, 661, 'INTERVENANT / PRESTATAIRE', { font: 'F2', size: 8.5, rgb: NAVY })
  drawText(317, 644, truncateText(invoice.artisan.name, 36), { font: 'F2', size: 11, rgb: DARK })
  drawText(317, 627, `Domaine : ${truncateText(invoice.artisan.specialty, 34)}`, {
    font: 'F1',
    size: 9,
    rgb: SLATE
  })
  drawText(317, 611, 'Facturation conforme SYSCOHADA Révisé', {
    font: 'F1',
    size: 8.5,
    rgb: SLATE
  })
  drawText(
    317,
    596,
    invoice.mecefNim ? `Code e-MECeF : ${invoice.mecefNim}` : 'Régime TVA Bénin (18% - DGI)',
    { font: 'F1', size: 8.5, rgb: SLATE }
  )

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
    drawText(52, cursorY - 12, truncateText(item.description || '', 54), {
      font: 'F1',
      size: 8.5,
      rgb: SLATE
    })
    drawText(335, cursorY, String(item.quantity || 1), { font: 'F1', size: 9.5, rgb: DARK })
    drawText(380, cursorY, formatFcfa(item.unitPriceHt ?? invoice.totalHt), {
      font: 'F1',
      size: 9.5,
      rgb: DARK
    })
    drawText(468, cursorY, formatFcfa(item.totalTtc ?? invoice.grossTtc ?? invoice.totalTtc), {
      font: 'F2',
      size: 9.5,
      rgb: DARK
    })
    cursorY -= 44
  }

  // 5. Récapitulatif HT / Remise Fidélité / TVA / TTC
  const hasDiscount = Number(invoice.discountAmount) > 0
  const summaryTop = Math.max(230, cursorY - 24)
  const boxHeight = hasDiscount ? 116 : 94

  // Tampon visuel officiel (à gauche du récapitulatif)
  const stampColor = isPaid ? EMERALD : AMBER
  drawRect(42, summaryTop - 74, 210, 56, LIGHT_BG, stampColor, 1.6)
  drawText(56, summaryTop - 38, isPaid ? 'FACTURE ACQUITTÉE' : 'DOCUMENT PROFORMA', {
    font: 'F2',
    size: 11.5,
    rgb: stampColor
  })
  drawText(
    56,
    summaryTop - 54,
    isPaid
      ? 'Règlement validé par GoRéparr Bénin'
      : 'Avant paiement — Facture finale après règlement',
    { font: 'F1', size: 8, rgb: SLATE }
  )

  drawRect(305, summaryTop - boxHeight + 8, 248, boxHeight, LIGHT_BG, BORDER)

  let lineY = summaryTop - 14
  if (hasDiscount) {
    drawText(318, lineY, 'Montant initial TTC :', { font: 'F1', size: 9, rgb: SLATE })
    drawText(456, lineY, formatFcfa(invoice.grossTtc), { font: 'F1', size: 9, rgb: DARK })
    lineY -= 19

    const promoLabel = invoice.couponCode
      ? `Remise fidélité (${truncateText(invoice.couponCode, 14)}) :`
      : 'Remise fidélité :'
    drawText(318, lineY, promoLabel, { font: 'F2', size: 8.8, rgb: EMERALD })
    drawText(456, lineY, `- ${formatFcfa(invoice.discountAmount)}`, {
      font: 'F2',
      size: 9,
      rgb: EMERALD
    })
    lineY -= 19
  }

  drawText(318, lineY, 'Sous-total HT :', { font: 'F1', size: 9.5, rgb: SLATE })
  drawText(456, lineY, formatFcfa(invoice.totalHt), { font: 'F2', size: 9.5, rgb: DARK })
  lineY -= 21

  drawText(318, lineY, 'TVA (18% - DGI Bénin) :', { font: 'F1', size: 9.5, rgb: SLATE })
  drawText(456, lineY, formatFcfa(invoice.tvaAmount), { font: 'F2', size: 9.5, rgb: DARK })

  drawRect(305, summaryTop - boxHeight + 8, 248, 32, NAVY)
  drawText(318, summaryTop - boxHeight + 20, 'NET À PAYER (TTC) :', {
    font: 'F2',
    size: 10,
    rgb: WHITE
  })
  drawText(448, summaryTop - boxHeight + 20, formatFcfa(invoice.totalTtc), {
    font: 'F2',
    size: 11,
    rgb: [1, 0.82, 0.5]
  })

  // 6. FILIGRANE VECTORIEL LOGO GORÉPARR AU CENTRE DE LA PAGE (Transparence ExtGState /GS1)
  cmds.push('q')
  cmds.push('/GS1 gs')
  // Rotation ~24° autour du centre A4 (297.6, 395) avec mise à l'échelle 2.15x
  cmds.push('1.96 0.87 -0.87 1.96 297.64 395.00 cm')
  cmds.push(...buildGoReparrLogoMarkCommands(NAVY, ORANGE, 9))
  cmds.push('Q')

  // Filigrane typographique diagonal discret sous l'emblème
  cmds.push('q')
  cmds.push('/GS1 gs')
  const watermarkLabel = isPaid ? 'GoRéparr Bénin' : 'GoRéparr — PROFORMA'
  cmds.push(
    `BT /F2 ${isPaid ? 44 : 34} Tf ${NAVY[0]} ${NAVY[1]} ${NAVY[2]} rg 0.91 0.41 -0.41 0.91 ${
      isPaid ? '155.00' : '115.00'
    } 312.00 Tm (${escapePdfText(watermarkLabel)}) Tj ET`
  )
  cmds.push('Q')

  // 7. Mentions légales & Pied de page
  drawRect(42, 68, 511, 1, BORDER)
  drawText(
    42,
    52,
    'GoRéparr Bénin SARL — Document téléchargeable depuis votre espace client GoRéparr.',
    { font: 'F2', size: 8.5, rgb: NAVY }
  )
  drawText(
    42,
    38,
    'En cas de réclamation, contactez le support 24/7 au +229 01 43 45 17 50 en précisant votre référence de commande.',
    { font: 'F1', size: 8, rgb: SLATE }
  )
  drawText(
    42,
    24,
    `Document officiel avec filigrane GoRéparr • Référence : ${invoice.invoiceNumber} • Devise : XOF (FCFA)`,
    { font: 'F1', size: 7.5, rgb: SLATE }
  )

  const contentStream = cmds.join('\n')

  // Assemblage des objets PDF 1.4 + ExtGState (/GS1 transparence filigrane) + table xref exacte
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> /ExtGState << /GS1 7 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    `6 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '7 0 obj\n<< /Type /ExtGState /ca 0.08 /CA 0.10 >>\nendobj\n'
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
