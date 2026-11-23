import { X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useIntl } from '@/i18n'
import { TaskStatusDialog } from '../TaskStatusDialog'

interface Props {
  selectedIds: number[]
  onClearSelection: () => void
}

export const BulkActionsToolbar = ({ selectedIds, onClearSelection }: Props) => {
  const { t } = useIntl()
  const [statusOpen, setStatusOpen] = useState(false)

  if (selectedIds.length === 0) return null

  return (
    <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 rounded-md border border-line bg-popover p-3 shadow-lg">
      <span className="font-medium text-sm">
        {t(
          {
            id: 'managementPages.bulkActionsToolbar.selectedCount',
            defaultMessage: '{count, number} selected',
            description: 'Number of tasks selected in the task table',
          },
          { count: selectedIds.length }
        )}
      </span>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setStatusOpen(true)}>
          {t({
            id: 'common.changeStatus',
            defaultMessage: 'Change status',
            description: "Opens a dialog to set a task's status",
          })}
        </Button>
        <Button variant="ghost" size="sm" onClick={onClearSelection}>
          <X className="size-3.5" aria-hidden="true" />{' '}
          {t({
            id: 'common.clearSelection',
            defaultMessage: 'Clear selection',
          })}
        </Button>
      </div>
      <TaskStatusDialog
        open={statusOpen}
        onOpenChange={setStatusOpen}
        taskIds={selectedIds}
        onSuccess={onClearSelection}
      />
    </div>
  )
}
