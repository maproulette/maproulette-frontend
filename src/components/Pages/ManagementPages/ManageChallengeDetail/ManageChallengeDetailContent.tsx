import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import {
  Calendar,
  ChevronDown,
  Clock,
  Eye,
  Gauge,
  Hammer,
  History,
  Pencil,
  Target,
  Users,
} from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import { type ChallengeV3, challengeV3Options } from '@/api/challenge'
import { ChallengeTaxonomy } from '@/components/shared/ChallengeTaxonomy'
import { MarkdownContent } from '@/components/shared/MarkdownContent'
import { StaleBadge } from '@/components/shared/StaleBadge'
import { DrawerPortalTarget } from '@/components/TaskInfoPanel/DrawerPortalContext'
import { Button } from '@/components/ui/Button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/Collapsible'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog'
import { Progress } from '@/components/ui/Progress'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/Resizable'
import { useSetBreadcrumbs, useSetPageTitle } from '@/contexts/ChromeContext'
import { useIntl } from '@/i18n'
import {
  canManage,
  cooperativeTypeId,
  DIFFICULTY_ID,
  isGlobalBbox,
  isStale,
  percentDone,
} from '@/lib/challengeV3'
import { formatDate } from '@/lib/date'
import { getDifficultyColor, getDifficultyLabel } from '@/lib/difficultyLevelData'
import { ChallengeManagersPanel } from './ChallengeManagersPanel'
import { ChallengeRecentActivity } from './ChallengeRecentActivity'
import { ChallengeStatusSection } from './ChallengeStatusSection'
import { ChallengeTasksExplorerMain } from './ChallengeTasksExplorer'

type DialogActionButtonProps = {
  icon: ReactNode
  label: string
  title: string
  children: ReactNode
}

const DialogActionButton = ({ icon, label, title, children }: DialogActionButtonProps) => (
  <Dialog>
    <DialogTrigger asChild>
      <Button variant="outline" size="sm" className="w-full justify-start gap-2 rounded-full">
        {icon}
        {label}
      </Button>
    </DialogTrigger>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
)

const StatRow = ({
  icon,
  label,
  children,
}: {
  icon: ReactNode
  label: string
  children: ReactNode
}) => (
  <div className="flex items-center justify-between">
    <span className="flex items-center gap-2 text-fg-muted">
      {icon}
      {label}
    </span>
    <span className="font-medium">{children}</span>
  </div>
)

