import { Link, useLocation } from 'react-router'
import { Icon } from './Icon.tsx'
import { listSearchFrom } from './listSearch.ts'

type BackLinkProps = {
  /** The list's address, without its query. */
  to: string
  label: string
}

/** "Back to …", above the heading of a page below a list. The list opens as it was: its page and filters. */
export function BackLink({ to, label }: BackLinkProps) {
  const location = useLocation()
  return (
    <p>
      <Link to={to + listSearchFrom(location.state)} className="button">
        <Icon name="back" />
        {label}
      </Link>
    </p>
  )
}
