import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { useChallengeProgress } from '@/hooks/useChallengeProgress'
import { useIntl } from '@/i18n'
import { getParentInfo } from '@/lib/challengeParent'
import { isChallengeComplete } from '@/lib/challengeStatus'
import { formatDate } from '@/lib/date'
import { getDifficultyLabel } from '@/lib/difficultyLevelData'
import { cn } from '@/lib/utils'
import type { Challenge } from '@/types/Challenge'
import { ChallengeTaxonomy } from './ChallengeTaxonomy'
import { ProgressBar } from './ProgressBar'
import { SidebarIndicator } from './SidebarIndicator'
import { StaleBadge } from './StaleBadge'

export type ChallengeCardChallenge = Pick<Challenge, 'id' | 'name'> &
  Partial<
    Pick<
      Challenge,
      | 'parent'
      | 'status'
      | 'avatarUrl'
      | 'completionMetrics'
      | 'completionPercentage'
      | 'modified'
      | 'lastTaskRefresh'
      | 'difficulty'
      | 'featured'
      | 'cooperativeType'
      | 'isGlobal'
    >
  > & { stale?: boolean }

interface ChallengeCardProps {
  challenge: ChallengeCardChallenge
  /**
   * Project name to display. Endpoints differ on whether they embed the parent
   * project or return only its id, so callers that already know the project
   * (e.g. a project's own challenge list) should pass the name explicitly.
   */
  parentName?: string
  className?: string
  actions?: React.ReactNode
  badges?: React.ReactNode
  dateLine?: React.ReactNode
  linkTo?: string
  linkParams?: Record<string, string>
  linkSearch?: Record<string, unknown>
  onLinkClick?: () => void
}

export const ChallengeCard = ({
  challenge,
  parentName,
  actions,
  badges,
  dateLine,
  className,
  linkTo,
  linkParams,
  linkSearch,
  onLinkClick,
}: ChallengeCardProps) => {
  const { t, locale } = useIntl()
  // The image url is addressed by owning team, so a challenge can carry one
  // and still have nothing to show when that team has no approved image. Space
  // for it is only reserved while it is actually rendering.
  const [imageFailed, setImageFailed] = useState(false)
  useEffect(() => setImageFailed(false), [challenge.avatarUrl])
  const showsImage = !!challenge.avatarUrl && !imageFailed
  const {
    completionPercentage,
    segments,
    total: statsTotal,
    tasksRemaining: statsRemaining,
  } = useChallengeProgress(challenge.completionMetrics)
  const metricsRemaining = challenge.completionMetrics?.tasksRemaining
  const tasksRemaining = statsRemaining > 0 ? statsRemaining : (metricsRemaining ?? 0)
  const fallbackPercentage = challenge.completionPercentage || 0
  const pct = completionPercentage || fallbackPercentage
  const totalTasks =
    statsTotal > 0
      ? statsTotal
      : pct > 0 && pct < 100
        ? Math.round(tasksRemaining / (1 - pct / 100))
        : pct >= 100
          ? 0
          : tasksRemaining
  const isComplete = isChallengeComplete(challenge, pct)
  const lastUpdated = challenge.modified || challenge.lastTaskRefresh
  const { name: embeddedParentName } = getParentInfo(challenge.parent)
  const displayParentName = parentName ?? embeddedParentName

  return (
    <div
      className={cn(
        'group stretched-link-container block overflow-hidden rounded-xl border-gradient bg-card transition-colors hover:border-gradient-strong',
        className
      )}
    >
      <SidebarIndicator
        avatarUrl={challenge.avatarUrl}
        onLoadFailure={() => setImageFailed(true)}
      />
      <div className="p-4">
        <div className={cn('mb-2 text-fg-muted text-xs', showsImage && 'mr-16')}>
          {t(
            { id: 'shared.challengeCard.project', defaultMessage: '{name}' },
            { name: displayParentName }
          )}
        </div>

        <h3
          className={cn(
            'mb-3 flex h-10 items-center font-semibold text-base text-fg leading-tight',
            showsImage && 'mr-16'
          )}
        >
          <span className="line-clamp-2">
            <Link
              to={linkTo ?? '/challenge/$challengeId'}
              params={linkParams ?? { challengeId: challenge.id.toString() }}
              search={linkSearch}
              preload={false}
              onClick={onLinkClick}
              className="stretched-link"
            >
              {challenge.name}
            </Link>
          </span>
        </h3>

        <div>
          <div className="mb-1 text-fg-muted text-xs">
            {t(
              {
                id: 'challengeCard.progress',
                defaultMessage:
                  '{count, plural, one {<b>{count, number}</b> task · <b>{percent, number, percent}</b> complete} other {<b>{count, number}</b> tasks · <b>{percent, number, percent}</b> complete}}',
              },
              {
                count: totalTasks,
                percent: pct / 100,
                b: (chunks) => <span className="font-semibold text-fg">{chunks}</span>,
              }
            )}
          </div>

          <ProgressBar
            segments={segments.length > 0 ? segments : undefined}
            percentage={segments.length > 0 ? undefined : pct}
            className="mb-3"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="flex flex-wrap items-center gap-2 text-fg-muted text-xs">
              {challenge.difficulty != null && getDifficultyLabel(t, challenge.difficulty)}
              {isComplete && (
                <Badge variant="success" className="text-xs">
                  {t({ id: 'common.completed', defaultMessage: 'Completed' })}
                </Badge>
              )}
              {challenge.stale && <StaleBadge className="relative z-10 text-xs" />}
              {badges}
              <ChallengeTaxonomy challenge={challenge} />
            </span>
            {dateLine ? (
              <span className="text-fg-muted text-xs">{dateLine}</span>
            ) : lastUpdated ? (
              <span className="text-fg-muted text-xs">
                {t(
                  { id: 'common.lastUpdated', defaultMessage: 'Last updated {date}' },
                  { date: formatDate(new Date(lastUpdated), locale) }
                )}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      {actions && (
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1">{actions}</div>
      )}
    </div>
  )
}
