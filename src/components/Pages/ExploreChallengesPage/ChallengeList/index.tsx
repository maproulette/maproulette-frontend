import { AlertCircle } from 'lucide-react'
import { ChallengeCard } from '@/components/shared/ChallengeCard'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/Empty'
import { Loader } from '@/components/ui/Loader'
import { useIntl } from '@/i18n'
import { toChallengeCard } from '@/lib/toChallengeCard'
import { cn } from '@/lib/utils'
import { useChallengeResultsContext } from '../contexts/ChallengeResultsContext'
import { useExploreChallengesSearchContext } from '../contexts/ExploreChallengesSearchContext'
import { ChallengeActionMenu } from './ChallengeActionMenu'
import { ChallengesTableView } from './ChallengesTableView'
import { ListFooter } from './ListFooter'

export const ChallengeList = () => {
  const { t } = useIntl()
  const { viewMode } = useExploreChallengesSearchContext()
  const { challenges, error, isLoadingState, showEmptyState, showErrorState } =
    useChallengeResultsContext()

  return (
    <div className="@container relative flex h-full w-full flex-1 flex-col overflow-hidden">
      <div
        className={cn(
          'absolute inset-0 z-10 flex items-center justify-center bg-panel/40 transition-opacity duration-200',
          isLoadingState ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      >
        <Loader
          message={t({ id: 'common.loadingChallenges', defaultMessage: 'Loading challenges...' })}
        />
      </div>

      {showErrorState ? (
        <div className="min-h-0 w-full flex-1 overflow-y-auto">
          <Empty className="p-4">
            <EmptyHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-danger/10">
                <AlertCircle className="h-6 w-6 text-danger" />
              </div>
              <EmptyTitle>
                {t({
                  id: 'exploreChallenges.challengeList.errorTitle',
                  defaultMessage: 'Failed to load challenges',
                })}
              </EmptyTitle>
              <EmptyDescription>
                {error?.message ||
                  t({
                    id: 'common.unexpectedErrorTryAgain',
                    defaultMessage: 'An unexpected error occurred. Please try again.',
                  })}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : showEmptyState ? (
        <div className="min-h-0 w-full flex-1 overflow-y-auto">
          <Empty className="p-4">
            <EmptyHeader>
              <EmptyTitle>
                {t({ id: 'common.noChallengesFound', defaultMessage: 'No challenges found' })}
              </EmptyTitle>
              <EmptyDescription>
                {t({
                  id: 'exploreChallenges.challengeList.emptyDescription',
                  defaultMessage: 'Try adjusting your search filters or map bounds.',
                })}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : challenges.length > 0 && viewMode === 'list' ? (
        <ChallengesTableView />
      ) : challenges.length > 0 ? (
        <div className="min-h-0 w-full flex-1 overflow-y-auto">
          <div className={viewMode === 'grid-map' ? 'pr-4 md:pr-3' : 'pr-4'}>
            <div
              className={cn(
                'w-full gap-4',
                viewMode === 'grid-map'
                  ? 'grid @[1100px]:grid-cols-3 @[700px]:grid-cols-2 grid-cols-1'
                  : 'grid'
              )}
              style={
                viewMode === 'grid-map'
                  ? undefined
                  : { gridTemplateColumns: 'repeat(auto-fill, minmax(min(485px, 100%), 1fr))' }
              }
            >
              {challenges.map((c) => (
                <ChallengeCard
                  key={c.id}
                  challenge={toChallengeCard(c)}
                  parentName={c.owner.name}
                  actions={<ChallengeActionMenu challenge={c} />}
                />
              ))}
            </div>
            <ListFooter />
          </div>
        </div>
      ) : null}
    </div>
  )
}
