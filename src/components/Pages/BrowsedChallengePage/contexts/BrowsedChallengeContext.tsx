import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { createContext, type ReactNode, useContext, useMemo } from 'react'
import {
  type ChallengeV3,
  challengeFavoritedOptions,
  challengeLikedOptions,
  challengeReportsOptions,
  challengeV3Options,
} from '@/api/challenge'
import { managedProjectsOptions } from '@/api/project'
import { useAuthContext } from '@/contexts/AuthContext'
import { useIntl } from '@/i18n'
import { canManage } from '@/lib/challengeV3'
import { formatLongDate } from '@/lib/date'
import { runnableQuery } from '@/lib/overpassArea'
import { type ChallengeReport, isOpenReport } from '@/types/ChallengeReport'
import type { User } from '@/types/User'

type BrowsedChallengeContextType = {
  challenge: ChallengeV3
  user: User | undefined
  isFavorited?: boolean
  isLiked?: boolean
  canClone?: boolean
  canManage: boolean
  formattedDate: string
  overpassQuery: string | undefined
  /**
   * Whether anyone has an open report against this challenge, which is what the
   * footer notice announces. Reports are public: filing one also posts a
   * challenge comment naming the reporter and quoting what they wrote.
   */
  hasOpenReport: boolean
  /**
   * The current user's own still-open report, if they filed one. Only used to
   * keep them from filing a second one on top of it.
   */
  openReport: ChallengeReport | undefined
  isCheckingReport: boolean
}

const BrowsedChallengeContext = createContext<BrowsedChallengeContextType | undefined>(undefined)

export const BrowsedChallengeProvider = ({ children }: { children: ReactNode }) => {
  const { locale } = useIntl()
  const { challengeId } = useParams({ from: '/_app/challenge/$challengeId/' })
  // the route loader has already fetched it, so this doesn't suspend
  const { data: challenge } = useSuspenseQuery(challengeV3Options(Number(challengeId)))
  const { user } = useAuthContext()

  const { data: favoriteData } = useQuery(challengeFavoritedOptions(challenge.id))

  const { data: likeData } = useQuery(challengeLikedOptions(challenge.id))

  const { data: managedProjects } = useQuery(
    managedProjectsOptions({
      limit: 1,
      page: 0,
      onlyEnabled: false,
      onlyOwned: false,
      searchString: '',
    })
  )

  const formattedDate = formatLongDate(new Date(challenge.created_at), locale)

  // One listing answers both questions the page asks about reports: whether the
  // challenge has been reported at all, and whether this reader is the one who
  // reported it and so should not be invited to file another.
  const { data: reports, isLoading: isCheckingReport } = useQuery(
    challengeReportsOptions(challenge.id)
  )
  const openReports = useMemo(() => (reports ?? []).filter(isOpenReport), [reports])
  const hasOpenReport = openReports.length > 0
  const openReport = openReports.find((report) => !!user && report.reporterId === user.id)

  // Reason: context value must be stable to prevent all consumers from re-rendering
  const value = useMemo<BrowsedChallengeContextType>(
    () => ({
      challenge,
      user,
      isFavorited: favoriteData?.isFavorited,
      isLiked: likeData?.isLiked,
      canClone: !!user && managedProjects && managedProjects.length > 0,
      canManage: canManage(challenge),
      formattedDate,
      overpassQuery: runnableQuery(challenge.metadata),
      hasOpenReport,
      openReport,
      isCheckingReport,
    }),
    [
      challenge,
      user,
      favoriteData?.isFavorited,
      likeData?.isLiked,
      managedProjects,
      formattedDate,
      hasOpenReport,
      openReport,
      isCheckingReport,
    ]
  )

  return (
    <BrowsedChallengeContext.Provider value={value}>{children}</BrowsedChallengeContext.Provider>
  )
}

export const useBrowsedChallengeContext = () => {
  const context = useContext(BrowsedChallengeContext)

  if (context === undefined) {
    throw new Error('useBrowsedChallenge must be used within a BrowsedChallengeProvider')
  }

  return context
}
