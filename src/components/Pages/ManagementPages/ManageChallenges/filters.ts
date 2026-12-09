import { z } from 'zod'
import type { ChallengeListParams } from '@/api/challenge'

export const manageChallengesSearchSchema = z.object({
  archived: z.boolean().optional().catch(undefined),
  visibility: z.enum(['public', 'unlisted']).optional().catch(undefined),
  role: z.literal('admin').optional().catch(undefined),
  q: z.string().optional().catch(undefined),
})

export type ManageChallengesSearch = z.infer<typeof manageChallengesSearchSchema>

/** How many of the Filters menu's choices differ from their defaults. */
export const countActiveFilters = ({ archived, visibility, role }: ManageChallengesSearch) =>
  [archived, visibility, role].filter(Boolean).length

export const toListParams = ({
  archived,
  visibility,
  role,
  q,
}: ManageChallengesSearch): ChallengeListParams => ({
  // without role= the list holds every public challenge
  role: role ?? 'read',
  archived: archived ?? false,
  visibility,
  q: q?.trim() || undefined,
})
