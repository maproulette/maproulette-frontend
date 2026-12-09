import { useMemo } from 'react'
import { toast } from 'sonner'
import { useIntl } from '@/i18n'
import { logger } from '@/lib/logger'

export const useManageActionErrors = () => {
  const { t } = useIntl()

  return useMemo(() => {
    const report = (logMessage: string, message: string) => (error: unknown) => {
      logger.error(logMessage, { error })
      toast.error(message)
    }

    return {
      projectSave: report(
        'Failed to update project',
        t({
          id: 'managementPages.actionErrors.projectSave',
          defaultMessage: 'Unable to save your changes',
        })
      ),
      projectDelete: report(
        'Failed to delete project',
        t({
          id: 'managementPages.actionErrors.projectDelete',
          defaultMessage: 'Unable to delete project.',
        })
      ),
    }
  }, [t])
}
