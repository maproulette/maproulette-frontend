import { Archive, PauseCircle } from 'lucide-react'
import type { ChallengeV3 } from '@/api/challenge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/Alert'
import { useIntl } from '@/i18n'

export const ChallengeNotWorkableNotice = ({ challenge }: { challenge: ChallengeV3 }) => {
  const { t } = useIntl()

  if (challenge.archived) {
    return (
      <Alert variant="warning">
        <Archive />
        <AlertTitle>
          {t({ id: 'common.challengeArchivedTitle', defaultMessage: 'Challenge archived' })}
        </AlertTitle>
        <AlertDescription>
          {t({
            id: 'common.challengeArchivedDescription',
            defaultMessage: "This challenge is archived, so its tasks can't be worked on.",
          })}
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <Alert variant="warning">
      <PauseCircle />
      <AlertTitle>
        {t({ id: 'common.challengePausedTitle', defaultMessage: 'Challenge Paused' })}
      </AlertTitle>
      <AlertDescription>
        {t({
          id: 'common.challengePausedWorkDescription',
          defaultMessage:
            "This challenge is paused. Its tasks can't be worked on until it's resumed.",
        })}
      </AlertDescription>
    </Alert>
  )
}
