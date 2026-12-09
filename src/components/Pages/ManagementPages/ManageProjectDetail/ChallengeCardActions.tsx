import { Link } from '@tanstack/react-router'
import { ArrowRightLeft, Copy, Hammer, MoreHorizontal, Pencil, Play } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu'
import { useMoveChallengeContext } from '@/contexts/MoveChallengeContext'
import { useIntl } from '@/i18n'
import type { Challenge } from '@/types/Challenge'

interface ChallengeCardActionsProps {
  challenge: Challenge
  onClone: (challenge: { id: number; name: string }) => void
}

/** Overflow menu rendered on a challenge card in the grid view. */
export const ChallengeCardActions = ({ challenge, onClone }: ChallengeCardActionsProps) => {
  const { t } = useIntl()
  const { openMoveModal } = useMoveChallengeContext()
  const canStart = (challenge.completionMetrics?.tasksRemaining ?? 0) > 0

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
          <DropdownMenuItem
            onClick={() =>
              challenge.id != null && openMoveModal({ id: challenge.id, name: challenge.name })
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
  )
}
