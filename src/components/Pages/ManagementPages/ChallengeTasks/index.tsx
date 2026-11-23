import { useQuery } from '@tanstack/react-query'
import turfBbox from '@turf/bbox'
import { useState } from 'react'
import { toast } from 'sonner'
import { challengeOptions, useLastUploadError, useUpdateChallenge } from '@/api/challenge'
import { OverpassWorkbench } from '@/components/Pages/ManagementPages/OverpassWorkbench'
import type { LngLatBounds } from '@/components/Pages/ManagementPages/OverpassWorkbench/ResultsMap'
import { DocsLink } from '@/components/shared/DocsLink'
import { FormCard, FormHeader, ManageFormLayout } from '@/components/shared/ManageFormLayout'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { useSetPageTitle } from '@/contexts/ChromeContext'
import { useIntl } from '@/i18n'
import { getErrorMessage } from '@/lib/apiError'
import type { TaskFeature } from '@/lib/overpassTasks'
import { encodeTasks, taskUploadBody } from '@/lib/taskFile'
import type { Challenge } from '@/types/Challenge'
import { TaskFilePicker, useFilePicker, useFilePreview } from './TaskFilePicker'
import { UploadError } from './UploadError'
import { useTaskUpload } from './useTaskUpload'

/** Replaces a challenge's tasks, from its Overpass query or a new GeoJSON file. */
export const ManageChallengeTasks = ({ challengeId }: { challengeId: number }) => {
  const { t } = useIntl()
  const { data: challenge, isLoading, isError } = useQuery(challengeOptions(challengeId))
  useSetPageTitle(challenge?.name ?? null)

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center py-24">
        <Spinner />
      </div>
    )
  }
  if (isError || !challenge) {
    return (
      <p className="mx-auto max-w-4xl px-4 py-6 text-danger">
        {t({ id: 'challengeTasks.loadError', defaultMessage: 'Could not load challenge.' })}
      </p>
    )
  }

  return (
    <ManageFormLayout>
      {challenge.overpassQL ? (
        <OverpassTasks challenge={challenge} />
      ) : (
        <FileTasks challenge={challenge} />
      )}
    </ManageFormLayout>
  )
}

const useHeading = (challenge: Challenge) => {
  const { t } = useIntl()
  return {
    title: t({
      id: 'challengeTasks.title',
      defaultMessage: 'Update tasks',
      description: "Heading of the page where a challenge's tasks are replaced",
    }),
    aside: t(
      {
        id: 'challengeTasks.openCount',
        defaultMessage: '{count, plural, one {# open task} other {# open tasks}}',
      },
      { count: challenge.completionMetrics.tasksRemaining }
    ),
  }
}

