import { ProtokollContent } from '@/types'

export const PROTOKOLL_DAGORDNING_STANDARD: string[] = [
  'Mötets öppnande',
  'Val av ordförande för mötet',
  'Val av sekreterare för mötet',
  'Val av justerare',
  'Godkännande av dagordning',
  'Genomgång av föregående protokoll',
  'Ekonomisk rapport',
  'Övriga ärenden',
  'Övriga frågor',
  'Nästa möte',
  'Mötets avslutande',
]

export function emptyProtokoll(
  foreningensNamn = '',
  organisationsnummer = '',
): ProtokollContent {
  const now = new Date()
  return {
    foreningensNamn,
    organisationsnummer,
    motesNummer: 1,
    datum: now.toISOString().split('T')[0],
    startTid: '',
    slutTid: '',
    plats: '',
    ordforande: '',
    sekreterare: '',
    justerare: [],
    narvande: [],
    foregaendeMote: '',
    dagordning: PROTOKOLL_DAGORDNING_STANDARD.map((rubrik, i) => ({
      nummer: i + 1,
      rubrik,
      diskussion: '',
      beslut: '',
    })),
    ovrigaFragor: '',
    nastaMote: '',
    signaturDatum: now.toISOString().split('T')[0],
  }
}

export function renderProtokollHTML(content: ProtokollContent): string {
  const dagordningRows = content.dagordning
    .map(
      (item) => `
      <div class="agenda-item" style="margin-bottom:20px; page-break-inside:avoid;">
        <h3 style="font-size:14px; font-weight:bold; margin-bottom:6px;">
          § ${item.nummer} ${item.rubrik}
        </h3>
        ${item.diskussion ? `<p style="margin-bottom:6px; white-space:pre-wrap;">${escapeHtml(item.diskussion)}</p>` : ''}
        ${
          item.beslut
            ? `<p style="margin-top:6px;"><strong>BESLUT:</strong> ${escapeHtml(item.beslut)}</p>`
            : ''
        }
      </div>`,
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="UTF-8">
  <title>Styrelsemötesprotokoll — ${escapeHtml(content.foreningensNamn)}</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 12px; color: #000; max-width: 800px; margin: 0 auto; padding: 40px; }
    h1 { font-size: 18px; text-align: center; margin-bottom: 4px; }
    h2 { font-size: 14px; text-align: center; margin-bottom: 20px; font-weight: normal; }
    .meta-table { width: 100%; margin-bottom: 24px; border-collapse: collapse; }
    .meta-table td { padding: 4px 8px; vertical-align: top; }
    .meta-table td:first-child { font-weight: bold; width: 40%; }
    .section { margin-bottom: 20px; }
    .signature-area { margin-top: 40px; display: flex; gap: 40px; }
    .sig-block { flex: 1; border-top: 1px solid #000; padding-top: 8px; }
  </style>
</head>
<body>
  <h1>STYRELSEMÖTESPROTOKOLL</h1>
  <h2>${escapeHtml(content.foreningensNamn)}</h2>

  <table class="meta-table">
    <tr><td>Organisationsnummer:</td><td>${escapeHtml(content.organisationsnummer)}</td></tr>
    <tr><td>Protokoll nr:</td><td>${content.motesNummer}</td></tr>
    <tr><td>Datum:</td><td>${escapeHtml(content.datum)}</td></tr>
    <tr><td>Tid:</td><td>${escapeHtml(content.startTid)} – ${escapeHtml(content.slutTid)}</td></tr>
    <tr><td>Plats:</td><td>${escapeHtml(content.plats)}</td></tr>
    <tr><td>Ordförande:</td><td>${escapeHtml(content.ordforande)}</td></tr>
    <tr><td>Sekreterare:</td><td>${escapeHtml(content.sekreterare)}</td></tr>
    <tr><td>Övriga deltagare:</td><td>${escapeHtml(content.narvande.join(', '))}</td></tr>
    <tr><td>Justerare:</td><td>${escapeHtml(content.justerare.join(', '))}</td></tr>
  </table>

  <div class="section">
    <h3 style="font-size:13px; font-weight:bold; border-bottom:1px solid #ccc; padding-bottom:4px; margin-bottom:12px;">DAGORDNING OCH BEHANDLADE ÄRENDEN</h3>
    ${dagordningRows}
  </div>

  ${
    content.ovrigaFragor
      ? `<div class="section">
    <h3 style="font-size:13px; font-weight:bold;">Övriga frågor</h3>
    <p style="white-space:pre-wrap;">${escapeHtml(content.ovrigaFragor)}</p>
  </div>`
      : ''
  }

  ${
    content.nastaMote
      ? `<div class="section">
    <p><strong>Nästa möte:</strong> ${escapeHtml(content.nastaMote)}</p>
  </div>`
      : ''
  }

  <div class="signature-area">
    <div class="sig-block">
      <p><strong>Ordförande</strong></p>
      <p>${escapeHtml(content.ordforande)}</p>
    </div>
    <div class="sig-block">
      <p><strong>Sekreterare / Protokollförare</strong></p>
      <p>${escapeHtml(content.sekreterare)}</p>
    </div>
    ${content.justerare
      .map(
        (j) => `
    <div class="sig-block">
      <p><strong>Justerare</strong></p>
      <p>${escapeHtml(j)}</p>
    </div>`,
      )
      .join('')}
  </div>

  <p style="margin-top:32px; font-size:11px; color:#666;">
    Protokollet justeras den ${escapeHtml(content.signaturDatum)}
  </p>
</body>
</html>`
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
