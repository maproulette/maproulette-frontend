import { createFileRoute } from '@tanstack/react-router'
import { challengeV3Options } from '@/api/challenge'
import { canManage } from '@/lib/challengeV3'
import { ForbiddenError, requireIds } from '@/lib/routeParams'

export const Route = createFileRoute('/_app/manage/challenge/$challengeId')({
  loader: async ({ params, context: { queryClient } }) => {
    requireIds(params)
    const challenge = await queryClient.ensureQueryData(
      challengeV3Options(Number(params.challengeId))
    )
    if (!canManage(challenge)) throw new ForbiddenError()
  },
  head: () => ({
    meta: [
      {
        title: 'Challenge',
      },
    ],
  }),
})
