import { useState } from 'react'
import { toast } from 'sonner'
import { useBulkUpdateTaskStatus } from '@/api/task'
import { TASK_STATUS_OPTIONS } from '@/components/Pages/ManagementPages/taskStatusLabels'
import { Button } from '@/components/ui/Button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import { useIntl } from '@/i18n'
import { getApiErrorMessage } from '@/lib/apiError'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  taskIds: number[]
  initialStatus?: number
  onSuccess?: () => void
}

export const TaskStatusDialog = ({ open, onOpenChange, ...props }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent size="sm" aria-describedby={undefined}>
      {/* Mounted per opening, so the picker starts from initialStatus each time. */}
      <TaskStatusForm close={() => onOpenChange(false)} {...props} />
    </DialogContent>
  </Dialog>
)

const TaskStatusForm = ({
  close,
  taskIds,
  initialStatus = 0,
  onSuccess,
}: Omit<Props, 'open' | 'onOpenChange'> & { close: () => void }) => {
  const { t } = useIntl()
  const [status, setStatus] = useState(String(initialStatus))
  const update = useBulkUpdateTaskStatus()
  const count = taskIds.length

  const save = () =>
    update.mutate(
      { taskIds, status: Number(status) },
      {
        onSuccess: () => {
          toast.success(
            t(
              {
                id: 'managementPages.taskStatusDialog.updated',
                defaultMessage: '{count, plural, one {Updated # task} other {Updated # tasks}}',
              },
              { count }
            )
          )
          close()
          onSuccess?.()
        },
        onError: async (error) => {
          toast.error(
            t({
              id: 'managementPages.taskStatusDialog.error',
              defaultMessage: "Some tasks weren't updated",
            }),
            { description: await getApiErrorMessage(error) }
          )
        },
      }
    )

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {t(
            {
              id: 'managementPages.taskStatusDialog.title',
              defaultMessage:
                '{count, plural, one {Change task status} other {Change the status of # tasks}}',
            },
            { count }
          )}
        </DialogTitle>
      </DialogHeader>
      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger aria-label={t({ id: 'common.status', defaultMessage: 'Status' })}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TASK_STATUS_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={String(opt.value)}>
              {t(opt.label)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <DialogFooter>
        <Button variant="outline" onClick={close} disabled={update.isPending}>
          {t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
        </Button>
        <Button onClick={save} disabled={update.isPending}>
          {t({ id: 'common.save', defaultMessage: 'Save' })}
        </Button>
      </DialogFooter>
    </>
  )
}
