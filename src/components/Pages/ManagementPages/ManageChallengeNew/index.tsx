import { useQuery } from '@tanstack/react-query'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { FileUp, Search } from 'lucide-react'
import { type ReactNode, useEffect, useId, useState } from 'react'
import { type ChallengeV3, challengeV3Options } from '@/api/challenge'
import {
  TaskFilePicker,
  useFilePicker,
  useFilePreview,
} from '@/components/Pages/ManagementPages/ChallengeTasks/TaskFilePicker'
import { ChallengeForm } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'
import {
  EXAMPLE_QUERY,
  OverpassWorkbench,
} from '@/components/Pages/ManagementPages/OverpassWorkbench'
import type { LngLatBounds } from '@/components/Pages/ManagementPages/OverpassWorkbench/ResultsMap'
import { fromSavedArea } from '@/components/Pages/ManagementPages/OverpassWorkbench/searchArea'
import { DocsLink } from '@/components/shared/DocsLink'
import { FormCard, FormHeader, ManageFormLayout } from '@/components/shared/ManageFormLayout'
import { Button } from '@/components/ui/Button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/RadioGroup'
import { Spinner } from '@/components/ui/Spinner'
import {
  CreateChallengeFormProvider,
  type NewChallengeTasks,
} from '@/contexts/ChallengeFormContext'
import { useIntl } from '@/i18n'
import { OVERPASS_AREA_KEY, OVERPASS_QUERY_KEY } from '@/lib/challengeV3'
import { parseSavedArea, type SavedArea } from '@/lib/overpassArea'
import type { TaskFeature } from '@/lib/overpassTasks'
import { cn } from '@/lib/utils'

type Step = 1 | 2 | 3

interface ManageChallengeNewProps {
  projectId?: number
  cloneFromChallengeId?: number
  step?: Step
}

type Source = 'overpass' | 'geojson'

/**
 * Creating a challenge, in three steps: where the tasks come from, the tasks
 * themselves (an Overpass query or a file), and the challenge's details.
 */
export const ManageChallengeNew = ({
  projectId,
  cloneFromChallengeId,
  step,
}: ManageChallengeNewProps) => {
  const cloneSource = useQuery({
    ...challengeV3Options(cloneFromChallengeId ?? 0),
    enabled: !!cloneFromChallengeId,
  })

  if (cloneSource.isLoading) {
    return (
      <div className="flex h-full items-center justify-center py-24">
        <Spinner />
      </div>
    )
  }

  return (
    <Wizard
      projectId={projectId}
      cloneFromChallengeId={cloneFromChallengeId}
      cloneSource={cloneSource.data}
      urlStep={step ?? 1}
    />
  )
}

