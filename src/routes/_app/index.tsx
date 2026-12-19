import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { Challenges } from '@/components/Pages/ExploreChallengesPage'
import { SORT_BY_VALUES } from '@/components/Pages/ExploreChallengesPage/FilterBar/filterTypes'

const challengesSearchSchema = z.object({
  viewMode: z.enum(['grid', 'list', 'grid-map']).optional().catch('grid-map'),
  sortBy: z.enum(SORT_BY_VALUES).optional().catch('default'),
  osm_type: z.enum(['N', 'W', 'R']).optional(),
  osm_id: z.number().optional(),
})

export const Route = createFileRoute('/_app/')({
  validateSearch: challengesSearchSchema,
  staticData: { pageTitle: 'Explore Challenges' },
  head: () => ({
    meta: [
      {
        title: 'Challenges',
      },
    ],
  }),
  component: Challenges,
})
