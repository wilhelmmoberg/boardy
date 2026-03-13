/**
 * Scrive API client for e-signing.
 * Documentation: https://apidocs.scrive.com/
 *
 * Scrive is the Swedish market standard for digital signing.
 * Requires a valid SCRIVE_API_TOKEN environment variable.
 */

const SCRIVE_BASE_URL = process.env.SCRIVE_BASE_URL ?? 'https://api.scrive.com'
const SCRIVE_API_TOKEN = process.env.SCRIVE_API_TOKEN

interface ScriveSignatory {
  email: string
  first?: string
  last?: string
  role: 'signing_party' | 'viewer'
  sign_order?: number
}

interface ScriveDocument {
  id: string
  status: string
  title: string
  parties: Array<{ id: string; email: string; status: string }>
  file?: { main_file?: { name: string; download_url?: string } }
}

function headers() {
  return {
    'Content-Type': 'application/json',
    Authorization: `oauth_token ${SCRIVE_API_TOKEN}`,
  }
}

/**
 * Creates a new Scrive signing document from an HTML string.
 * Returns the Scrive document ID and sign URL.
 */
export async function createSigningDocument(options: {
  title: string
  htmlContent: string
  signatories: ScriveSignatory[]
}): Promise<{ documentId: string; signingUrl: string }> {
  if (!SCRIVE_API_TOKEN) {
    throw new Error('SCRIVE_API_TOKEN saknas i miljövariablerna')
  }

  // Step 1: Create document from HTML
  const createRes = await fetch(`${SCRIVE_BASE_URL}/api/v2/documents/new`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      title: options.title,
      template: false,
    }),
  })
  if (!createRes.ok) {
    const err = await createRes.text()
    throw new Error(`Scrive: kunde inte skapa dokument: ${err}`)
  }
  const doc: ScriveDocument = await createRes.json()

  // Step 2: Upload the HTML as the main file
  const htmlBuffer = Buffer.from(options.htmlContent, 'utf-8')
  const formData = new FormData()
  formData.append(
    'file',
    new Blob([htmlBuffer], { type: 'text/html' }),
    `${options.title.replace(/\s+/g, '_')}.html`,
  )

  const uploadRes = await fetch(
    `${SCRIVE_BASE_URL}/api/v2/documents/${doc.id}/setfile`,
    {
      method: 'POST',
      headers: { Authorization: `oauth_token ${SCRIVE_API_TOKEN}` },
      body: formData,
    },
  )
  if (!uploadRes.ok) {
    const err = await uploadRes.text()
    throw new Error(`Scrive: kunde inte ladda upp fil: ${err}`)
  }

  // Step 3: Set signatories
  const updateRes = await fetch(
    `${SCRIVE_BASE_URL}/api/v2/documents/${doc.id}/update`,
    {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        parties: options.signatories.map((s, i) => ({
          email: s.email,
          fields: [
            { type: 'name', order: 1, value: s.first ?? '' },
            { type: 'name', order: 2, value: s.last ?? '' },
            { type: 'email', value: s.email },
          ],
          sign_order: s.sign_order ?? i + 1,
          is_author: i === 0,
          signatory_role: s.role === 'signing_party' ? 'signing_party' : 'viewer',
          delivery_method: 'email',
          confirmation_delivery_method: 'email',
          authentication_method_to_view: 'standard',
          authentication_method_to_sign: 'standard',
        })),
      }),
    },
  )
  if (!updateRes.ok) {
    const err = await updateRes.text()
    throw new Error(`Scrive: kunde inte uppdatera signatärer: ${err}`)
  }

  // Step 4: Start the signing process
  const startRes = await fetch(
    `${SCRIVE_BASE_URL}/api/v2/documents/${doc.id}/start`,
    {
      method: 'POST',
      headers: headers(),
    },
  )
  if (!startRes.ok) {
    const err = await startRes.text()
    throw new Error(`Scrive: kunde inte starta signering: ${err}`)
  }

  const started: ScriveDocument = await startRes.json()

  return {
    documentId: started.id,
    signingUrl: `https://scrive.com/d/${started.id}`,
  }
}

/**
 * Retrieves the status and download URL of a Scrive document.
 */
export async function getDocumentStatus(documentId: string): Promise<{
  status: string
  downloadUrl?: string
}> {
  if (!SCRIVE_API_TOKEN) {
    throw new Error('SCRIVE_API_TOKEN saknas i miljövariablerna')
  }

  const res = await fetch(`${SCRIVE_BASE_URL}/api/v2/documents/${documentId}`, {
    headers: headers(),
  })
  if (!res.ok) {
    throw new Error(`Scrive: kunde inte hämta dokumentstatus`)
  }
  const doc: ScriveDocument = await res.json()

  return {
    status: doc.status,
    downloadUrl: doc.file?.main_file?.download_url,
  }
}

/**
 * Downloads a signed document from Scrive.
 */
export async function downloadSignedDocument(documentId: string): Promise<Buffer> {
  if (!SCRIVE_API_TOKEN) {
    throw new Error('SCRIVE_API_TOKEN saknas i miljövariablerna')
  }

  const res = await fetch(
    `${SCRIVE_BASE_URL}/api/v2/documents/${documentId}/files/main`,
    { headers: { Authorization: `oauth_token ${SCRIVE_API_TOKEN}` } },
  )
  if (!res.ok) {
    throw new Error(`Scrive: kunde inte ladda ner signerat dokument`)
  }
  const arrayBuffer = await res.arrayBuffer()
  return Buffer.from(arrayBuffer)
}
