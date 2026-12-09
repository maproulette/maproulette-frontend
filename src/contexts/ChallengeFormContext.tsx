import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useMemo } from 'react'
import { toast } from 'sonner'
import {
  type ChallengeV3,
  challengeV3Options,
  useCreateChallenge,
  useMoveChallenge,
  usePatchChallenge,
} from '@/api/challenge'
import { projectOptions } from '@/api/project'
import { useTaskUpload } from '@/components/Pages/ManagementPages/ChallengeTasks/useTaskUpload'
import type { ChallengeFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'
import { buildCloneFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/cloneChallenge'
import { useAuthContext } from '@/contexts/AuthContext'
import { buildChallengePatch, buildNewChallenge } from '@/contexts/challengeSubmission'
import { useIntl } from '@/i18n'
import { getErrorMessage } from '@/lib/apiError'
import { isHomeProject } from '@/lib/challengeParent'
import { mergeMetadata, metadataFits } from '@/lib/challengeV3'
import { overpassMetadata, queryTooLong, type SavedArea } from '@/lib/overpassArea'
import type { TaskFeature } from '@/lib/overpassTasks'
import { encodeTasks, taskUploadBody } from '@/lib/taskFile'

/**
 * A new challenge's tasks, from the step before the form: the results of an
 * Overpass query, or a GeoJSON file.
 */
export type NewChallengeTasks =
  | { kind: 'overpass'; query: string; area: SavedArea | null; tasks: TaskFeature[] }
  | { kind: 'geojson'; file: File; featureCount: number }

interface ChallengeFormContextType {
  challenge?: ChallengeV3
  newTasks?: NewChallengeTasks | null
  initialValues?: ChallengeFormValues
  projectId?: number
  isLoading: boolean
  onSubmit: (values: ChallengeFormValues) => Promise<void>
  onCancel: () => void
  /** Back to the previous step of creating a challenge. */
  onBack?: () => void
}

const ChallengeFormContext = createContext<ChallengeFormContextType | undefined>(undefined)

export const CreateChallengeFormProvider = ({
  children,
  projectId,
  cloneSource,
  newTasks,
  onBack,
}: {
  children: ReactNode
  projectId?: number
  cloneSource?: ChallengeV3
  /** Null only while the form is hidden, before the step that picks them. */
  newTasks: NewChallengeTasks | null
  onBack: () => void
}) => {
  const navigate = useNavigate()
  const { t } = useIntl()
  const queryClient = useQueryClient()
  const { user } = useAuthContext()
  const initialValues = useMemo(
    () => (cloneSource ? buildCloneFormValues(cloneSource, projectId) : undefined),
    [cloneSource, projectId]
  )
  const createChallenge = useCreateChallenge()
  const moveChallenge = useMoveChallenge()
  const patchChallenge = usePatchChallenge()
  const { uploadTasks, openChallenge, openTasks } = useTaskUpload()

  const onSubmit = useCallback(
    async (values: ChallengeFormValues) => {
      if (!newTasks) throw new Error('There are no tasks to create the challenge with')
      if (!user) throw new Error('Only a signed-in user can create a challenge')
      const metadata =
        newTasks.kind === 'overpass'
          ? mergeMetadata({}, overpassMetadata(newTasks.query, newTasks.area))
          : {}
      if (!metadataFits(metadata)) throw new Error(queryTooLong(t))
      const body =
        newTasks.kind === 'overpass'
          ? await encodeTasks(newTasks.tasks)
          : await taskUploadBody(newTasks.file)

      const { id } = await createChallenge.mutateAsync(
        buildNewChallenge(values, cloneSource?.imagery ?? null, metadata)
      )

      // The challenge exists from here on, so subsequent failures are reported
      // with the form left intact so the user can fix it.
      const reportFailure = async (error: unknown, message: string) =>
        toast.error(message, { description: await getErrorMessage(error, '') })

      if (values.projectId) {
        const project = await queryClient.fetchQuery(projectOptions(values.projectId))
        if (!isHomeProject(project, user.osmProfile.id)) {
          await moveChallenge
            .mutateAsync({ challengeId: id, toProjectId: values.projectId })
            .catch((error) =>
              reportFailure(
                error,
                t({
                  id: 'challengeForm.moveFailed',
                  defaultMessage:
                    "The challenge was created, but it couldn't be added to the project.",
                })
              )
            )
        }
      }

      if (!(await uploadTasks(id, body))) {
        toast.error(
          t({
            id: 'challengeForm.uploadFailed',
            defaultMessage:
              "The challenge was created, but its tasks couldn't be uploaded. It stays unlisted until you make it public.",
          })
        )
        openTasks(id)
        return
      }

      await patchChallenge
        .mutateAsync({ challengeId: id, patch: { visibility: 'public' } })
        .catch((error) =>
          reportFailure(
            error,
            t({
              id: 'challengeForm.publishFailed',
              defaultMessage: "The challenge was created, but it couldn't be made public.",
            })
          )
        )
      openChallenge(id)
    },
    [
      createChallenge,
      moveChallenge,
      patchChallenge,
      uploadTasks,
      openChallenge,
      openTasks,
      queryClient,
      t,
      user,
      cloneSource,
      newTasks,
    ]
  )

  const onCancel = useCallback(() => {
    if (projectId) {
      navigate({ to: '/manage/project/$projectId', params: { projectId: projectId.toString() } })
    } else {
      navigate({ to: '/manage/challenges' })
    }
  }, [navigate, projectId])

  const value = useMemo<ChallengeFormContextType>(
    () => ({
      newTasks,
      initialValues,
      projectId,
      isLoading: false,
      onSubmit,
      onCancel,
      onBack,
    }),
    [newTasks, initialValues, projectId, onSubmit, onCancel, onBack]
  )

  return <ChallengeFormContext.Provider value={value}>{children}</ChallengeFormContext.Provider>
}

export const EditChallengeFormProvider = ({
  children,
  challengeId,
}: {
  children: ReactNode
  challengeId: number
}) => {
  const navigate = useNavigate()
  const { data: challenge, isLoading } = useQuery(challengeV3Options(challengeId))
  const patchChallenge = usePatchChallenge()

  const onSubmit = useCallback(
    async (values: ChallengeFormValues) => {
      if (!challenge) throw new Error('The challenge has not loaded yet')
      await patchChallenge.mutateAsync({
        challengeId,
        patch: buildChallengePatch(values, challenge),
      })

      navigate({
        to: '/manage/challenge/$challengeId',
        params: { challengeId: String(challengeId) },
      })
    },
    [challenge, challengeId, navigate, patchChallenge]
  )

  const onCancel = useCallback(() => {
    navigate({
      to: '/manage/challenge/$challengeId',
      params: { challengeId: String(challengeId) },
    })
  }, [challengeId, navigate])

  const value = useMemo<ChallengeFormContextType>(
    () => ({
      challenge,
      isLoading,
      onSubmit,
      onCancel,
    }),
    [challenge, isLoading, onSubmit, onCancel]
  )

  return <ChallengeFormContext.Provider value={value}>{children}</ChallengeFormContext.Provider>
}

export const useChallengeFormContext = () => {
  const context = useContext(ChallengeFormContext)
  if (!context) {
    throw new Error('useChallengeFormContext must be used within a ChallengeFormProvider')
  }
  return context
}
