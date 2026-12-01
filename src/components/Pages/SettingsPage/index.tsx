import { useParams } from '@tanstack/react-router'
import { ManageFormLayout } from '@/components/shared/ManageFormLayout'
import { useAuthContext } from '@/contexts/AuthContext'
import type { SettingsTab } from './tabs'
import { UserSettingsForm } from './UserSettingsForm'

export const SettingsPage = () => {
  const { user } = useAuthContext()
  // The route's loader rejects anything that isn't a SettingsTab
  const tab = useParams({ from: '/_app/settings/$tab' }).tab as SettingsTab

  return (
    <ManageFormLayout className="px-4">
      {user && <UserSettingsForm user={user} tab={tab} />}
    </ManageFormLayout>
  )
}
