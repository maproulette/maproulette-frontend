import type { Challenge } from '@/types/Challenge'
import { buildFormValues, type ChallengeFormValues } from './challengeFormSchema'

const CLONED_SETTINGS = [
  'cooperativeType',
  'customBasemap',
  'defaultBasemap',
  'defaultBasemapId',
  'defaultPriority',
  'enabled',
  'featured',
  'highPriorityBounds',
  'highPriorityRule',
  'lowPriorityBounds',
  'lowPriorityRule',
  'mediumPriorityBounds',
  'mediumPriorityRule',
  'paused',
  'updateTasks',
] as const

export const buildCloneFormValues = (
  source: Challenge,
  projectId: number | undefined
): ChallengeFormValues => {
  const values = buildFormValues(source, source.parent ?? 0)
  return {
    ...values,
    projectId: projectId ?? values.projectId,
    name: '',
    automatedEditsCodeAgreement: false,
  }
}

export const clonedChallengeSettings = (source: Challenge): Record<string, unknown> => {
  const record = source as unknown as Record<string, unknown>
  const settings: Record<string, unknown> = {}
  for (const key of CLONED_SETTINGS) {
    if (record[key] !== undefined && record[key] !== null) settings[key] = record[key]
  }
  return settings
}