const ChallengeStats = ({ challenge }: { challenge: ChallengeV3 }) => {
  const { t, locale } = useIntl()
  const { counts } = challenge
  const completionPercentage = percentDone(counts)

  const statusCounts: Array<{ id: string; label: string; value: number }> = [
    {
      id: 'open',
      label: t({
        id: 'manageChallengeDetail.detail.statistics.open',
        defaultMessage: 'Open',
        description: 'Tasks still waiting for a mapper',
      }),
      value: counts.open,
    },
    {
      id: 'fixed',
      label: t({ id: 'common.fixed', defaultMessage: 'Fixed' }),
      value: counts.by_resolution.fixed,
    },
    {
      id: 'notAnIssue',
      label: t({ id: 'common.notAnIssue', defaultMessage: 'Not an Issue' }),
      value: counts.by_resolution.not_an_issue,
    },
    {
      id: 'alreadyFixed',
      label: t({ id: 'common.alreadyFixed', defaultMessage: 'Already Fixed' }),
      value: counts.by_resolution.already_fixed,
    },
    {
      id: 'cantComplete',
      label: t({ id: 'common.cantComplete', defaultMessage: "Can't Complete" }),
      value: counts.by_resolution.cant_complete,
    },
    {
      id: 'closed',
      label: t({
        id: 'manageChallengeDetail.detail.statistics.closed',
        defaultMessage: 'Closed',
        description: 'Tasks the challenge author took out of the queue',
      }),
      value: counts.closed,
    },
  ]

  return (
    <div className="space-y-2 text-sm">
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-fg-muted">
            {t({
              id: 'manageChallengeDetail.detail.statistics.completion',
              defaultMessage: 'Completion',
            })}
          </span>
          <span className="font-semibold tabular-nums">{Math.round(completionPercentage)}%</span>
        </div>
        <Progress value={completionPercentage} className="h-2" />
      </div>

      <Collapsible>
        <CollapsibleTrigger className="group flex w-full items-center justify-between rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="flex items-center gap-1 text-fg-muted">
            {t({ id: 'common.tasksRemaining', defaultMessage: 'Tasks remaining' })}
            <ChevronDown
              className="h-4 w-4 opacity-70 transition-transform group-data-[state=open]:rotate-180"
              aria-hidden="true"
            />
          </span>
          <span className="font-semibold tabular-nums">
            {counts.open}
            {counts.open + counts.resolved > 0 ? (
              <span className="font-normal text-fg-muted"> / {counts.open + counts.resolved}</span>
            ) : null}
          </span>
        </CollapsibleTrigger>
        <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapse data-[state=open]:animate-expand">
          <fieldset
            aria-label={t({
              id: 'manageChallengeDetail.detail.statistics.taskCountsByStatus',
              defaultMessage: 'Task counts by status',
            })}
            className="mt-2 min-w-0 space-y-1 border-line border-l-2 pl-3"
          >
            {statusCounts.map(({ id, label, value }) => (
              <div key={id} className="flex items-center justify-between">
                <span className="text-fg-muted">{label}</span>
                <span className="font-semibold tabular-nums">{value}</span>
              </div>
            ))}
          </fieldset>
        </CollapsibleContent>
      </Collapsible>

      <StatRow
        icon={<Gauge className="h-4 w-4 opacity-70" />}
        label={t({ id: 'common.difficulty', defaultMessage: 'Difficulty' })}
      >
        <span className={getDifficultyColor(DIFFICULTY_ID[challenge.difficulty])}>
          {getDifficultyLabel(t, DIFFICULTY_ID[challenge.difficulty])}
        </span>
      </StatRow>
      <StatRow
        icon={<Calendar className="h-4 w-4 opacity-70" />}
        label={t({ id: 'common.created', defaultMessage: 'Created' })}
      >
        {formatDate(new Date(challenge.created_at), locale)}
      </StatRow>
      <StatRow
        icon={<Hammer className="h-4 w-4 opacity-70" />}
        label={t({
          id: 'manageChallengeDetail.detail.statistics.tasksUpdated',
          defaultMessage: 'Tasks updated',
          description: 'When the challenge author last uploaded its tasks',
        })}
      >
        {challenge.tasks_refreshed_at
          ? formatDate(new Date(challenge.tasks_refreshed_at), locale)
          : t({ id: 'manageChallengeDetail.detail.statistics.never', defaultMessage: 'Never' })}
      </StatRow>
      <StatRow
        icon={<Clock className="h-4 w-4 opacity-70" />}
        label={t({
          id: 'manageChallengeDetail.detail.statistics.lastActivity',
          defaultMessage: 'Last mapper activity',
          description: 'When a mapper last resolved, skipped or commented on one of its tasks',
        })}
      >
        {challenge.last_activity_at
          ? formatDate(new Date(challenge.last_activity_at), locale)
          : t({
              id: 'manageChallengeDetail.detail.statistics.noActivity',
              defaultMessage: 'None yet',
            })}
      </StatRow>
    </div>
  )
}

