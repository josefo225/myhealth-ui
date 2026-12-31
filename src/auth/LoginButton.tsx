import { useLocation, useNavigate, useNavigation } from 'react-router'
import { safeReturnPath } from './authRoutes.ts'

type LoginButtonProps = {
  text: string
}

/**
 * Starts a new login by opening the current page again: requireLogin sends the browser to gatekeeper,
 * and a failure shows LoginFailedPage. On /callback it opens the home page: a code works only once.
 */
export function LoginButton({ text }: LoginButtonProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const navigation = useNavigation()

  function handleClick() {
    void navigate(safeReturnPath(location.pathname + location.search), { replace: true })
  }

  return (
    <button type="button" onClick={handleClick} disabled={navigation.state !== 'idle'}>
      {text}
    </button>
  )
}
