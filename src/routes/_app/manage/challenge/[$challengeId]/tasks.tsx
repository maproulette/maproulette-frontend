import { createFileRoute } from '@tanstack/react-router'
import { ManageChallengeTasks } from '@/components/Pages/ManagementPages/ChallengeTasks'

const ChallengeTasksRouteComponent = () => {
  const { challengeId } = Route.useParams()
  return <ManageChallengeTasks challengeId={Number(challengeId)} />
}

export const Route = createFileRoute('/_app/manage/challenge/$challengeId/tasks')({
  staticData: { pageTitle: 'Update Tasks' },
  component: ChallengeTasksRouteComponent,
})
