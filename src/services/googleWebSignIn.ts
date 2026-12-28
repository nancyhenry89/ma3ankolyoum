type GoogleCredentialResponse = { credential?: string }

type GoogleSignInClient = {
  initialize(options: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    use_fedcm_for_button: boolean
  }): void
  renderButton(container: HTMLElement, options: {
    theme: 'outline'
    size: 'large'
    text: 'continue_with'
    shape: 'rectangular'
    width: number
    locale: 'ar' | 'en'
  }): void
}

export const googleWebClientId = String(import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID ?? '').trim()

let pendingClient: Promise<GoogleSignInClient> | undefined
let initialized = false
let acceptCredential: ((response: GoogleCredentialResponse) => void) | undefined

function readClient() {
  return (window as Window & { google?: { accounts?: { id?: GoogleSignInClient } } }).google?.accounts?.id
}

export function loadGoogleSignIn() {
  const available = readClient()
  if (available) return Promise.resolve(available)
  if (pendingClient) return pendingClient

  pendingClient = new Promise<GoogleSignInClient>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true

    function finish(client?: GoogleSignInClient) {
      window.clearTimeout(timeout)
      script.onload = null
      script.onerror = null
      if (client) {
        resolve(client)
      } else {
        script.remove()
        reject(Object.assign(new Error('Could not load Google sign-in'), { code: 'account/google-client-unavailable' }))
      }
    }

    const timeout = window.setTimeout(() => finish(), 12000)
    script.onload = () => finish(readClient())
    script.onerror = () => finish()
    document.head.append(script)
  }).finally(() => { pendingClient = undefined })

  return pendingClient
}

export function renderGoogleSignIn(
  client: GoogleSignInClient,
  container: HTMLElement,
  locale: 'ar' | 'en',
  onCredential: (response: GoogleCredentialResponse) => void,
) {
  if (!initialized) {
    client.initialize({
      client_id: googleWebClientId,
      callback: response => acceptCredential?.(response),
      use_fedcm_for_button: true,
    })
    initialized = true
  }

  client.renderButton(container, {
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    width: Math.min(400, Math.floor(container.getBoundingClientRect().width)),
    locale,
  })
  acceptCredential = onCredential

  return () => {
    if (acceptCredential === onCredential) acceptCredential = undefined
  }
}
