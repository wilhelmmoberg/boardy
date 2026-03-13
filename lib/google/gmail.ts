import { google } from 'googleapis'

function getGmailClient() {
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  )
  auth.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN })
  return google.gmail({ version: 'v1', auth })
}

function buildMimeMessage(options: {
  to: string
  subject: string
  htmlBody: string
  from?: string
}): string {
  const from = options.from ?? process.env.GMAIL_SENDER ?? ''
  const message = [
    `From: ${from}`,
    `To: ${options.to}`,
    'Content-Type: text/html; charset=UTF-8',
    'MIME-Version: 1.0',
    `Subject: =?UTF-8?B?${Buffer.from(options.subject).toString('base64')}?=`,
    '',
    options.htmlBody,
  ].join('\n')

  return Buffer.from(message).toString('base64url')
}

/**
 * Sends an email via the association Gmail account.
 */
export async function sendEmail(options: {
  to: string
  subject: string
  htmlBody: string
}): Promise<void> {
  const gmail = getGmailClient()
  const encoded = buildMimeMessage(options)
  await gmail.users.messages.send({
    userId: 'me',
    requestBody: { raw: encoded },
  })
}

/**
 * Sends protokoll approval request emails to all attendees.
 */
export async function sendApprovalEmails(options: {
  recipients: Array<{ name: string; email: string; token: string }>
  meetingTitle: string
  protokollHtml: string
  appUrl: string
}): Promise<void> {
  const { recipients, meetingTitle, protokollHtml, appUrl } = options

  await Promise.allSettled(
    recipients.map(({ name, email, token }) => {
      const approveUrl = `${appUrl}/api/meetings/approve?token=${token}`
      const subject = `Begäran om godkännande: ${meetingTitle}`
      const htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1e293b;">Styrelsemötesprotokoll — Begäran om godkännande</h2>
          <p>Hej ${name},</p>
          <p>Protokollet från <strong>${meetingTitle}</strong> är nu redo för granskning.</p>
          <p>Vänligen granska protokollet nedan och klicka på knappen för att godkänna det.</p>

          <div style="text-align: center; margin: 32px 0;">
            <a href="${approveUrl}"
               style="background-color: #1e293b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              ✓ Godkänn protokollet
            </a>
          </div>

          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
          <h3 style="color: #475569; font-size: 14px; text-transform: uppercase;">Protokollutkast</h3>
          ${protokollHtml}
        </div>
      `
      return sendEmail({ to: email, subject, htmlBody })
    }),
  )
}

/**
 * Distributes the signed protokoll PDF to all attendees.
 */
export async function sendSignedProtokoll(options: {
  recipients: string[]
  meetingTitle: string
  driveUrl: string
}): Promise<void> {
  const { recipients, meetingTitle, driveUrl } = options
  const subject = `Justerat protokoll: ${meetingTitle}`
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1e293b;">Justerat och signerat protokoll</h2>
      <p>Protokollet från <strong>${meetingTitle}</strong> har nu signerats och justerats.</p>
      <p>
        <a href="${driveUrl}" style="color: #1e293b;">
          📄 Ladda ner signerat protokoll
        </a>
      </p>
    </div>
  `
  await Promise.allSettled(
    recipients.map((to) => sendEmail({ to, subject, htmlBody })),
  )
}
