import { Alert, AlertDescription, AlertTitle } from '@/components/ui/Alert'
import { useIntl } from '@/i18n'
import { ProblemError } from '@/lib/apiError'

/** Why a task upload failed, with v3's list of problems if it sent one. */
export const UploadError = ({ error }: { error: Error }) => {
  const { t } = useIntl()
  const problem = error instanceof ProblemError ? error.problem : null

  return (
    <Alert variant="destructive" className="shrink-0">
      <AlertTitle>
        {t({
          id: 'challengeTasks.uploadError.title',
          defaultMessage: "The tasks couldn't be uploaded",
        })}
      </AlertTitle>
      <AlertDescription>
        <p>{problem ? (problem.detail ?? problem.title) : error.message}</p>
        {problem?.errors && problem.errors.length > 0 && (
          <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto text-xs">
            {problem.errors.map((e, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes
              <li key={i}>
                {e.line != null && (
                  <span className="font-medium">
                    {t(
                      { id: 'challengeTasks.uploadError.line', defaultMessage: 'Line {line}' },
                      { line: e.line }
                    )}{' '}
                  </span>
                )}
                {e.key != null && <code className="font-mono">{e.key} </code>}
                {e.pointer && <code className="font-mono text-fg-muted">{e.pointer} </code>}
                {e.message}
              </li>
            ))}
          </ul>
        )}
      </AlertDescription>
    </Alert>
  )
}
