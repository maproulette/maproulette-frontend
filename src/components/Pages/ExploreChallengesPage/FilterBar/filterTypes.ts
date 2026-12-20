export const VIEW_MODES = ['grid', 'list', 'grid-map'] as const

export type ViewMode = (typeof VIEW_MODES)[number]

import type { ChallengeSort } from '@/api/challenge'

export const SORT_BY_VALUES = [
  'popular',
  'active',
  'newest',
  'name',
  'difficulty',
] as const satisfies readonly ChallengeSort[]

export type SortBy = (typeof SORT_BY_VALUES)[number]
