import { createFileRoute, notFound } from '@tanstack/react-router'
import { SettingsPage } from '@/components/Pages/SettingsPage'
import { isSettingsTab } from '@/components/Pages/SettingsPage/tabs'

export const Route = createFileRoute('/_app/settings/$tab')({
  loader: ({ params }) => {
    if (!isSettingsTab(params.tab)) throw notFound()
  },
  staticData: { pageTitle: 'Settings' },
  head: () => ({
    meta: [
      {
        title: 'Settings',
      },
    ],
  }),
  component: SettingsPage,
})
