import { Play } from 'lucide-react'
import { useId } from 'react'
import { DocsLink } from '@/components/shared/DocsLink'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Label } from '@/components/ui/Label'
import { useIntl } from '@/i18n'
import { KNOWN_PLACEHOLDERS, outputMode, placeholders, setOutputMode } from '@/lib/overpassQuery'
import { QueryErrorMessage, type QueryProblem } from './errors'
import { QueryEditor } from './QueryEditor'
import type { AreaChoice } from './searchArea'

interface QueryPanelProps {
  query: string
  setQuery: (query: string) => void
  onRun: () => void
  isRunning: boolean
  error: QueryProblem | null
  area: AreaChoice
}

export const QueryPanel = ({ query, setQuery, onRun, isRunning, error, area }: QueryPanelProps) => {
  const { t } = useIntl()
  const editorId = useId()
  const centerId = useId()

  return (
    <div className="flex min-h-full flex-col gap-1.5">
      <PanelHeading>
        <Label htmlFor={editorId}>
          {t({
            id: 'overpassWorkbench.query.label',
            defaultMessage: 'Query',
            description: 'Label for the box where you type an Overpass query',
          })}
        </Label>
        <DocsLink page="overpassChallenges" icon={null} className="text-xs">
          {t({ id: 'overpassWorkbench.query.docs', defaultMessage: 'Overpass tips' })}
        </DocsLink>
      </PanelHeading>
      <QueryEditor id={editorId} value={query} onChange={setQuery} />
      {error && <QueryErrorMessage error={error} />}
      <AreaKey query={query} area={area} />

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button size="sm" onClick={onRun} disabled={!query.trim() || isRunning}>
          <Play />
          {t({ id: 'overpassWorkbench.query.run', defaultMessage: 'Run query' })}
        </Button>
        <div className="flex items-center gap-2">
          <Checkbox
            id={centerId}
            checked={outputMode(query) === 'center'}
            onCheckedChange={(checked) =>
              setQuery(setOutputMode(query, checked === true ? 'center' : 'geometry'))
            }
          />
          <Label htmlFor={centerId} className="font-normal">
            {t({
              id: 'overpassWorkbench.query.centerLabel',
              defaultMessage: 'Make every task a point',
            })}
          </Label>
        </div>
      </div>
    </div>
  )
}

/** The row above each of the workbench's panels, so the editor and the map line up. */
export const PanelHeading = ({ children }: { children: React.ReactNode }) => (
  <div className="flex h-5 shrink-0 items-center justify-between gap-3">{children}</div>
)

const token = (chunks: React.ReactNode) => (
  <code className="rounded-sm bg-[#00c94f]/25 px-0.5 font-mono">{chunks}</code>
)

/** Says what the placeholders in the query stand for right now. */
const AreaKey = ({ query, area }: { query: string; area: AreaChoice }) => {
  const { t } = useIntl()
  const used = KNOWN_PLACEHOLDERS.filter((p) => placeholders(query).has(p))
  const place = area.kind === 'place' ? area.name : ''

  if (used.length === 0) {
    return (
      <p className="text-fg-muted text-xs">
        {t(
          {
            id: 'overpassWorkbench.query.areaHint',
            defaultMessage:
              'Add <token>{area}</token> to a filter, like <code>nwr[shop]({area})</code>, to only look in the area on the map.',
          },
          {
            area: '{{area}}',
            token,
            code: (chunks) => <code className="font-mono">{chunks}</code>,
          }
        )}
      </p>
    )
  }

  return (
    <ul className="space-y-0.5 text-fg-muted text-xs">
      {used.map((name) => (
        <li key={name}>
          {name === 'area'
            ? t(
                {
                  id: 'overpassWorkbench.query.areaKey',
                  defaultMessage:
                    '<token>{name}</token> is {kind, select, view {the map view} box {the box drawn on the map} other {{place}}}',
                },
                { name: '{{area}}', kind: area.kind, place, token }
              )
            : t(
                {
                  id: 'overpassWorkbench.query.bboxKey',
                  defaultMessage:
                    '<token>{name}</token> is {kind, select, view {the map view} box {the box drawn on the map} other {the bounding box of {place}}}',
                },
                { name: '{{bbox}}', kind: area.kind, place, token }
              )}
        </li>
      ))}
    </ul>
  )
}
