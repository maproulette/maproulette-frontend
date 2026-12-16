import { useSuspenseQuery } from '@tanstack/react-query'
import { createContext, type ReactNode, useContext, useMemo } from 'react'
import { type ChallengeV3, challengeV3Options } from '@/api/challenge'
import { useTaskContext } from './TaskContext'

type ChallengeContextType = {
  challenge: ChallengeV3
}

const ChallengeContext = createContext<ChallengeContextType | undefined>(undefined)

export const ChallengeProvider = ({ children }: { children: ReactNode }) => {
  const { task } = useTaskContext()
  // the route loader has already fetched it, so this doesn't suspend
  const { data: challenge } = useSuspenseQuery(challengeV3Options(task.parent))

  // Reason: context value must be stable to prevent all consumers from re-rendering
  const value = useMemo(() => ({ challenge }), [challenge])

  return <ChallengeContext.Provider value={value}>{children}</ChallengeContext.Provider>
}

export const useChallengeContext = () => {
  const context = useContext(ChallengeContext)

  if (context === undefined) {
    throw new Error('useChallenge must be used within a ChallengeProvider')
  }

  return context
}
