import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { projectOptions } from '@/api/project'
import { whoamiOptions } from '@/api/user'
import { ManageChallengeNew } from '@/components/Pages/ManagementPages/ManageChallengeNew'
import { canManageProject } from '@/lib/challengePermissions'
import { ForbiddenError } from '@/lib/routeParams'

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
  loaderDeps: ({ search: { projectId } }) => ({ projectId }),
  loader: async ({ deps: { projectId }, context: { queryClient } }) => {
    if (projectId == null) return
    const [user, project] = await Promise.all([
      queryClient.ensureQueryData(whoamiOptions()),
      queryClient.ensureQueryData(projectOptions(projectId)),
    ])
    if (!canManageProject(user, project)) throw new ForbiddenError()
  },
})
