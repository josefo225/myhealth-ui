import { useLocation, useNavigate, useNavigation } from 'react-router'
import { safeReturnPath } from '../auth/authRoutes.ts'

type OpenAgainButtonProps = {
  text: string
}

/**
 * Opens the current page again ("Try again", "Log in"): requireLogin starts a new login if there is no
 * user, and the page's loader runs again. On /callback it opens the home page: a code works only once.
 */
export function OpenAgainButton({ text }: OpenAgainButtonProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const navigation = useNavigation()

  function handleClick() {
    void navigate(safeReturnPath(location.pathname + location.search), { replace: true })
  }

  return (
    <button type="button" className="primary" onClick={handleClick} disabled={navigation.state !== 'idle'}>
      {text}
    </button>
  )
}