const Wizard = ({
  projectId,
  cloneFromChallengeId,
  cloneSource,
  urlStep,
}: Omit<ManageChallengeNewProps, 'step'> & { cloneSource?: ChallengeV3; urlStep: Step }) => {
  const { t } = useIntl()
  const navigate = useNavigate()
  const router = useRouter()
  const [source, setSource] = useState<Source>(
    cloneSource && !cloneSource.metadata[OVERPASS_QUERY_KEY] ? 'geojson' : 'overpass'
  )
  const [results, setResults] = useState<{
    query: string
    area: SavedArea | null
    tasks: TaskFeature[]
  } | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [detailsOpened, setDetailsOpened] = useState(false)
  const features = useFilePreview(file)
  const picker = useFilePicker(setFile)

  const cloneArea = parseSavedArea(cloneSource?.metadata[OVERPASS_AREA_KEY])

  const newTasks: NewChallengeTasks | null =
    source === 'overpass'
      ? results && { kind: 'overpass', ...results }
      : file && features && { kind: 'geojson', file, features }

  // Each step gets a history entry, so the browser's back button goes back a
  // step. The steps' state lives in this component, so a page load starts over
  // at step 1. That way the entry before a step is always the step before it,
  // and the Back buttons can go back in history too.
  const goTo = (step: Step, replace = false) =>
    navigate({
      to: '/manage/challenge/new',
      search: (prev) => ({ ...prev, step: step === 1 ? undefined : step }),
      replace,
    })
  const back = () => router.history.back()

  const [started, setStarted] = useState(urlStep === 1)
  useEffect(() => {
    if (!started) goTo(1, true).then(() => setStarted(true))
  }, [])

  // Going forward in history can land on step 3 after the tasks were changed
  // on an earlier step.
  const detailsReady = detailsOpened && !!newTasks
  useEffect(() => {
    if (started && urlStep === 3 && !detailsReady) goTo(2, true)
  }, [started, urlStep, detailsReady])
  const step = urlStep === 3 && !detailsReady ? 2 : urlStep

  const title = cloneFromChallengeId
    ? t({ id: 'common.cloneChallenge', defaultMessage: 'Clone Challenge' })
    : t({ id: 'common.createNewChallenge', defaultMessage: 'Create New Challenge' })
  const stepLabel = t(
    { id: 'manageChallengeNew.wizard.step', defaultMessage: 'Step {step} of 3' },
    { step }
  )
  const backLabel = t({ id: 'common.back', defaultMessage: 'Back' })
  const nextLabel = t({ id: 'common.next', defaultMessage: 'Next' })

  const openDetails = () => {
    setDetailsOpened(true)
    goTo(3)
  }

  const cancel = () =>
    projectId
      ? navigate({ to: '/manage/project/$projectId', params: { projectId: String(projectId) } })
      : navigate({ to: '/manage/challenges' })

  if (!started) return null

  return (
    <ManageFormLayout>
      {picker.input}

      {step === 1 && (
        <FormCard
          fit
          step={stepLabel}
          title={title}
          description={t({
            id: 'manageChallengeNew.source.description',
            defaultMessage: 'Where will the tasks come from?',
          })}
        >
          <StepLayout
            fit
            footer={
              <>
                <Button variant="outline" onClick={cancel} className="ml-auto">
                  {t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
                </Button>
                <Button onClick={() => goTo(2)}>{nextLabel}</Button>
              </>
            }
          >
            <SourceChoice value={source} onChange={setSource} />
            <p className="mt-4 text-fg-muted text-sm">
              {t(
                {
                  id: 'manageChallengeNew.source.guide',
                  defaultMessage:
                    'Is this your first time creating a challenge? The <docs>challenge creation guide</docs> will walk you through the process, and has tips on selecting tasks and writing good instructions.',
                },
                {
                  docs: (chunks) => (
                    <DocsLink page="creatingAChallenge" icon={null}>
                      {chunks}
                    </DocsLink>
                  ),
                }
              )}
            </p>
          </StepLayout>
        </FormCard>
      )}

      {/* The workbench stays mounted on step 3, so going back to it keeps the
          query, its results and the map. */}
      {step >= 2 && source === 'overpass' && (
        <div className={cn('flex min-h-0 flex-1 flex-col', step !== 2 && 'hidden')}>
          <OverpassWorkbench
            header={
              <FormHeader
                step={stepLabel}
                title={t({
                  id: 'manageChallengeNew.overpass.title',
                  defaultMessage: 'Create tasks from an Overpass query',
                })}
                description={t({
                  id: 'manageChallengeNew.overpass.description',
                  defaultMessage:
                    'Write a query to find OpenStreetMap elements that need fixing. Each element becomes one MapRoulette task.',
                })}
              />
            }
            initialQuery={cloneSource?.metadata[OVERPASS_QUERY_KEY] || EXAMPLE_QUERY}
            initialArea={cloneArea ? fromSavedArea(cloneArea) : undefined}
            // the spec types bbox as any length of array, but it's always four numbers
            initialBounds={(cloneSource?.bbox as LngLatBounds | null) ?? undefined}
            submitLabel={nextLabel}
            isSubmitting={false}
            onSubmit={(query, area, tasks) => {
              setResults({ query, area, tasks })
              openDetails()
            }}
            cancelLabel={backLabel}
            onCancel={back}
          />
        </div>
      )}

      {step === 2 && source === 'geojson' && (
        <FormCard
          step={stepLabel}
          title={t({
            id: 'manageChallengeNew.geojson.title',
            defaultMessage: 'Upload a GeoJSON file',
          })}
          description={t(
            {
              id: 'manageChallengeNew.geojson.description',
              defaultMessage:
                'Each feature becomes a task. Give every feature an <code>id</code>, and keep it the same when you update the file, otherwise tasks will lose their statuses. The file can be a GeoJSON FeatureCollection, or be a newline-delimited (NDJSON) file with one GeoJSON Feature per line. <docs>About task files</docs>',
            },
            {
              code: (chunks) => <code className="font-mono">{chunks}</code>,
              docs: (chunks) => (
                <DocsLink page="taskFiles" icon={null}>
                  {chunks}
                </DocsLink>
              ),
            }
          )}
        >
          <StepLayout
            footer={
              <>
                <Button variant="outline" onClick={back}>
                  {backLabel}
                </Button>
                <Button onClick={openDetails} disabled={!features} className="ml-auto">
                  {nextLabel}
                </Button>
              </>
            }
          >
            <TaskFilePicker
              file={file}
              features={features}
              onChoose={picker.open}
              onDrop={setFile}
            />
          </StepLayout>
        </FormCard>
      )}

      {/* Like the workbench, the form stays mounted once it's been shown, so
          going back a step and forward again keeps what was filled in. */}
      {detailsOpened && (
        <div className={cn('flex min-h-0 flex-1 flex-col', step !== 3 && 'hidden')}>
          <CreateChallengeFormProvider
            projectId={projectId}
            cloneSource={cloneSource}
            newTasks={newTasks}
            onBack={back}
          >
            <FormCard
              step={stepLabel}
              title={title}
              description={t({
                id: 'manageChallengeNew.details.description',
                defaultMessage:
                  'Tell mappers what the challenge is about and how to fix each task.',
              })}
            >
              <ChallengeForm />
            </FormCard>
          </CreateChallengeFormProvider>
        </div>
      )}
    </ManageFormLayout>
  )
}

/** A step's content, with its buttons underneath. It scrolls to fill the card, unless `fit`. */
const StepLayout = ({
  children,
  footer,
  fit,
}: {
  children: ReactNode
  footer: ReactNode
  fit?: boolean
}) => (
  <div className={cn('flex min-h-0 flex-col', !fit && 'absolute inset-0')}>
    <div className={cn('flex flex-col px-1 py-1', !fit && 'min-h-0 flex-1 overflow-y-auto')}>
      {children}
    </div>
    <div className="mt-4 flex shrink-0 items-center gap-3 border-line border-t pt-4">{footer}</div>
  </div>
)

const SourceChoice = ({
  value,
  onChange,
}: {
  value: Source
  onChange: (value: Source) => void
}) => {
  const { t } = useIntl()
  const overpassId = useId()
  const geojsonId = useId()

  const option = (
    id: string,
    optionValue: Source,
    icon: ReactNode,
    title: string,
    description: string
  ) => (
    <label
      htmlFor={id}
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-lg border border-line p-4 transition-all',
        value === optionValue
          ? 'bg-accent/10 ring-2 ring-accent hover:bg-accent/15'
          : 'hover:bg-muted'
      )}
    >
      <RadioGroupItem value={optionValue} id={id} className="mt-1" />
      <span className="mt-0.5 text-fg-muted">{icon}</span>
      <span className="flex-1 space-y-1">
        <span className="block font-medium text-fg">{title}</span>
        <span className="block text-fg-muted text-sm">{description}</span>
      </span>
    </label>
  )

  return (
    <RadioGroup value={value} onValueChange={(v) => onChange(v as Source)} className="gap-4">
      {option(
        overpassId,
        'overpass',
        <Search className="h-5 w-5" />,
        t({ id: 'manageChallengeNew.source.overpassTitle', defaultMessage: 'An Overpass query' }),
        t({
          id: 'manageChallengeNew.overpass.description',
          defaultMessage:
            'Write a query to find OpenStreetMap elements that need fixing. Each element becomes one MapRoulette task.',
        })
      )}
      {option(
        geojsonId,
        'geojson',
        <FileUp className="h-5 w-5" />,
        t({ id: 'manageChallengeNew.source.geojsonTitle', defaultMessage: 'A GeoJSON file' }),
        t({
          id: 'manageChallengeNew.source.geojsonDescription',
          defaultMessage: "Upload a file you've prepared. Each feature in it becomes a task.",
        })
      )}
    </RadioGroup>
  )
}
