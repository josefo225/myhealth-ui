import { Outlet } from 'react-router'
import { LoggedOutPage } from '../auth/LoggedOutPage.tsx'
import { NoAccessPage } from '../auth/NoAccessPage.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { hasUserRole } from '../auth/userManager.ts'

/** Around every page that needs a logged-in user with the role USER. */
export function AppLayout() {
  const user = useAuthUser()

  if (!user) {
    return <LoggedOutPage />
  }
  if (!hasUserRole(user)) {
    return <NoAccessPage email={user.profile.email ?? user.profile.sub} />
  }
  return (
    <main>
      <Outlet />
    </main>
  )
}
