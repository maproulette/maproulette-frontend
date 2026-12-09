import { useCallback } from 'react'
import { toast } from 'sonner'
import {
  type ChallengePatch,
  type ChallengeV3,
  useDeleteChallenge,
  usePatchChallenge,
} from '@/api/challenge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/AlertDialog'
import { Badge } from '@/components/ui/Badge'
import { useIntl } from '@/i18n'
import { getErrorMessage } from '@/lib/apiError'

type LifecycleAction = 'archive' | 'delete'

export interface PendingLifecycleAction {
  challenge: ChallengeV3
  action: LifecycleAction
}

export const ChallengeStateBadges = ({ challenge }: { challenge: ChallengeV3 }) => {
  const { t } = useIntl()
  return (
    <>
      {challenge.archived && (
        <Badge variant="secondary" className="text-xs">
          {t({ id: 'common.archived', defaultMessage: 'Archived' })}
        </Badge>
      )}
      {challenge.paused && !challenge.archived && (
        <Badge variant="warning" className="text-xs">
          {t({ id: 'common.paused', defaultMessage: 'Paused' })}
        </Badge>
      )}
      {challenge.visibility === 'unlisted' && (
        <Badge variant="secondary" className="text-xs">
          {t({
            id: 'managementPages.challengeState.unlisted',
            defaultMessage: 'Unlisted',
            description: 'A challenge that is not discoverable but still reachable by its URL',
          })}
        </Badge>
      )}
    </>
  )
}

export const usePatchChallengeState = () => {
  const { t } = useIntl()
  const patchChallenge = usePatchChallenge()
  return useCallback(
    (challenge: ChallengeV3, patch: ChallengePatch) =>
      patchChallenge.mutate(
        { challengeId: challenge.id, patch },
        {
          onError: async (error) =>
            toast.error(
              await getErrorMessage(
                error,
                t({
                  id: 'managementPages.challengeState.saveError',
                  defaultMessage: 'The challenge could not be updated.',
                })
              )
            ),
        }
      ),
    [patchChallenge, t]
  )
}

export const ConfirmLifecycleDialog = ({
  pending,
  onClose,
  onDeleted,
}: {
  pending: PendingLifecycleAction | null
  onClose: () => void
  onDeleted?: () => void
}) => {
  const { t } = useIntl()
  const patchChallenge = usePatchChallenge()
  const deleteChallenge = useDeleteChallenge()

  const reportError = async (error: unknown, fallback: string) =>
    toast.error(await getErrorMessage(error, fallback))

  const confirm = () => {
    if (!pending) return
    const { challenge, action } = pending
    if (action === 'archive') {
      patchChallenge.mutate(
        { challengeId: challenge.id, patch: { archived: true } },
        {
          onError: (error) =>
            reportError(
              error,
              t({
                id: 'managementPages.challengeState.archiveError',
                defaultMessage: 'The challenge could not be archived.',
              })
            ),
        }
      )
    } else {
      deleteChallenge.mutate(challenge.id, {
        onSuccess: onDeleted,
        onError: (error) =>
          reportError(
            error,
            t({
              id: 'managementPages.challengeState.deleteError',
              defaultMessage: 'The challenge could not be deleted.',
            })
          ),
      })
    }
    onClose()
  }

  const isArchive = pending?.action === 'archive'
  const name = pending?.challenge.name ?? ''

  return (
    <AlertDialog open={pending != null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isArchive
              ? t(
                  {
                    id: 'managementPages.challengeState.archiveTitle',
                    defaultMessage: 'Archive challenge "{name}"?',
                  },
                  { name }
                )
              : t(
                  {
                    id: 'managementPages.challengeState.deleteTitle',
                    defaultMessage: 'Delete challenge "{name}"?',
                  },
                  { name }
                )}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isArchive
              ? t({
                  id: 'managementPages.challengeState.archiveDescription',
                  defaultMessage:
                    'This makes the challenge read-only. It is permanent and cannot be undone. Are you sure?',
                })
              : t({
                  id: 'managementPages.challengeState.deleteDescription',
                  defaultMessage:
                    'This deletes the challenge and all its tasks. It cannot be undone. Are you sure?',
                })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
          </AlertDialogCancel>
          <AlertDialogAction onClick={confirm} variant="destructive">
            {isArchive
              ? t({ id: 'managementPages.challengeState.archive', defaultMessage: 'Archive' })
              : t({ id: 'common.delete', defaultMessage: 'Delete' })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
