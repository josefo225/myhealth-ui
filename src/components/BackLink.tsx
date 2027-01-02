import { Link } from 'react-router'
import { Icon } from './Icon.tsx'

type BackLinkProps = {
  /** The list as it was, with its page and filters in the query. */
  to: string
  label: string
}

/** "Back to …", above the heading of a page below a list. */
export function BackLink({ to, label }: BackLinkProps) {
  return (
    <p>
      <Link to={to} className="button">
        <Icon name="back" />
        {label}
      </Link>
    </p>
  )
}
