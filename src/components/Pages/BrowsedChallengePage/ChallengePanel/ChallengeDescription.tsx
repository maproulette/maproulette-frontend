import { useBrowsedChallengeContext } from '@/components/Pages/BrowsedChallengePage/contexts/BrowsedChallengeContext'
import { MarkdownContent } from '@/components/shared/MarkdownContent'

export const ChallengeDescription = () => {
  const { challenge } = useBrowsedChallengeContext()
  if (!challenge.description) return null
  return (
    <MarkdownContent shortCodes autoLink={false}>
      {challenge.description}
    </MarkdownContent>
  )
}
