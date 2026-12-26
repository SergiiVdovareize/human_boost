const LAST_VERSION_KEY = 'ha_last_seen_version'
const TOAST_ID = 'ha-update-toast'
const AUTO_HIDE_MS = 8000

/**
 * Checks whether the extension version changed since the last run and shows
 * a subtle non-blocking toast notification once per update.
 */
export async function checkAndShowUpdateNotice(currentVersion: string): Promise<void> {
  if (!currentVersion || typeof chrome === 'undefined' || !chrome.storage?.local) return

  try {
    const res = await chrome.storage.local.get(LAST_VERSION_KEY)
    const prevVersion = res?.[LAST_VERSION_KEY] ? String(res[LAST_VERSION_KEY]) : null

    if (prevVersion === currentVersion) return

    await chrome.storage.local.set({ [LAST_VERSION_KEY]: currentVersion })

    // Only show update toast when upgrading from a previously recorded version
    if (prevVersion) {
      showUpdateToast(prevVersion, currentVersion)
    }
  } catch {
    // ignore storage errors
  }
}

function showUpdateToast(prevVersion: string, currentVersion: string): void {
  if (typeof document === 'undefined' || !document.body) return
  document.getElementById(TOAST_ID)?.remove()

  const toast = document.createElement('div')
  toast.id = TOAST_ID
  toast.className = 'ha-update-toast'
  toast.setAttribute('role', 'status')

  const badge = document.createElement('div')
  badge.className = 'ha-update-toast__badge'
  badge.textContent = `v${currentVersion}`

  const content = document.createElement('div')
  content.className = 'ha-update-toast__content'

  const title = document.createElement('div')
  title.className = 'ha-update-toast__title'
  title.textContent = 'Human Boost оновлено'

  const subtitle = document.createElement('div')
  subtitle.className = 'ha-update-toast__subtitle'
  subtitle.textContent = `v${prevVersion} → v${currentVersion}`

  content.append(title, subtitle)

  const closeBtn = document.createElement('button')
  closeBtn.type = 'button'
  closeBtn.className = 'ha-update-toast__close'
  closeBtn.setAttribute('aria-label', 'Закрити')
  closeBtn.textContent = '✕'

  toast.append(badge, content, closeBtn)

  const dismiss = () => {
    toast.classList.remove('ha-update-toast--visible')
    setTimeout(() => toast.remove(), 220)
  }

  closeBtn.addEventListener('click', dismiss)
  document.body.appendChild(toast)

  requestAnimationFrame(() => {
    toast.classList.add('ha-update-toast--visible')
  })

  setTimeout(dismiss, AUTO_HIDE_MS)
}