const OverpassTasks = ({ challenge }: { challenge: Challenge }) => {
  const { t } = useIntl()
  const heading = useHeading(challenge)
  const { uploadTasks, openChallenge, isUploading } = useTaskUpload()
  const lastError = useLastUploadError(challenge.id)
  const updateChallenge = useUpdateChallenge()

  // The query is saved after the upload, so a failed upload leaves it as it was.
  const submit = async (query: string, tasks: TaskFeature[]) => {
    if (!(await uploadTasks(challenge.id, await encodeTasks(tasks)))) return
    if (query !== challenge.overpassQL) {
      try {
        await updateChallenge.mutateAsync({
          challengeId: challenge.id,
          updates: { overpassQL: query },
        })
      } catch (error) {
        toast.error(
          await getErrorMessage(
            error,
            t({
              id: 'challengeTasks.querySaveError',
              defaultMessage: "The tasks were uploaded, but the new query couldn't be saved.",
            })
          )
        )
        return
      }
    }
    openChallenge(challenge.id)
  }

  return (
    <OverpassWorkbench
      header={
        <FormHeader
          {...heading}
          description={t({
            id: 'challengeTasks.overpassDescription',
            defaultMessage:
              'Each element is matched to its task, so tasks keep their statuses. New elements make new tasks, and tasks whose elements are no longer found are closed.',
          })}
        />
      }
      initialQuery={challenge.overpassQL ?? ''}
      initialBounds={
        // The API spec types `bounding` as an opaque record, but it's GeoJSON
        challenge.bounding
          ? (turfBbox(challenge.bounding as unknown as GeoJSON.Geometry) as LngLatBounds)
          : undefined
      }
      submitLabel={t({ id: 'common.updateTasks', defaultMessage: 'Update tasks' })}
      isSubmitting={isUploading || updateChallenge.isPending}
      onSubmit={submit}
      cancelLabel={t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
      onCancel={() => openChallenge(challenge.id)}
      notice={lastError && <UploadError error={lastError} />}
    />
  )
}

const FileTasks = ({ challenge }: { challenge: Challenge }) => {
  const { t } = useIntl()
  const heading = useHeading(challenge)
  const { uploadTasks, openChallenge, isUploading } = useTaskUpload()
  const lastError = useLastUploadError(challenge.id)
  const [file, setFile] = useState<File | null>(null)
  const features = useFilePreview(file)
  const picker = useFilePicker(setFile)

  const submit = async () => {
    if (file && (await uploadTasks(challenge.id, await taskUploadBody(file)))) {
      openChallenge(challenge.id)
    }
  }

  return (
    <FormCard
      {...heading}
      description={t(
        {
          id: 'challengeTasks.uploadDescription',
          defaultMessage:
            "Each feature's <code>id</code> is matched to a task. New ids create new tasks, and tasks whose ids are missing are closed. Changed features update their tasks' definitions (but statuses are preserved). The file can be a GeoJSON FeatureCollection, or be a newline-delimited (NDJSON) file with one GeoJSON Feature per line. <docs>About task files</docs>",
        },
        {
          code: (chunks) => <code className="font-mono">{chunks}</code>,
          docs: (chunks) => (
            <DocsLink page="lineByLineGeoJSON" icon={null}>
              {chunks}
            </DocsLink>
          ),
        }
      )}
    >
      <div className="absolute inset-0 flex min-h-0 flex-col gap-4">
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 py-1">
          {challenge.remoteGeoJson && <RemoteSourceNotice url={challenge.remoteGeoJson} />}
          {lastError && <UploadError error={lastError} />}
          {picker.input}
          <TaskFilePicker
            file={file}
            features={features}
            onChoose={picker.open}
            onDrop={setFile}
            disabled={isUploading}
          />
        </div>
        <div className="flex shrink-0 items-center justify-end gap-3 border-line border-t pt-4">
          <Button
            variant="outline"
            onClick={() => openChallenge(challenge.id)}
            disabled={isUploading}
          >
            {t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
          </Button>
          <Button onClick={submit} disabled={!file || isUploading}>
            {isUploading
              ? t({ id: 'challengeTasks.uploading', defaultMessage: 'Uploading...' })
              : t({ id: 'common.updateTasks', defaultMessage: 'Update tasks' })}
          </Button>
        </div>
      </div>
    </FormCard>
  )
}

// MapRoulette used to fetch these challenges' tasks from a URL, and doesn't
// any more. The first upload clears the URL, so this only shows until then.
const RemoteSourceNotice = ({ url }: { url: string }) => {
  const { t } = useIntl()
  return (
    <Alert>
      <AlertTitle>
        {t({
          id: 'challengeTasks.remote.title',
          defaultMessage: 'MapRoulette no longer downloads tasks from a URL',
        })}
      </AlertTitle>
      <AlertDescription>
        <p>
          {t(
            {
              id: 'challengeTasks.remote.description',
              defaultMessage:
                "This challenge's tasks came from <link>{url}</link>. Download that file, or a newer one, and upload it here.",
            },
            {
              url,
              // A file:// URL can't be opened from a web page
              link: (chunks) =>
                url.startsWith('file:') ? (
                  <span className="break-all font-mono">{chunks}</span>
                ) : (
                  <a href={url} target="_blank" rel="noreferrer" className="link break-all">
                    {chunks}
                  </a>
                ),
            }
          )}
        </p>
      </AlertDescription>
    </Alert>
  )
}
