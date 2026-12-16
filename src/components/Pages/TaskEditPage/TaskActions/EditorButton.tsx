import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useUpdateUserSettings } from '@/api/user'
import { Button } from '@/components/ui/Button'
import { DisabledTooltip } from '@/components/ui/DisabledTooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu'
import { KbdBinding } from '@/components/ui/Kbd'
import { useAuthContext } from '@/contexts/AuthContext'
import { useIntl } from '@/i18n'
import { EDITOR, EDITOR_LABELS, EDITOR_NAMES, EDITORS } from '@/lib/editors'
import { logger } from '@/lib/logger'
import type { Task } from '@/types/Task'
import { EDITOR_BINDINGS } from '../useTaskShortcuts'
import { useEditorLaunch } from './useEditorLaunch'

interface EditorButtonProps {
  task: Task
}

export const EditorButton = ({ task }: EditorButtonProps) => {
  const { t } = useIntl()
  const { user } = useAuthContext()
  const [isSaving, setIsSaving] = useState(false)
  const updateEditorMutation = useUpdateUserSettings()
  const {
    openEditor,
    openDefaultEditor,
    defaultEditor,
    primaryEditor,
    isTagFix,
    unavailableReason,
  } = useEditorLaunch(task)

  // The primary button opens embedded iD for a tag fix, so it must say so
  // rather than advertising the mapper's usual editor.
  const shownEditor = isTagFix ? EDITOR.id : primaryEditor

  const handleSetDefaultEditor = async (editorValue: number) => {
    if (editorValue === defaultEditor || !user?.id) {
      return
    }

    setIsSaving(true)
    try {
      await updateEditorMutation.mutateAsync(
        {
          userId: user.id,
          settings: {
            ...user.settings,
            defaultEditor: editorValue,
          },
        },
        {
          onSuccess: () =>
            toast.success(
              t({
                id: 'taskEditPage.taskActions.editorButton.defaultUpdated',
                defaultMessage: 'Default editor updated',
              })
            ),
          onError: () =>
            toast.error(
              t({
                id: 'taskEditPage.taskActions.editorButton.defaultUpdateFailed',
                defaultMessage: 'Failed to update default editor',
              })
            ),
        }
      )
    } catch (error) {
      logger.error('Error setting default editor', { error })
    } finally {
      setIsSaving(false)
    }
  }

  const shortLabel = (editor: number) => {
    if (editor === EDITOR.josmLayer)
      return t({
        id: 'taskEditPage.taskActions.editorButton.short.josmLayer',
        defaultMessage: 'JOSM Layer',
      })
    if (editor === EDITOR.josmFeatures)
      return t({
        id: 'taskEditPage.taskActions.editorButton.short.josmFeatures',
        defaultMessage: 'JOSM Features',
      })
    return EDITOR_NAMES[editor]
  }

  const busy = isSaving || updateEditorMutation.isPending

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center">
        <Button
          size="sm"
          onClick={openDefaultEditor}
          className="gap-2 rounded-r-none rounded-l-full border-r border-r-background/20"
          variant="default"
          title={t(
            {
              id: 'taskEditPage.taskActions.editorButton.openTaskIn',
              defaultMessage: 'Open task in {editor}',
            },
            { editor: EDITOR_NAMES[shownEditor] }
          )}
          disabled={busy}
        >
          <span className="hidden sm:inline">{t(EDITOR_LABELS[shownEditor])}</span>
          <span className="sm:hidden">{shortLabel(shownEditor)}</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="sm"
              variant="default"
              className="rounded-r-full rounded-l-none px-2"
              title={t({
                id: 'taskEditPage.taskActions.editorButton.chooseEditor',
                defaultMessage: 'Open in another editor, or change the default',
              })}
              disabled={busy}
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            {/* Opening a specific editor is its own action, listed with the key
                that does the same thing, so the shortcuts are discoverable
                right where a mapper goes looking for an editor. */}
            <DropdownMenuLabel>
              {t({
                id: 'taskEditPage.taskActions.editorButton.openIn',
                defaultMessage: 'Open this task in:',
              })}
            </DropdownMenuLabel>
            {EDITORS.map((editor) => {
              const reason = unavailableReason(editor)
              return (
                <DisabledTooltip
                  key={`open-${editor}`}
                  show={!!reason}
                  message={reason ?? ''}
                  className="flex w-full"
                  side="left"
                >
                  <DropdownMenuItem
                    className="w-full"
                    onClick={() => openEditor(editor)}
                    disabled={busy || !!reason}
                  >
                    <span className="flex-1">{t(EDITOR_LABELS[editor])}</span>
                    {EDITOR_BINDINGS[editor] && <KbdBinding binding={EDITOR_BINDINGS[editor]} />}
                  </DropdownMenuItem>
                </DisabledTooltip>
              )
            })}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>
              {t({
                id: 'taskEditPage.taskActions.editorButton.setDefaultEditor',
                defaultMessage: 'Set Default Editor:',
              })}
            </DropdownMenuLabel>
            {EDITORS.map((editor) => (
              <DropdownMenuItem
                key={`default-${editor}`}
                onClick={() => handleSetDefaultEditor(editor)}
                className={editor === defaultEditor ? 'bg-muted font-medium' : ''}
                disabled={busy}
              >
                <span className="mr-2">{editor === defaultEditor ? '✓' : ' '}</span>
                {t(EDITOR_LABELS[editor])}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