export const ManageChallengeDetailContent = () => {
  const { t } = useIntl()
  const { challengeId } = useParams({ from: '/_app/manage/challenge/$challengeId/' })

  const { data: challengeData, isLoading: isLoadingChallenge } = useQuery(
    challengeV3Options(Number(challengeId))
  )

  useSetPageTitle(challengeData?.name ?? null)

  const breadcrumbs = useMemo(
    () => [
      {
        label: t({ id: 'common.createManage', defaultMessage: 'create & manage' }),
        href: '/manage',
      },
      {
        label: t({ id: 'common.challenges2', defaultMessage: 'challenges' }),
        href: '/manage/challenges',
      },
      { label: challengeId, href: `/manage/challenge/${challengeId}` },
    ],
    [challengeId, t]
  )
  useSetBreadcrumbs(breadcrumbs)

  return (
    <ResizablePanelGroup direction="horizontal" className="h-full">
      <ResizablePanel defaultSize={30} minSize={20} maxSize={45}>
        <aside className="h-full min-h-0 overflow-hidden pr-4">
          <div className="relative flex h-full flex-col overflow-hidden rounded-lg border-gradient bg-panel">
            {/* Scrolls as a whole; the card itself stays put because the task
                drawer is portalled into it. */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              {/* Header */}
              <div className="px-6 pt-6 pb-3">
                <div>
                  <h1 className="inline font-bold text-base text-fg leading-tight tracking-tight">
                    {challengeData?.name}{' '}
                    <span
                      className="font-normal text-fg-muted"
                      title={t({
                        id: 'manageChallengeDetail.detail.challengeId',
                        defaultMessage: 'Challenge ID',
                      })}
                    >
                      #{challengeId}
                    </span>
                  </h1>
                  {challengeData && isStale(challengeData) && (
                    <StaleBadge
                      className="ml-2 align-text-bottom"
                      message={t({
                        id: 'manageChallengeDetail.detail.staleDescription',
                        defaultMessage:
                          "Nobody has worked on this challenge or updated its task data in over 6 months; many of its tasks may already be fixed or out of date. Update its tasks, or archive it if it's over",
                      })}
                    />
                  )}
                  {!isLoadingChallenge && challengeData && (
                    <ChallengeTaxonomy
                      challenge={{
                        cooperativeType: cooperativeTypeId(challengeData.cooperative),
                        isGlobal: isGlobalBbox(challengeData.bbox),
                      }}
                      className="ml-2 inline-flex align-text-bottom"
                    />
                  )}
                </div>
              </div>

              {challengeData?.description && (
                <div className="px-6 pb-4">
                  <MarkdownContent shortCodes className="text-pretty text-fg">
                    {challengeData.description}
                  </MarkdownContent>
                </div>
              )}

              {challengeData && (
                <div className="px-6 pb-4">
                  <ChallengeStats challenge={challengeData} />
                </div>
              )}

              <div className="border-line border-t">
                <div className="flex flex-col gap-2 px-6 py-4">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="w-full justify-start gap-2 rounded-full"
                  >
                    <Link to="/challenge/$challengeId" params={{ challengeId }}>
                      <Eye className="h-4 w-4" />
                      {t({
                        id: 'manageChallengeDetail.detail.viewChallengePage',
                        defaultMessage: 'View challenge page',
                      })}
                    </Link>
                  </Button>
                  <Button asChild size="sm" className="w-full justify-start gap-2 rounded-full">
                    <Link to="/manage/challenge/$challengeId/edit" params={{ challengeId }}>
                      <Pencil className="h-4 w-4" />
                      {t({ id: 'common.editChallenge', defaultMessage: 'Edit challenge' })}
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="w-full justify-start gap-2 rounded-full"
                  >
                    <Link
                      to="/manage/challenge/$challengeId/prioritization"
                      params={{ challengeId }}
                    >
                      <Target className="h-4 w-4" />
                      {t({
                        id: 'manageChallengeDetail.detail.configurePrioritization',
                        defaultMessage: 'Configure prioritization',
                      })}
                    </Link>
                  </Button>

                  {!isLoadingChallenge && challengeData?.id != null && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start gap-2 rounded-full"
                      asChild
                    >
                      <Link to="/manage/challenge/$challengeId/tasks" params={{ challengeId }}>
                        <Hammer className="h-4 w-4" />
                        {challengeData.counts.open +
                          challengeData.counts.resolved +
                          challengeData.counts.closed ===
                        0
                          ? t({ id: 'common.addTasks', defaultMessage: 'Add tasks' })
                          : t({ id: 'common.updateTasks', defaultMessage: 'Update tasks' })}
                      </Link>
                    </Button>
                  )}

                  {!isLoadingChallenge && challengeData?.id && (
                    <DialogActionButton
                      icon={<Users className="h-4 w-4" />}
                      label={t({
                        id: 'manageChallengeDetail.detail.managersLabel',
                        defaultMessage: 'Managers',
                      })}
                      title={t({
                        id: 'manageChallengeDetail.detail.managersLabel',
                        defaultMessage: 'Managers',
                      })}
                    >
                      <ChallengeManagersPanel challengeId={challengeData.id} />
                    </DialogActionButton>
                  )}

                  {!isLoadingChallenge && challengeData?.id && (
                    <DialogActionButton
                      icon={<History className="h-4 w-4" />}
                      label={t({ id: 'common.recentActivity', defaultMessage: 'Recent Activity' })}
                      title={t({ id: 'common.recentActivity', defaultMessage: 'Recent Activity' })}
                    >
                      <ChallengeRecentActivity challengeId={challengeData.id} />
                    </DialogActionButton>
                  )}
                </div>
              </div>

              {challengeData && canManage(challengeData) && (
                <div className="border-line border-t px-6 py-4">
                  <ChallengeStatusSection challenge={challengeData} />
                </div>
              )}
            </div>
            <DrawerPortalTarget />
          </div>
        </aside>
      </ResizablePanel>

      <ResizableHandle />

      <ResizablePanel defaultSize={70} minSize={40} style={{ overflow: 'visible' }}>
        <div className="flex h-full min-h-0 min-w-0 flex-col" style={{ overflow: 'visible' }}>
          <ChallengeTasksExplorerMain />
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
