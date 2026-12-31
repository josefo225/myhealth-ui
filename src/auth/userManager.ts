import { jwtDecode } from 'jwt-decode'
import { InMemoryWebStorage, UserManager, WebStorageStateStore, type User } from 'oidc-client-ts'
import { config } from '../config.ts'
import { logError } from './logError.ts'
import { LoginError } from './LoginError.ts'

/**
 * The app's one UserManager (gatekeeper's INTEGRATION.md, React setup). Tokens live only in memory:
 * after a reload the user is sent to gatekeeper again and its session brings them back at once.
 */
export const userManager = new UserManager({
  authority: config.gatekeeperUrl,
  client_id: config.clientId,
  redirect_uri: `${window.location.origin}/callback`,
  post_logout_redirect_uri: `${window.location.origin}/`,
  response_type: 'code',
  scope: 'openid profile email',
  automaticSilentRenew: true,
  revokeTokensOnSignout: true,
  userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
})

// The logged-in user as an external store for React (read with useAuthUser).
let currentUser: User | null = null
const listeners = new Set<() => void>()

function setCurrentUser(user: User | null) {
  currentUser = user
  listeners.forEach((listener) => listener())
}

userManager.events.addUserLoaded((user) => setCurrentUser(user))
userManager.events.addUserUnloaded(() => setCurrentUser(null))
// The refresh token no longer works (expired, revoked, access lost): the user is logged out.
userManager.events.addSilentRenewError(() => {
  void userManager.removeUser()
})

export function subscribeToUser(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getCurrentUser(): User | null {
  return currentUser
}

/**
 * Whether the access token's `roles` include USER (myhealth's role). Only for display: the token
 * is decoded, not verified; the backend checks the signature and the role on every call (403).
 */
export function hasUserRole(user: User): boolean {
  try {
    const { roles } = jwtDecode<{ roles?: unknown }>(user.access_token)
    return Array.isArray(roles) && roles.includes('USER')
  } catch {
    return false
  }
}

/**
 * Sends the browser to gatekeeper's login, coming back to `returnTo` (a path in this app). Fails with
 * a LoginError.
 */
export async function login(returnTo: string): Promise<void> {
  try {
    await userManager.signinRedirect({ state: returnTo })
  } catch (error) {
    throw new LoginError(error)
  }
}

let renewal: Promise<User | null> | null = null

/**
 * Renews the tokens with the refresh token; null if it can't. A refresh token works only once, so calls
 * at the same time share one renewal.
 */
export function renewLogin(): Promise<User | null> {
  renewal ??= renew().finally(() => {
    renewal = null
  })
  return renewal
}

async function renew(): Promise<User | null> {
  const user = await userManager.getUser()
  if (!user?.refresh_token) {
    // Without a refresh token, signinSilent would open gatekeeper in an iframe.
    return null
  }
  try {
    return await userManager.signinSilent()
  } catch (error) {
    logError('Token renewal failed', error)
    return null
  }
}

/** Revokes the tokens, ends gatekeeper's session and comes back to this app's home page. */
export function logout(): Promise<void> {
  return userManager.signoutRedirect()
}
