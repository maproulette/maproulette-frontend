import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useMemo } from 'react'
import { toast } from 'sonner'
import {
  challengeOptions,
  challengeTagsOptions,
  useCreateChallenge,
  useRemoveChallengeKeywords,
  useUpdateChallenge,
} from '@/api/challenge'
import { useTaskUpload } from '@/components/Pages/ManagementPages/ChallengeTasks/useTaskUpload'
import type { ChallengeFormValues } from '@/components/Pages/ManagementPages/ManageChallengeNew/ChallengeForm'
import { removedKeywords } from '@/components/Pages/ManagementPages/ManageChallengeNew/challengeKeywords'
import {
  buildCloneFormValues,
  clonedChallengeSettings,
} from '@/components/Pages/ManagementPages/ManageChallengeNew/cloneChallenge'
import { buildChallengeSubmission } from '@/contexts/challengeSubmission'
import { useIntl } from '@/i18n'
import type { TaskFeature } from '@/lib/overpassTasks'
import { encodeTasks, taskUploadBody } from '@/lib/taskFile'
import type { Challenge } from '@/types/Challenge'

/**
 * A new challenge's tasks, from the step before the form: the results of an
 * Overpass query, or a GeoJSON file.
 */
export type NewChallengeTasks =
  | { kind: 'overpass'; query: string; tasks: TaskFeature[] }
  | { kind: 'geojson'; file: File; featureCount: number }

interface ChallengeFormContextType {
  challenge?: Challenge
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

const useChallengeWithKeywords = (challengeId: number) => {
  const { data, isLoading } = useQuery(challengeOptions(challengeId))
  const keywords = useQuery(challengeTagsOptions(challengeId))
  const challenge = useMemo<Challenge | undefined>(
    () =>
      data && !keywords.isPending
        ? { ...data, tags: keywords.data?.map(({ name }) => name) ?? [] }
        : undefined,
    [data, keywords.isPending, keywords.data]
  )
  return { challenge, isLoading: isLoading || keywords.isLoading }
}

export const CreateChallengeFormProvider = ({
  children,
  projectId,
  cloneFromChallengeId,
  newTasks,
  onBack,
}: {
  children: ReactNode
  projectId?: number
  cloneFromChallengeId?: number
  /** Null only while the form is hidden, before the step that picks them. */
  newTasks: NewChallengeTasks | null
  onBack: () => void
}) => {
  const navigate = useNavigate()
  const { t } = useIntl()
  const { challenge: cloneSource, isLoading: isLoadingCloneSource } = useChallengeWithKeywords(
    cloneFromChallengeId ?? 0
  )
  const initialValues = useMemo(
    () => (cloneSource ? buildCloneFormValues(cloneSource, projectId) : undefined),
    [cloneSource, projectId]
  )
  const createChallengeMutation = useCreateChallenge()
  const { uploadTasks, openChallenge, openTasks } = useTaskUpload()

  const onSubmit = useCallback(
    async (values: ChallengeFormValues) => {
      const selectedProjectId = values.projectId
      if (!selectedProjectId) {
        throw new Error(
          t({
            id: 'challengeForm.errors.projectIdRequired',
            defaultMessage: 'Project ID is required to create a challenge',
          })
        )
      }

      if (!newTasks) throw new Error('There are no tasks to create the challenge with')
      const challengeData = buildChallengeSubmission(values, true, cloneSource)
      if (newTasks.kind === 'overpass') challengeData.overpassQL = newTasks.query
      const body =
        newTasks.kind === 'overpass'
          ? await encodeTasks(newTasks.tasks)
          : await taskUploadBody(newTasks.file)

      const newChallenge = await createChallengeMutation.mutateAsync({
        projectId: selectedProjectId,
        challengeData: cloneSource
          ? { ...clonedChallengeSettings(cloneSource), ...challengeData }
          : challengeData,
      })

      // A failed upload leaves the challenge empty rather than deleting it, so
      // the user can fix the file and upload it from the tasks page, which
      // shows why it failed.
      if (await uploadTasks(newChallenge.id, body)) {
        openChallenge(newChallenge.id)
      } else {
        toast.error(
          t({
            id: 'challengeForm.uploadFailed',
            defaultMessage: "The challenge was created, but its tasks couldn't be uploaded.",
          })
        )
        openTasks(newChallenge.id)
      }
    },
    [createChallengeMutation, uploadTasks, openChallenge, openTasks, t, cloneSource, newTasks]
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
      isLoading: isLoadingCloneSource,
      onSubmit,
      onCancel,
      onBack,
    }),
    [newTasks, initialValues, projectId, isLoadingCloneSource, onSubmit, onCancel, onBack]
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
  const { challenge, isLoading } = useChallengeWithKeywords(challengeId)
  const updateChallengeMutation = useUpdateChallenge()
  const removeKeywordsMutation = useRemoveChallengeKeywords()

  const onSubmit = useCallback(
    async (values: ChallengeFormValues) => {
      const challengeData = buildChallengeSubmission(values, false, challenge)

      const removed = removedKeywords(challenge?.tags ?? [], challengeData.tags ?? [])
      if (removed.length > 0) {
        await removeKeywordsMutation.mutateAsync({ challengeId, keywords: removed })
      }

      await updateChallengeMutation.mutateAsync({
        challengeId,
        updates: challengeData,
      })

      navigate({
        to: '/manage/challenge/$challengeId',
        params: { challengeId: String(challengeId) },
      })
    },
    [challenge, challengeId, navigate, removeKeywordsMutation, updateChallengeMutation]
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
      projectId: challenge?.parent,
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
