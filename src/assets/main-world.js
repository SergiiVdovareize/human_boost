/**
 * Main World Bridge for Human Boost.
 * Runs directly in the main page context to read window.intercomSettings and expose userId.
 */
;(() => {
  let pollTimer = null

  function checkUser() {
    try {
      const uid = window.intercomSettings?.user_id
      if (uid) {
        const strUid = String(uid).trim()
        if (strUid && document.documentElement.getAttribute('data-ha-user-id') !== strUid) {
          document.documentElement.setAttribute('data-ha-user-id', strUid)
          window.dispatchEvent(new CustomEvent('ha:user-detected', { detail: { userId: strUid } }))
        }
        if (strUid && pollTimer !== null) {
          clearInterval(pollTimer)
          pollTimer = null
        }
      }
    } catch {
      // ignore
    }
  }

  checkUser()
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkUser)
  }
  window.addEventListener('load', checkUser)
  if (!document.documentElement.getAttribute('data-ha-user-id')) {
    pollTimer = setInterval(checkUser, 2000)
  }
})()
