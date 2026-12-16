import { createFileRoute } from '@tanstack/react-router'
import { ManageChallenges } from '@/components/Pages/ManagementPages/ManageChallenges'
import { manageChallengesSearchSchema } from '@/components/Pages/ManagementPages/ManageChallenges/filters'

export const Route = createFileRoute('/_app/manage/challenges')({
  validateSearch: manageChallengesSearchSchema,
  staticData: { pageTitle: 'Manage Challenges' },
  component: ManageChallenges,
})
