import { createFileRoute } from '@tanstack/react-router'
import { challengeOptions } from '@/api/challenge'
import { projectOptions } from '@/api/project'
import { whoamiOptions } from '@/api/user'
import { getParentId } from '@/lib/challengeParent'
import { canAdminChallenge, canManageChallenge } from '@/lib/challengePermissions'
import { ForbiddenError, requireIds } from '@/lib/routeParams'

export const Route = createFileRoute('/_app/manage/challenge/$challengeId')({
  loader: async ({ params, context: { queryClient } }) => {
    requireIds(params)
    const [user, challenge] = await Promise.all([
      queryClient.ensureQueryData(whoamiOptions()),
      queryClient.ensureQueryData(challengeOptions(Number(params.challengeId))),
    ])
    const parentId = getParentId(challenge.parent)
    const project = parentId ? await queryClient.ensureQueryData(projectOptions(parentId)) : null
    if (!canManageChallenge(user, challenge, project?.ownerTeamId)) throw new ForbiddenError()
    return { canAdmin: canAdminChallenge(user, challenge, project?.ownerTeamId) }
  },
  head: () => ({
    meta: [
      {
        title: 'Challenge',
      },
    ],
  }),
})
