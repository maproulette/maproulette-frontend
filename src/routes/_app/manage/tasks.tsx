import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/manage/tasks')({
  beforeLoad: () => {
    throw redirect({ to: '/manage/challenges', replace: true })
  },
})
