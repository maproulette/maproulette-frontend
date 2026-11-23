import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useUploadTasks } from '@/api/challenge'
import { useIntl } from '@/i18n'

/** Uploads a challenge's tasks, and says how it went. */
export const useTaskUpload = () => {
  const { t } = useIntl()
  const navigate = useNavigate()
  const upload = useUploadTasks()

  /** Whether the upload worked. If it didn't, `useLastUploadError` has the reason. */
  const uploadTasks = async (challengeId: number, body: Blob): Promise<boolean> => {
    let summary: Awaited<ReturnType<typeof upload.mutateAsync>>
    try {
      summary = await upload.mutateAsync({ challengeId, body })
    } catch {
      return false
    }
    toast.success(
      t(
        {
          id: 'challengeTasks.uploadSuccess',
          defaultMessage:
            'Tasks uploaded: {created, number} created, {updated, number} updated, {unchanged, number} unchanged, {reopened, number} reopened and {closed, number} closed. {open, plural, one {# task is} other {# tasks are}} open now.',
        },
        { ...summary, open: summary.open_tasks }
      )
    )
    return true
  }

  const openChallenge = (challengeId: number) =>
    navigate({ to: '/manage/challenge/$challengeId', params: { challengeId: String(challengeId) } })

  const openTasks = (challengeId: number) =>
    navigate({
      to: '/manage/challenge/$challengeId/tasks',
      params: { challengeId: String(challengeId) },
    })

  return { uploadTasks, openChallenge, openTasks, isUploading: upload.isPending }
}
