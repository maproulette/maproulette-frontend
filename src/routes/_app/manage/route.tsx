import { createFileRoute } from '@tanstack/react-router'
import { ManagementLayout } from '@/components/Pages/ManagementPages/ManagementLayout'
import { ManageAccessProvider } from '@/contexts/ManageAccessContext'

export const Route = createFileRoute('/_app/manage')({
  component: () => (
    <ManageAccessProvider>
      <ManagementLayout />
    </ManageAccessProvider>
  ),
})
