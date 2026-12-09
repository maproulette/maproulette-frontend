import { useBrowsedChallengeContext } from '@/components/Pages/BrowsedChallengePage/contexts/BrowsedChallengeContext'
import { useAuthContext } from '@/contexts/AuthContext'
import { CommentsModal } from './CommentsModal'
import { OverpassModal } from './OverpassModal'
import { ReportHistoryModal } from './ReportHistoryModal'
import { ReportModal } from './ReportModal'

export const ChallengeModals = () => {
  const { user } = useAuthContext()
  const { overpassQuery } = useBrowsedChallengeContext()

  return (
    <>
      {user && <ReportModal />}
      {/* Reports are public, so this one is not gated on being signed in. */}
      <ReportHistoryModal />
      <CommentsModal />
      {overpassQuery && <OverpassModal query={overpassQuery} />}
    </>
  )
}
