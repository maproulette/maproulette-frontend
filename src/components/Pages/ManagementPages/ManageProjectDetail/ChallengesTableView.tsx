import { Link } from '@tanstack/react-router'
import { ArrowRightLeft, Copy, Hammer, MoreHorizontal, Pencil, Play } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table'
import { useMoveChallengeContext } from '@/contexts/MoveChallengeContext'
import { useIntl } from '@/i18n'
import { getDifficultyLabel } from '@/lib/difficultyLevelData'
import type { Challenge } from '@/types/Challenge'

interface ChallengesTableViewProps {
  challenges: Challenge[]
  onClone: (challenge: { id: number; name: string }) => void
}

export const ChallengesTableView = ({ challenges, onClone }: ChallengesTableViewProps) => {
  const { t } = useIntl()
  const { openMoveModal } = useMoveChallengeContext()
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t({ id: 'common.name', defaultMessage: 'Name' })}</TableHead>
            <TableHead className="hidden w-20 md:table-cell">
              {t({ id: 'common.id', defaultMessage: 'ID' })}
            </TableHead>
            <TableHead className="hidden w-28 text-center md:table-cell">
              {t({ id: 'common.difficulty', defaultMessage: 'Difficulty' })}
            </TableHead>
            <TableHead className="hidden w-32 text-center md:table-cell">
              {t({
                id: 'manageProjectDetail.challengesTable.columnTasksLeft',
                defaultMessage: 'Tasks Left',
              })}
            </TableHead>
            <TableHead className="hidden max-w-[200px] lg:table-cell">
              {t({ id: 'common.description', defaultMessage: 'Description' })}
            </TableHead>
            <TableHead className="w-[100px] text-right">
              {t({ id: 'common.actions', defaultMessage: 'Actions' })}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {challenges.map((challenge) => {
            const canStart = (challenge.completionMetrics?.tasksRemaining ?? 0) > 0
            return (
              <TableRow key={challenge.id}>
                <TableCell>
                  <Link
                    to="/manage/challenge/$challengeId"
                    params={{ challengeId: String(challenge.id) }}
                    className="font-medium text-fg hover:underline"
                  >
                    {challenge.name}
                  </Link>
                </TableCell>
                <TableCell className="hidden text-fg-muted md:table-cell">{challenge.id}</TableCell>
                <TableCell className="hidden text-center text-fg-muted md:table-cell">
                  {getDifficultyLabel(t, challenge.difficulty)}
                </TableCell>
                <TableCell className="hidden text-center md:table-cell">
                  <span className="font-medium tabular-nums">
                    {challenge.completionMetrics?.tasksRemaining ?? 0}
                  </span>
                </TableCell>
                <TableCell className="hidden max-w-[200px] truncate text-fg-muted lg:table-cell">
                  {challenge.description || '—'}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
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
                              {t({
                                id: 'common.startChallenge',
                                defaultMessage: 'Start challenge',
                              })}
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
                        <DropdownMenuItem
                          onClick={() =>
                            challenge.id != null &&
                            openMoveModal({ id: challenge.id, name: challenge.name })
                          }
                          className="flex cursor-pointer items-center gap-2"
                        >
                          <ArrowRightLeft className="h-4 w-4" />
                          {t({ id: 'common.moveChallenge', defaultMessage: 'Move challenge' })}
                        </DropdownMenuItem>
                        {challenge.id != null && (
                          <DropdownMenuItem
                            onClick={() => onClone({ id: challenge.id, name: challenge.name })}
                            className="flex cursor-pointer items-center gap-2"
                          >
                            <Copy className="h-4 w-4" />
                            {t({ id: 'common.cloneChallenge2', defaultMessage: 'Clone challenge' })}
                          </DropdownMenuItem>
                        )}
                        {challenge.id != null && (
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
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
