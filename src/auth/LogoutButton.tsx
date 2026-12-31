import { useState } from 'react'
import { t } from '../i18n/t.ts'
import { logError } from './logError.ts'
import { logout } from './userManager.ts'

/** Revokes the tokens and ends gatekeeper's session (logs out of every app). */
export function LogoutButton() {
  const [status, setStatus] = useState<'idle' | 'leaving' | 'error'>('idle')

  async function handleClick() {
    setStatus('leaving')
    try {
      await logout()
    } catch (error) {
      logError('Logout failed', error)
      setStatus('error')
    }
  }

  return (
    <>
      <button type="button" onClick={() => void handleClick()} disabled={status === 'leaving'}>
        {t('auth.logout')}
      </button>
      {status === 'error' && <p role="alert">{t('auth.logout.failed')}</p>}
    </>
  )
}
