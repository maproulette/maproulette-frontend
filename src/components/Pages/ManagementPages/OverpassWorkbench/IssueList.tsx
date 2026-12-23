import { CircleX, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { useIntl } from '@/i18n'
import { isBlocking, type TaskIssue } from '@/lib/overpassTasks'

type T = ReturnType<typeof useIntl>['t']

const code = (chunks: ReactNode) => <code className="font-mono">{chunks}</code>

const issueMessage = (issue: TaskIssue, t: T): ReactNode => {
  switch (issue.kind) {
    case 'empty':
      return t({
        id: 'overpassWorkbench.issue.empty',
        defaultMessage: "The query didn't produce any tasks.",
      })
    case 'tooManyTasks':
      return t(
        {
          id: 'overpassWorkbench.issue.tooMany',
          defaultMessage:
            'The query produced {count, number} tasks, but a challenge can have at most {max, number}.',
        },
        { count: issue.count, max: issue.max }
      )
    case 'propertiesTooLarge':
      return t(
        {
          id: 'overpassWorkbench.issue.propertiesTooLarge',
          defaultMessage:
            '{count, plural, one {# element has too many tags to make a task.} other {# elements have too many tags to make a task.}}',
        },
        { count: issue.ids.length }
      )
    case 'noGeometry':
      return t(
        {
          id: 'overpassWorkbench.issue.noGeometry',
          defaultMessage:
            '{count, plural, one {Skipped # element with no location. End the query with <code>out geom;</code>.} other {Skipped # elements with no location. End the query with <code>out geom;</code>.}}',
        },
        { count: issue.ids.length, code }
      )
    case 'wayVertices':
      return t(
        {
          id: 'overpassWorkbench.issue.wayVertices',
          defaultMessage:
            '{count, plural, one {# task is a node in ways. To leave them out, use <code>out geom;</code> instead of <code>>;</code>.} other {# tasks are nodes in ways. To leave them out, use <code>out geom;</code> instead of <code>>;</code>.}}',
        },
        { count: issue.ids.length, code }
      )
    case 'untagged':
      return t(
        {
          id: 'overpassWorkbench.issue.untagged',
          defaultMessage:
            '{count, plural, one {# task has no tags.} other {# tasks have no tags.}}',
        },
        { count: issue.ids.length }
      )
    case 'incomplete':
      return t(
        {
          id: 'overpassWorkbench.issue.incomplete',
          defaultMessage:
            '{count, plural, one {# task has incomplete geometry. End the query with <code>out geom;</code>.} other {# tasks have incomplete geometry. End the query with <code>out geom;</code>.}}',
        },
        { count: issue.ids.length, code }
      )
  }
}

const Issue = ({ blocking, children }: { blocking: boolean; children: ReactNode }) => (
  <li className="flex items-start gap-2">
    {blocking ? (
      <CircleX className="mt-0.5 size-4 shrink-0 text-danger" />
    ) : (
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
    )}
    <span>{children}</span>
  </li>
)

export const IssueList = ({
  issues,
  dataAgeHours,
}: {
  issues: TaskIssue[]
  dataAgeHours: number
}) => {
  const { t } = useIntl()

  return (
    <ul className="space-y-1.5 text-sm">
      {dataAgeHours > 0 && (
        <Issue blocking={false}>
          {t(
            {
              id: 'overpassWorkbench.issue.oldData',
              defaultMessage:
                "The Overpass server's data is {unit, select, days {{days, plural, one {# day} other {# days}}} other {{hours, plural, one {# hour} other {# hours}}}} behind OpenStreetMap.",
            },
            {
              unit: dataAgeHours >= 48 ? 'days' : 'hours',
              hours: dataAgeHours,
              days: Math.floor(dataAgeHours / 24),
            }
          )}
        </Issue>
      )}
      {issues.map((issue) => (
        <Issue key={issue.kind} blocking={isBlocking(issue)}>
          {issueMessage(issue, t)}
        </Issue>
      ))}
    </ul>
  )
}
