import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useEffect } from 'react'
import { challengeV3Options } from '@/api/challenge'
import { BrowsedChallengeProvider } from '@/components/Pages/BrowsedChallengePage/contexts/BrowsedChallengeContext'
import { DrawerPortalProvider } from '@/components/TaskInfoPanel/DrawerPortalContext'
import { useSetPageTitle } from '@/contexts/ChromeContext'
import { useChallengeSubscription } from '@/contexts/WebSocketContext'
import { markChallengeDescriptionSeen } from '@/lib/challengeDescriptionSeen'
import { BrowsedChallengePageContent } from './BrowsedChallengePageContent'

export const BrowsedChallengePage = () => {
  const { challengeId } = useParams({ from: '/_app/challenge/$challengeId/' })
  const id = Number(challengeId)
  const { data: challenge } = useQuery(challengeV3Options(id))
  useSetPageTitle(challenge?.name ?? null)
  useChallengeSubscription(id)

  // Being here is reading the description (it's on the panel), so tasks started from this
  // challenge don't get held up by the task page's entry gate.
  useEffect(() => {
    markChallengeDescriptionSeen(id)
  }, [id])

  return (
    <BrowsedChallengeProvider>
      <DrawerPortalProvider>
        <BrowsedChallengePageContent />
      </DrawerPortalProvider>
    </BrowsedChallengeProvider>
  )
}
