import { Link, useNavigate } from '@tanstack/react-router'
import { Archive, Pause, Play, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import type { ChallengeV3 } from '@/api/challenge'
import {
  ConfirmLifecycleDialog,
  type PendingLifecycleAction,
  usePatchChallengeState,
} from '@/components/Pages/ManagementPages/shared/ChallengeLifecycle'
import { Button } from '@/components/ui/Button'
import { DisabledTooltip } from '@/components/ui/DisabledTooltip'
import { RadioGroup, RadioGroupItem } from '@/components/ui/RadioGroup'
import { useIntl } from '@/i18n'
import { canArchive, canDelete, canPublish } from '@/lib/challengeV3'

const VisibilityOption = ({
  value,
  label,
  description,
}: {
  value: ChallengeV3['visibility']
  label: string
  description: string
}) => {
  const id = useId()
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-2.5 text-sm has-disabled:cursor-not-allowed"
    >
      <RadioGroupItem value={value} id={id} className="mt-0.5" />
      <span className="space-y-0.5">
        <span className="block text-fg">{label}</span>
        <span className="block text-fg-muted text-xs">{description}</span>
      </span>
    </label>
  )
}

/** Visibility, pausing, archiving and deleting, for someone who may change the challenge. */
export const ChallengeStatusSection = ({ challenge }: { challenge: ChallengeV3 }) => {
  const { t } = useIntl()
  const navigate = useNavigate()
  const patchState = usePatchChallengeState()
  const [pending, setPending] = useState<PendingLifecycleAction | null>(null)
  const deletable = canDelete(challenge)
  const unpublishable = challenge.visibility === 'unlisted' && !canPublish(challenge)

  const deleteButton = challenge.viewer?.role === 'admin' && (
    <DisabledTooltip
      show={!deletable}
      message={t({
        id: 'manageChallengeDetail.status.cantDelete',
        defaultMessage:
          "Mappers have worked on this challenge, so it can't be deleted. Archive it when it's over.",
      })}
    >
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 rounded-full text-danger"
        disabled={!deletable}
        onClick={() => setPending({ challenge, action: 'delete' })}
      >
        <Trash2 className="h-4 w-4" />
        {t({ id: 'common.delete', defaultMessage: 'Delete' })}
      </Button>
    </DisabledTooltip>
  )

  return (
    <div className="space-y-3">
      {challenge.archived ? (
        <p className="text-fg-muted text-sm">
          {t({
            id: 'manageChallengeDetail.status.archived',
            defaultMessage:
              "This challenge is archived. Mappers can't work on it, and it can't be changed.",
          })}
        </p>
      ) : (
        <>
          <fieldset className="space-y-2">
            <legend className="mb-2 font-medium text-fg text-sm">
              {t({
                id: 'manageChallengeDetail.status.visibility',
                defaultMessage: 'Visibility',
              })}
            </legend>
            <RadioGroup
              value={challenge.visibility}
              disabled={unpublishable}
              onValueChange={(value) =>
                patchState(challenge, { visibility: value as ChallengeV3['visibility'] })
              }
              className="gap-2"
            >
              <VisibilityOption
                value="public"
                label={t({
                  id: 'manageChallengeDetail.status.public',
                  defaultMessage: 'Public',
                  description: 'Visibility of a challenge that is listed in discovery',
                })}
                description={t({
                  id: 'manageChallengeDetail.status.publicDescription',
                  defaultMessage: 'Mappers can find it by browsing and searching.',
                })}
              />
              <VisibilityOption
                value="unlisted"
                label={t({
                  id: 'managementPages.challengeState.unlisted',
                  defaultMessage: 'Unlisted',
                  description:
                    'A challenge that is not discoverable but still reachable by its URL',
                })}
                description={t({
                  id: 'manageChallengeDetail.status.unlistedDescription',
                  defaultMessage:
                    'Not shown when browsing or searching, but anyone with the link can find it.',
                })}
              />
            </RadioGroup>
            {unpublishable && (
              <p className="text-fg-muted text-xs">
                {t(
                  {
                    id: 'manageChallengeDetail.status.noTasks',
                    defaultMessage:
                      'This challenge has no tasks. <link>Upload its tasks</link> before making it public.',
                  },
                  {
                    link: (chunks) => (
                      <Link
                        to="/manage/challenge/$challengeId/tasks"
                        params={{ challengeId: String(challenge.id) }}
                        className="link"
                      >
                        {chunks}
                      </Link>
                    ),
                  }
                )}
              </p>
            )}
          </fieldset>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-full"
              onClick={() => patchState(challenge, { paused: !challenge.paused })}
            >
              {challenge.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              {challenge.paused
                ? t({ id: 'manageChallengeDetail.status.resume', defaultMessage: 'Resume' })
                : t({ id: 'manageChallengeDetail.status.pause', defaultMessage: 'Pause' })}
            </Button>
            {canArchive(challenge) && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 rounded-full"
                onClick={() => setPending({ challenge, action: 'archive' })}
              >
                <Archive className="h-4 w-4" />
                {t({ id: 'managementPages.challengeState.archive', defaultMessage: 'Archive' })}
              </Button>
            )}
            {deleteButton}
          </div>
        </>
      )}

      {challenge.archived && deleteButton}

      <ConfirmLifecycleDialog
        pending={pending}
        onClose={() => setPending(null)}
        onDeleted={() => navigate({ to: '/manage/challenges' })}
      />
    </div>
  )
}
