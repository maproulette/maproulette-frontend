import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Pencil, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { projectChallengesOptions } from '@/api/project'
import { useBrowsedProjectContext } from '@/components/Pages/BrowsedProjectPage/contexts/BrowsedProjectContext'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import { ScrollArea } from '@/components/ui/ScrollArea'
import { Separator } from '@/components/ui/Separator'
import { getVisibleTotal } from '@/hooks/useChallengeProgress'
import { useIntl } from '@/i18n'
import { formatDate } from '@/lib/date'
import { logger } from '@/lib/logger'

export const ProjectDetail = () => {
  const { t, locale, formatNumber } = useIntl()
  const { project, canManage } = useBrowsedProjectContext()
  const { data: challenges = [] } = useQuery(projectChallengesOptions(project.id))

  const remainingTasks = challenges.reduce(
    (sum, c) => sum + (c.completionMetrics?.tasksRemaining ?? 0),
    0
  )
  const totalTasks = challenges.reduce((sum, c) => sum + getVisibleTotal(c.completionMetrics), 0)
  const completedTasks = totalTasks - remainingTasks
  const completionPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0

  const handleShare = async () => {
    const url = `${window.location.origin}/project/${project.id}`
    try {
      if (navigator.share) {
        await navigator.share({
          title: project.displayName || project.name,
          url,
        })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success(
          t({ id: 'common.linkCopiedToClipboard', defaultMessage: 'Link copied to clipboard' })
        )
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(url)
          toast.success(
            t({ id: 'common.linkCopiedToClipboard', defaultMessage: 'Link copied to clipboard' })
          )
        } catch (clipboardError) {
          logger.error('Error copying to clipboard', { error: clipboardError })
          toast.error(
            t({
              id: 'browsedProjectPage.projectDetail.shareError',
              defaultMessage: 'Failed to share project',
            })
          )
        }
      }
    }
  }

  return (
    <aside className="h-full min-h-0 overflow-hidden pr-2">
      <div className="flex h-full flex-col overflow-hidden rounded-lg border-gradient bg-panel">
        {/* Header */}
        <div className="space-y-2.5 px-6 pt-6 pb-4">
          {(project.featured || project.isArchived) && (
            <ul className="flex flex-wrap items-center gap-2.5">
              {project.featured && (
                <li>
                  <span className="font-medium text-highlight text-xs uppercase tracking-wide">
                    {t({ id: 'common.featured', defaultMessage: 'Featured' })}
                  </span>
                </li>
              )}
              {project.isArchived && (
                <li>
                  <span className="font-medium text-fg-muted text-xs uppercase tracking-wide">
                    {t({ id: 'common.archived', defaultMessage: 'Archived' })}
                  </span>
                </li>
              )}
            </ul>
          )}

          <h1 className="line-clamp-2 font-bold text-base text-fg leading-tight tracking-tight">
            {project.displayName || project.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0 font-medium text-fg-muted text-xs">
            <StatusBadge enabled={project.enabled || false} />
            <span className="text-fg-subtle">•</span>
            <span className="whitespace-nowrap">
              {t({ id: 'common.idNumber', defaultMessage: 'ID {id}' }, { id: project.id ?? '' })}
            </span>
            {project.owner && (
              <>
                <span className="text-fg-subtle">•</span>
                <span className="whitespace-nowrap">
                  {t(
                    {
                      id: 'browsedProjectPage.projectDetail.byOwner',
                      defaultMessage: 'by {owner}',
                    },
                    { owner: project.owner }
                  )}
                </span>
              </>
            )}
          </div>

          {/* Action button row — mirrors browse challenge panel's pill row */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {canManage && (
              <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-full">
                <Link to="/manage/project/$projectId" params={{ projectId: String(project.id) }}>
                  <Pencil className="size-4" />
                  {t({ id: 'common.manage', defaultMessage: 'Manage' })}
                </Link>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-full"
              onClick={handleShare}
            >
              <Share2 className="size-3.5" />
              {t({ id: 'common.share', defaultMessage: 'Share' })}
            </Button>
          </div>
        </div>

        {project.description && (
          <div className="border-line border-t px-6 py-4">
            <p className="text-pretty text-fg text-sm leading-relaxed">{project.description}</p>
          </div>
        )}

        {/* Scrollable stats area */}
        <div className="flex-1 border-line border-t">
          <ScrollArea className="h-full">
            <div className="space-y-4 px-6 py-4 text-sm">
              {totalTasks > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-fg">
                      {t(
                        {
                          id: 'browsedProjectPage.projectDetail.percentComplete',
                          defaultMessage: '{percent}% complete',
                        },
                        { percent: Math.round(completionPercentage) }
                      )}
                    </span>
                    <span className="text-fg-subtle">
                      {formatNumber(completedTasks)} / {formatNumber(totalTasks)}
                    </span>
                  </div>
                  <Progress value={completionPercentage} className="h-2" />
                </div>
              )}

              <Separator />

              <div className="flex items-center justify-between">
                <span className="text-fg-muted">
                  {t({ id: 'common.challenges', defaultMessage: 'Challenges' })}
                </span>
                <span className="font-semibold tabular-nums">{challenges.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-fg-muted">
                  {t({ id: 'common.tasksRemaining', defaultMessage: 'Tasks remaining' })}
                </span>
                <span className="font-semibold tabular-nums">{formatNumber(remainingTasks)}</span>
              </div>

              {(project.created || project.modified) && (
                <>
                  <Separator />
                  {project.created && (
                    <div className="flex items-center justify-between">
                      <span className="text-fg-muted">
                        {t({ id: 'common.created', defaultMessage: 'Created' })}
                      </span>
                      <span className="font-medium">
                        {formatDate(new Date(project.created), locale)}
                      </span>
                    </div>
                  )}
                  {project.modified && (
                    <div className="flex items-center justify-between">
                      <span className="text-fg-muted">
                        {t({ id: 'common.modified', defaultMessage: 'Modified' })}
                      </span>
                      <span className="font-medium">
                        {formatDate(new Date(project.modified), locale)}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </aside>
  )
}
