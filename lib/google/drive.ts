import { google } from 'googleapis'

function getDriveClient() {
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  )
  auth.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN })
  return google.drive({ version: 'v3', auth })
}

/**
 * Ensures a folder exists under the root Drive folder, creating it if necessary.
 * Returns the folder ID.
 */
export async function ensureFolder(name: string, parentId?: string): Promise<string> {
  const drive = getDriveClient()
  const rootFolderId = parentId ?? process.env.GOOGLE_DRIVE_FOLDER_ID!

  const res = await drive.files.list({
    q: `name='${name}' and mimeType='application/vnd.google-apps.folder' and '${rootFolderId}' in parents and trashed=false`,
    fields: 'files(id,name)',
  })

  if (res.data.files && res.data.files.length > 0) {
    return res.data.files[0].id!
  }

  const folder = await drive.files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [rootFolderId],
    },
    fields: 'id',
  })

  return folder.data.id!
}

/**
 * Uploads a file buffer to Google Drive.
 * Creates year-based folder structure automatically.
 */
export async function uploadFile(options: {
  name: string
  content: Buffer | Blob
  mimeType: string
  folderPath?: string
  year?: number
}): Promise<{ id: string; webViewLink: string }> {
  const drive = getDriveClient()
  const year = options.year ?? new Date().getFullYear()

  // Create folder structure: Root / Year / FolderPath
  let parentId = await ensureFolder(String(year))
  if (options.folderPath) {
    parentId = await ensureFolder(options.folderPath, parentId)
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Readable = require('stream').Readable as typeof import('stream').Readable
  const body = options.content instanceof Buffer ? Readable.from(options.content) : options.content

  const file = await (drive.files.create as (params: object) => Promise<{ data: { id?: string; webViewLink?: string } }>)({
    requestBody: {
      name: options.name,
      parents: [parentId],
    },
    media: { mimeType: options.mimeType, body },
    fields: 'id,webViewLink',
  })

  return {
    id: file.data.id!,
    webViewLink: file.data.webViewLink!,
  }
}

/**
 * Returns a publicly-viewable URL for a Drive file.
 */
export async function makePublic(fileId: string): Promise<void> {
  const drive = getDriveClient()
  await drive.permissions.create({
    fileId,
    requestBody: { type: 'anyone', role: 'reader' },
  })
}
