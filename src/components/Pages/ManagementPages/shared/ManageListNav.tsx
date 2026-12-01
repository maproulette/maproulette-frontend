import { Link } from '@tanstack/react-router'
import { useIntl } from '@/i18n'

const LINK =
  'whitespace-nowrap rounded-full px-3.5 py-1.5 font-medium transition-colors aria-[current=page]:bg-accent aria-[current=page]:text-accent-fg'

/** Switches between the challenge and project lists. Looks like `TabsList`, but links. */
export const ManageListNav = () => {
  const { t } = useIntl()

  return (
    <nav className="inline-flex shrink-0 items-center rounded-full bg-black/5 text-fg-muted text-sm dark:bg-white/5">
      <Link to="/manage/challenges" className={LINK}>
        {t({ id: 'common.challenges', defaultMessage: 'Challenges' })}
      </Link>
      <Link to="/manage/projects" className={LINK}>
        {t({ id: 'common.projects', defaultMessage: 'Projects' })}
      </Link>
    </nav>
  )
}
