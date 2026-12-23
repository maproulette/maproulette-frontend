import { Link } from '@tanstack/react-router'
import type { ChallengeV3 } from '@/api/challenge'
import { Button } from '@/components/ui/Button'
import { FormSection } from '@/components/ui/FormSection'
import { Textarea } from '@/components/ui/Textarea'
import type { NewChallengeTasks } from '@/contexts/ChallengeFormContext'
import { useIntl } from '@/i18n'
import { OVERPASS_QUERY_KEY } from '@/lib/challengeV3'

interface TaskDataSectionProps {
  challenge?: ChallengeV3
  newTasks?: NewChallengeTasks | null
}

/** Where the challenge's tasks come from. They're picked, and later updated, on their own pages. */
export const TaskDataSection = ({ challenge, newTasks }: TaskDataSectionProps) => {
  const { t } = useIntl()

  return (
    <FormSection
      title={t({
        id: 'manageChallengeNew.challengeForm.taskDataTitle',
        defaultMessage: 'Task data',
      })}
    >
      {newTasks && (
        <p className="text-sm">
          {newTasks.kind === 'overpass'
            ? t(
                {
                  id: 'manageChallengeNew.challengeForm.overpassTaskCount',
                  defaultMessage:
                    '{count, plural, one {# task from your Overpass query.} other {# tasks from your Overpass query.}}',
                },
                { count: newTasks.tasks.length }
              )
            : t(
                {
                  id: 'manageChallengeNew.challengeForm.fileTaskCount',
                  defaultMessage:
                    '{count, plural, one {# feature from {name}.} other {# features from {name}.}}',
                },
                { count: newTasks.features.length, name: newTasks.file.name }
              )}
        </p>
      )}

      {challenge && (
        <div className="space-y-3">
          {challenge.metadata[OVERPASS_QUERY_KEY] ? (
            <Textarea
              readOnly
              value={challenge.metadata[OVERPASS_QUERY_KEY]}
              aria-label={t({
                id: 'manageChallengeNew.challengeForm.overpassQueryReadOnlyLabel',
                defaultMessage: 'Overpass query',
              })}
              className="min-h-32 resize-none bg-muted font-mono text-sm"
            />
          ) : (
            <p className="text-fg-muted text-sm">
              {t({
                id: 'manageChallengeNew.challengeForm.fileTasksReadOnly',
                defaultMessage: 'The tasks come from a GeoJSON file.',
              })}
            </p>
          )}
          <Button type="button" variant="outline" asChild>
            <Link
              to="/manage/challenge/$challengeId/tasks"
              params={{ challengeId: String(challenge.id) }}
            >
              {t({ id: 'common.updateTasks', defaultMessage: 'Update tasks' })}
            </Link>
          </Button>
        </div>
      )}
    </FormSection>
  )
}
