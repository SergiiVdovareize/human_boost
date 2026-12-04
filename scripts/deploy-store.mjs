import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const DEFAULT_EXTENSION_ID = 'ckdflipophlphgmafahobdfkbamflcok'

const cwd = process.cwd()
const args = new Set(process.argv.slice(2))
const isDryRun = args.has('--dry-run')
const isUploadOnly = args.has('--upload-only')

/**
 * Loads key=value pairs from .env.local if present (without overriding existing process.env).
 */
function loadEnvLocal() {
  const envPath = resolve(cwd, '.env.local')
  if (!existsSync(envPath)) return

  const content = readFileSync(envPath, 'utf-8')
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIdx = line.indexOf('=')
    if (eqIdx === -1) continue

    const key = line.slice(0, eqIdx).trim()
    let value = line.slice(eqIdx + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!(key in process.env)) {
      process.env[key] = value
    }
  }
}

async function getAccessToken(clientId, clientSecret, refreshToken) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  })

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })

  const data = await res.json()
  if (!res.ok || !data.access_token) {
    throw new Error(`OAuth token error (${res.status}): ${JSON.stringify(data)}`)
  }
  return data.access_token
}

async function uploadPackage(extensionId, accessToken, zipBuffer) {
  const url = `https://www.googleapis.com/upload/chromewebstore/v1.1/items/${extensionId}`
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'x-goog-api-version': '2',
      'Content-Type': 'application/zip',
    },
    body: zipBuffer,
  })

  const data = await res.json()
  if (!res.ok || data.uploadState === 'FAILURE') {
    throw new Error(`Upload failed (${res.status}): ${JSON.stringify(data)}`)
  }
  return data
}

async function publishItem(extensionId, accessToken) {
  const url = `https://www.googleapis.com/chromewebstore/v1.1/items/${extensionId}/publish`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'x-goog-api-version': '2',
      'Content-Length': '0',
    },
  })

  const data = await res.json()
  if (!res.ok) {
    throw new Error(`Publish failed (${res.status}): ${JSON.stringify(data)}`)
  }
  return data
}

async function main() {
  loadEnvLocal()

  const extensionId = process.env.CWS_EXTENSION_ID || DEFAULT_EXTENSION_ID
  const clientId = process.env.CWS_CLIENT_ID
  const clientSecret = process.env.CWS_CLIENT_SECRET
  const refreshToken = process.env.CWS_REFRESH_TOKEN

  const missing = [
    ['CWS_CLIENT_ID', clientId],
    ['CWS_CLIENT_SECRET', clientSecret],
    ['CWS_REFRESH_TOKEN', refreshToken],
  ]
    .filter(([, val]) => !val)
    .map(([name]) => name)

  if (missing.length > 0 && !isDryRun) {
    console.error(`Missing required Chrome Web Store credentials in .env.local or env: ${missing.join(', ')}`)
    console.error('See .env.example for the required variables.')
    process.exit(1)
  }

  const manifest = JSON.parse(readFileSync(resolve(cwd, 'manifest.json'), 'utf-8'))
  const version = manifest.version
  if (!version) {
    console.error('Could not read version from manifest.json')
    process.exit(1)
  }

  console.log(`Building store package for Human Boost v${version} (${extensionId})...`)
  execSync('npm run pack:store', { cwd, stdio: 'inherit' })

  const zipName = `human-boost-${version}.zip`
  const zipPath = resolve(cwd, zipName)
  if (!existsSync(zipPath)) {
    console.error(`Expected archive not found: ${zipPath}`)
    process.exit(1)
  }

  if (isDryRun) {
    console.log(`[DRY RUN] Archive ready: ${zipName}`)
    console.log(`[DRY RUN] Target extension ID: ${extensionId}`)
    console.log(`[DRY RUN] Missing credentials: ${missing.length > 0 ? missing.join(', ') : 'none'}`)
    return
  }

  const zipBuffer = readFileSync(zipPath)
  console.log('Requesting OAuth access token...')
  const accessToken = await getAccessToken(clientId, clientSecret, refreshToken)

  console.log(`Uploading ${zipName} to Chrome Web Store...`)
  const uploadResult = await uploadPackage(extensionId, accessToken, zipBuffer)
  console.log('Upload state:', uploadResult.uploadState)

  if (isUploadOnly) {
    console.log('Uploaded as draft (--upload-only). Not submitted for review.')
    return
  }

  console.log('Submitting package for review...')
  const publishResult = await publishItem(extensionId, accessToken)
  console.log('Publish status:', JSON.stringify(publishResult.status || publishResult))
  console.log(`✓ Human Boost v${version} submitted to Chrome Web Store!`)
}

main().catch((err) => {
  console.error('Deploy failed:', err instanceof Error ? err.message : err)
  process.exit(1)
})
