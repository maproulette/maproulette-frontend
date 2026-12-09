import { createFileRoute } from '@tanstack/react-router'
import { projectOptions } from '@/api/project'
import { whoamiOptions } from '@/api/user'
import { canAdminProject, canManageProject } from '@/lib/challengePermissions'
import { ForbiddenError, requireIds } from '@/lib/routeParams'

export const Route = createFileRoute('/_app/manage/project/$projectId')({
  loader: async ({ params, context: { queryClient } }) => {
    requireIds(params)
    const [user, project] = await Promise.all([
      queryClient.ensureQueryData(whoamiOptions()),
      queryClient.ensureQueryData(projectOptions(Number(params.projectId))),
    ])
    if (!canManageProject(user, project)) throw new ForbiddenError()
    return { canAdmin: canAdminProject(user, project) }
  },
  head: () => ({
    meta: [
      {
        title: 'Project',
      },
    ],
  }),
})
