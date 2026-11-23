import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ManageChallengeNew } from '@/components/Pages/ManagementPages/ManageChallengeNew'

const challengeSearchSchema = z.object({
  projectId: z.number().optional(),
  cloneFrom: z.number().optional(),
  step: z.literal([2, 3]).optional(),
})

export const Route = createFileRoute('/_app/manage/challenge/new')({
  staticData: { pageTitle: 'Create Challenge' },
  component: () => {
    const { projectId, cloneFrom, step } = Route.useSearch()
    return <ManageChallengeNew projectId={projectId} cloneFromChallengeId={cloneFrom} step={step} />
  },
  validateSearch: challengeSearchSchema,
})
