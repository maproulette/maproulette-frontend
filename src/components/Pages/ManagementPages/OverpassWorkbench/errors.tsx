import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { OverpassError } from '@/api/overpass'
import { Button } from '@/components/ui/Button'
import { useIntl } from '@/i18n'
import { QueryError } from '@/lib/overpassQuery'

export type QueryProblem = QueryError | (OverpassError & { kind: 'query' })

export const isQueryProblem = (error: Error): error is QueryProblem =>
  error instanceof QueryError || (error instanceof OverpassError && error.kind === 'query')

const code = (chunks: ReactNode) => <code className="font-mono">{chunks}</code>

export const QueryErrorMessage = ({ error }: { error: QueryProblem }) => {
  const { t } = useIntl()

  if (error instanceof OverpassError) {
    return (
      <div className="text-danger text-xs">
        <p>
          {t({
            id: 'overpassWorkbench.error.rejected',
            defaultMessage: 'Overpass rejected the query:',
          })}
        </p>
        <ul className="mt-0.5 space-y-0.5 font-mono">
          {error.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <p className="text-danger text-xs">
      {error.kind === 'outputFormat'
        ? t(
            {
              id: 'overpassWorkbench.error.outputFormat',
              defaultMessage:
                'Remove <code>[out:{format}]</code> from the query. MapRoulette reads results as JSON.',
            },
            { format: error.detail, code }
          )
        : t(
            {
              id: 'overpassWorkbench.error.placeholder',
              defaultMessage:
                "<code>{placeholder}</code> isn't supported. Use <code>{area}</code> or <code>{bbox}</code>.",
            },
            { placeholder: error.detail, area: '{{area}}', bbox: '{{bbox}}', code }
          )}
    </p>
  )
}

const runErrorMessage = (error: Error, url: string, t: ReturnType<typeof useIntl>['t']) => {
  if (error instanceof OverpassError) {
    switch (error.kind) {
      case 'busy':
        return t({
          id: 'overpassWorkbench.error.busy',
          defaultMessage: 'The Overpass server is busy. Try again in a minute.',
        })
      case 'runtime':
        return t({
          id: 'overpassWorkbench.error.runtime',
          defaultMessage:
            'The query timed out or ran out of memory. Try a smaller area, or a longer timeout.',
        })
      case 'http':
        return t(
          {
            id: 'overpassWorkbench.error.http',
            defaultMessage: 'HTTP error from {url}: {status} {statusText}',
          },
          { url, status: error.status, statusText: error.details[0] ?? '' }
        )
    }
  }
  // fetch() rejects with a bare TypeError for network and CORS failures.
  if (error instanceof TypeError) {
    return t(
      {
        id: 'overpassWorkbench.error.network',
        defaultMessage: "Couldn't reach the Overpass server at {url}.",
      },
      { url }
    )
  }
  return error.message
}

export const RunErrorCard = ({
  error,
  url,
  onDismiss,
}: {
  error: Error
  url: string
  onDismiss: () => void
}) => {
  const { t } = useIntl()

  return (
    <div className="flex max-w-md items-start gap-3 rounded-lg border border-danger/40 bg-popover py-3 pr-2 pl-4 text-sm shadow-md">
      <p className="break-words py-1 text-danger">{runErrorMessage(error, url, t)}</p>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onDismiss}
        aria-label={t({ id: 'common.close', defaultMessage: 'Close' })}
      >
        <X />
      </Button>
    </div>
  )
}
