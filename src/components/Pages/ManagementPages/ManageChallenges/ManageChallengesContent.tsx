import { Link } from '@tanstack/react-router'
import {
  Archive,
  Copy,
  Hammer,
  ListChecks,
  MoreHorizontal,
  PanelLeftOpen,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import type { ChallengeV3 } from '@/api/challenge'
import {
  ChallengeStateBadges,
  ConfirmLifecycleDialog,
} from '@/components/Pages/ManagementPages/shared/ChallengeLifecycle'
import { ManageListNav } from '@/components/Pages/ManagementPages/shared/ManageListNav'
import { ChallengeCard } from '@/components/shared/ChallengeCard'
import { EntityGrid } from '@/components/shared/EntityGrid'
import { LoadMoreFooter } from '@/components/shared/LoadMoreFooter'
import { SearchBar } from '@/components/shared/SearchBar'
import { Button } from '@/components/ui/Button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu'
import { useSetHeaderActions } from '@/contexts/ChromeContext'
import { useIntl } from '@/i18n'
import { canDelete, canManage } from '@/lib/challengeV3'
import { formatDate } from '@/lib/date'
import { cn } from '@/lib/utils'
import { ManageInfoPanel } from '../shared/ManageInfoPanel'
import { ChallengeFiltersMenu } from './ChallengeFiltersMenu'
import { useManageChallengesContext } from './ManageChallengesContext'
import { toChallengeCard } from './toChallengeCard'

export const ManageChallengesContent = () => {
  const { t, locale } = useIntl()
  const {
    challenges,
    isLoading,
    isFetching,
    hasNextPage,
    loadMore,
    filters,
    setFilters,
    pendingAction,
    setPendingAction,
    togglePaused,
  } = useManageChallengesContext()

  const [showPanel, setShowPanel] = useState(true)

  useSetHeaderActions(
    <Button asChild size="sm" className="gap-1.5 rounded-full">
      <Link to="/manage/challenge/new">
        <Plus className="h-4 w-4" />
        {t({ id: 'common.createChallenge', defaultMessage: 'Create Challenge' })}
      </Link>
    </Button>
  )

  const buildChallengeActions = (challenge: ChallengeV3) => {
    const canStart = challenge.counts.open > 0 && !challenge.paused && !challenge.archived
    const canChange = canManage(challenge) && !challenge.archived
    const deletable = canDelete(challenge)
    return (
      <div className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
              <span className="sr-only">
                {t({ id: 'common.openMenu', defaultMessage: 'Open menu' })}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {canStart && (
              <DropdownMenuItem asChild>
                <Link
                  to="/challenge/$challengeId"
                  params={{ challengeId: String(challenge.id) }}
                  className="flex cursor-pointer items-center gap-2"
                >
                  <Play className="h-4 w-4" />
                  {t({ id: 'common.startChallenge', defaultMessage: 'Start challenge' })}
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link
                to="/manage/challenge/$challengeId/edit"
                params={{ challengeId: String(challenge.id) }}
                className="flex cursor-pointer items-center gap-2"
              >
                <Pencil className="h-4 w-4" />
                {t({ id: 'common.editChallenge', defaultMessage: 'Edit challenge' })}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link
                to="/manage/challenge/$challengeId/tasks"
                params={{ challengeId: String(challenge.id) }}
                className="flex cursor-pointer items-center gap-2"
              >
                <Hammer className="h-4 w-4" />
                {t({ id: 'common.updateTasks', defaultMessage: 'Update tasks' })}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                const url = `${window.location.origin}/challenge/${challenge.id}`
                void navigator.clipboard.writeText(url)
              }}
              className="flex cursor-pointer items-center gap-2"
            >
              <Copy className="h-4 w-4" />
              {t({ id: 'common.copyUrl', defaultMessage: 'Copy URL' })}
            </DropdownMenuItem>
            {(canChange || deletable) && <DropdownMenuSeparator />}
            {canChange && (
              <DropdownMenuItem
                onClick={() => togglePaused(challenge)}
                className="flex cursor-pointer items-center gap-2"
              >
                {challenge.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {challenge.paused
                  ? t({ id: 'common.resumeChallenge', defaultMessage: 'Resume challenge' })
                  : t({ id: 'common.pauseChallenge', defaultMessage: 'Pause challenge' })}
              </DropdownMenuItem>
            )}
            {canChange && (
              <DropdownMenuItem
                onClick={() => setPendingAction({ challenge, action: 'archive' })}
                className="flex cursor-pointer items-center gap-2"
              >
                <Archive className="h-4 w-4" />
                {t({ id: 'common.archiveChallenge', defaultMessage: 'Archive challenge' })}
              </DropdownMenuItem>
            )}
            {deletable && (
              <DropdownMenuItem
                onClick={() => setPendingAction({ challenge, action: 'delete' })}
                variant="destructive"
                className="flex cursor-pointer items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                {t({ id: 'common.deleteChallenge', defaultMessage: 'Delete challenge' })}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    )
  }

  return (
    <div className="h-full">
      <div
        className={cn(
          'grid h-full grid-cols-1 gap-6',
          showPanel && 'lg:grid-cols-[16rem_minmax(0,1fr)]'
        )}
      >
        {showPanel && (
          <ManageInfoPanel
            docs={[
              {
                page: 'creatingAChallenge',
                text: t({
                  id: 'manageChallenges.content.challengeCreationGuideLink',
                  defaultMessage: 'Challenge Creation Guide',
                }),
              },
              {
                page: 'taskPriorityRules',
                text: t({
                  id: 'manageChallenges.content.taskPriorityRulesLink',
                  defaultMessage: 'Task Priority Rules',
                }),
              },
            ]}
            onClose={() => setShowPanel(false)}
          />
        )}

        <div className="flex h-full min-h-0 min-w-0 flex-col">
          <div className="shrink-0 pb-4">
            <div className="flex flex-wrap items-center gap-3">
              {!showPanel && (
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  onClick={() => setShowPanel(true)}
                  title={t({ id: 'common.showPanel', defaultMessage: 'Show panel' })}
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </Button>
              )}
              <ManageListNav />
              <SearchBar
                value={filters.q ?? ''}
                onChange={(q) => setFilters({ q: q || undefined })}
                placeholder={t({
                  id: 'common.searchChallenges2',
                  defaultMessage: 'Search challenges...',
                })}
                className="w-auto min-w-48 max-w-sm flex-1 md:w-auto"
              />
              <ChallengeFiltersMenu filters={filters} onChange={setFilters} />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div
              className="grid gap-6"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))' }}
            >
              {!isLoading && (
                <EntityGrid
                  items={challenges}
                  renderItem={(challenge) => (
                    <ChallengeCard
                      challenge={toChallengeCard(challenge)}
                      parentName={challenge.owner.name}
                      linkTo="/manage/challenge/$challengeId"
                      linkParams={{ challengeId: challenge.id.toString() }}
                      actions={buildChallengeActions(challenge)}
                      badges={<ChallengeStateBadges challenge={challenge} />}
                      dateLine={
                        challenge.last_activity_at
                          ? t(
                              {
                                id: 'manageChallenges.content.lastActivity',
                                defaultMessage: 'Last activity {date}',
                                description:
                                  'When a mapper last resolved, skipped or commented on one of its tasks',
                              },
                              { date: formatDate(new Date(challenge.last_activity_at), locale) }
                            )
                          : t({
                              id: 'manageChallenges.content.noActivity',
                              defaultMessage: 'No activity yet',
                            })
                      }
                    />
                  )}
                  getItemKey={(challenge) => challenge.id}
                  emptyState={{
                    icon: ListChecks,
                    title: t({
                      id: 'common.noChallengesFound',
                      defaultMessage: 'No challenges found',
                    }),
                    actionLabel: t({
                      id: 'common.createChallenge',
                      defaultMessage: 'Create Challenge',
                    }),
                    actionTo: '/manage/challenge/new',
                  }}
                />
              )}
            </div>

            {!isLoading && challenges.length > 0 && (
              <LoadMoreFooter
                hasNextPage={hasNextPage}
                isFetching={isFetching}
                onLoadMore={loadMore}
              />
            )}
          </div>
        </div>
      </div>
      <ConfirmLifecycleDialog pending={pendingAction} onClose={() => setPendingAction(null)} />
    </div>
  )
}
