import type { useIntl } from '@/i18n'
import type { BulkEditField } from './bulkEditPayload'

type T = ReturnType<typeof useIntl>['t']

export const bulkEditFieldLabel = (t: T, field: BulkEditField): string => {
  switch (field) {
    case 'instruction':
      return t({ id: 'manageChallengesBulkEdit.field.instruction', defaultMessage: 'Instructions' })
    case 'additionalKeywords':
      return t({
        id: 'manageChallengesBulkEdit.field.additionalKeywords',
        defaultMessage: 'Additional keywords',
      })
    case 'basemap':
      return t({ id: 'manageChallengesBulkEdit.field.basemap', defaultMessage: 'Basemap' })
    case 'priorities':
      return t({ id: 'manageChallengesBulkEdit.field.priorities', defaultMessage: 'Priorities' })
  }
}
