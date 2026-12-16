import { Lock, Unlock } from 'lucide-react'
import { toast } from 'sonner'
import { useChallengeContext } from '@/components/Pages/TaskEditPage/contexts/ChallengeContext'
import { useTaskContext } from '@/components/Pages/TaskEditPage/contexts/TaskContext'
import { Button } from '@/components/ui/Button'
import { DisabledTooltip } from '@/components/ui/DisabledTooltip'
import { useAuthContext } from '@/contexts/AuthContext'
import { useIntl } from '@/i18n'
import { isWorkable } from '@/lib/challengeV3'

export const LockButton = ({ compact = false }: { compact?: boolean }) => {
  const { t } = useIntl()
  const { isLocked, isLocking, lockTask, unlockTask } = useTaskContext()
  const { isAuthenticated } = useAuthContext()
  const { challenge } = useChallengeContext()
  const notWorkable = !isWorkable(challenge)
  const notWorkableMessage = challenge.archived
    ? t({
        id: 'taskEditPage.taskActions.lockButton.archivedMessage',
        defaultMessage: "This challenge is archived, so its tasks can't be locked.",
      })
    : t({
        id: 'taskEditPage.taskActions.lockButton.pausedMessage',
        defaultMessage:
          'This challenge is currently paused. Tasks cannot be locked until it is resumed.',
      })

  const handleLockTask = async () => {
    if (await lockTask()) {
      toast.success(
        t({ id: 'taskEditPage.taskActions.lockButton.locked', defaultMessage: 'Task locked' })
      )
    }
  }

  const handleUnlockTask = async () => {
    if (await unlockTask()) {
      toast.success(
        t({ id: 'taskEditPage.taskActions.lockButton.unlocked', defaultMessage: 'Task unlocked' })
      )
    }
  }

  // Don't show lock button if not authenticated
  if (!isAuthenticated) {
    return (
      <div
        className="rounded-md p-1 text-fg-subtle"
        title={t({
          id: 'taskEditPage.taskActions.lockButton.signInToLock',
          defaultMessage: 'Sign in to lock tasks',
        })}
      >
        <Lock className="h-4 w-4" />
      </div>
    )
  }

  if (isLocked) {
    return (
      <Button
        variant="ghost"
        size={compact ? 'icon-sm' : 'sm'}
        onClick={handleUnlockTask}
        disabled={isLocking}
        className={compact ? 'text-warning' : 'gap-1.5 text-warning'}
        aria-label={t({
          id: 'taskEditPage.taskActions.lockButton.unlockTask',
          defaultMessage: 'Unlock task',
        })}
        title={t({
          id: 'taskEditPage.taskActions.lockButton.unlockTask',
          defaultMessage: 'Unlock task',
        })}
      >
        <Unlock className="size-4" />
        {!compact &&
          t({ id: 'taskEditPage.taskActions.lockButton.unlock', defaultMessage: 'Unlock' })}
      </Button>
    )
  }

  return (
    <DisabledTooltip show={notWorkable} message={notWorkableMessage}>
      <Button
        variant="ghost"
        size={compact ? 'icon-sm' : 'sm'}
        onClick={handleLockTask}
        disabled={isLocking || notWorkable}
        className={compact ? undefined : 'gap-1.5'}
        aria-label={t({
          id: 'taskEditPage.taskActions.lockButton.lockTask',
          defaultMessage: 'Lock task',
        })}
        title={t({
          id: 'taskEditPage.taskActions.lockButton.lockTask',
          defaultMessage: 'Lock task',
        })}
      >
        <Lock className="size-4" />
        {!compact && t({ id: 'taskEditPage.taskActions.lockButton.lock', defaultMessage: 'Lock' })}
      </Button>
    </DisabledTooltip>
  )
}
