import { X } from 'lucide-react'
import { ProjectPickerButton } from '@/components/shared/ProjectPickerButton'
import { ProjectPickerModal } from '@/components/shared/ProjectPickerModal'
import { Button } from '@/components/ui/Button'
import {
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/Form'
import { useIntl } from '@/i18n'

interface ProjectPickerFieldProps {
  value: number
  onChange: (value: number) => void
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Fetching the currently selected project lets the picker show its name even
// when it's outside the modal's first page of results (the previous Select
// silently dropped any project beyond the first batch).
export const ProjectPickerField = ({
  value,
  onChange,
  open,
  onOpenChange,
}: ProjectPickerFieldProps) => {
  const { t } = useIntl()

  return (
    <FormItem>
      <FormLabel>
        {t({
          id: 'manageChallengeNew.challengeForm.projectPicker.label',
          defaultMessage: 'Project (optional)',
        })}
      </FormLabel>
      <div className="flex gap-2">
        <FormControl>
          <ProjectPickerButton projectId={value} onClick={() => onOpenChange(true)} />
        </FormControl>
        {value > 0 && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => onChange(0)}
            aria-label={t({
              id: 'manageChallengeNew.challengeForm.projectPicker.clear',
              defaultMessage: 'No project',
            })}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      <FormDescription>
        {t({
          id: 'manageChallengeNew.challengeForm.projectPicker.description',
          defaultMessage:
            "Add the challenge to a project if you wish to share control of it with that project's managers.",
        })}
      </FormDescription>
      <FormMessage />
      <ProjectPickerModal
        open={open}
        onOpenChange={onOpenChange}
        selectedProjectId={value > 0 ? value : undefined}
        onSelectProject={(project) => {
          if (project.id != null) onChange(project.id)
        }}
      />
    </FormItem>
  )
}
