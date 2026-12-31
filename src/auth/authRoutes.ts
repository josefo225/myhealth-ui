import { redirect, type LoaderFunctionArgs, type MiddlewareFunction } from 'react-router'
import { login, userManager } from './userManager.ts'

/**
 * Middleware for every page but /callback: without a logged-in user, sends the browser to
 * gatekeeper's login, which brings the user back to the same page.
 */
export const requireLogin: MiddlewareFunction = async ({ request }) => {
  const user = await userManager.getUser()
  if (user && !user.expired) {
    return
  }
  const url = new URL(request.url)
  await login(url.pathname + url.search)
  // The browser is leaving for gatekeeper: never let the page render meanwhile.
  return new Promise<never>(() => {})
}

/** /callback: completes the login and goes back to the page the user was on. */
export async function callbackLoader({ request }: LoaderFunctionArgs) {
  const user = await userManager.signinRedirectCallback(request.url)
  return redirect(safeReturnPath(user.state))
}

/**
 * Only a path inside this app: the state must never send the user to another site. The browser's own
 * URL parser decides, because it also reads `/\` and a hidden tab or line break as `//`. Never
 * /callback, whose code works only once.
 */
export function safeReturnPath(state: unknown): string {
  const { origin } = window.location
  if (typeof state !== 'string' || !state.startsWith('/') || !URL.canParse(state, origin)) {
    return '/'
  }
  const url = new URL(state, origin)
  return url.origin === origin && !url.pathname.toLowerCase().startsWith('/callback') ? state : '/'
}
