import { Link } from '@tanstack/react-router'
import { ChallengeTaxonomy } from '@/components/shared/ChallengeTaxonomy'
import { Badge } from '@/components/ui/Badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table'
import { useIntl } from '@/i18n'
import { getChallengeTaxonomy } from '@/lib/challengeTaxonomy'
import { DIFFICULTY_ID, percentDone } from '@/lib/challengeV3'
import { formatDate } from '@/lib/date'
import { getDifficultyBadgeColor, getDifficultyLabel } from '@/lib/difficultyLevelData'
import { toChallengeCard } from '@/lib/toChallengeCard'
import { cn } from '@/lib/utils'
import { useChallengeResultsContext } from '../contexts/ChallengeResultsContext'
import { ListFooter } from './ListFooter'

export const ChallengesTableView = () => {
  const { t, locale, formatNumber } = useIntl()
  const { challenges } = useChallengeResultsContext()
  return (
    <div className="min-h-0 w-full flex-1 overflow-auto">
      <div className="w-fit min-w-full pr-4">
        <div className="overflow-clip rounded-lg border-gradient bg-panel">
          <Table scroll={false}>
            <TableHeader className="[&_th]:shadow-[inset_0_-1px_0_var(--line)] [&_tr]:border-b-0">
              <TableRow>
                <TableHead>{t({ id: 'common.name', defaultMessage: 'Name' })}</TableHead>
                <TableHead>
                  {t({
                    id: 'exploreChallenges.challengeList.table.owner',
                    defaultMessage: 'Owner',
                    description: 'Column of the user who a challenge belongs to',
                  })}
                </TableHead>
                <TableHead className="text-center">
                  {t({
                    id: 'exploreChallenges.challengeList.table.percentMapped',
                    defaultMessage: 'Percent mapped',
                  })}
                </TableHead>
                <TableHead className="text-center">
                  {t({ id: 'common.type', defaultMessage: 'Type' })}
                </TableHead>
                <TableHead className="text-center">
                  {t({ id: 'common.difficulty', defaultMessage: 'Difficulty' })}
                </TableHead>
                <TableHead>
                  {t({
                    id: 'exploreChallenges.challengeList.table.lastUpdated',
                    defaultMessage: 'Last updated',
                  })}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {challenges.map((challenge) => {
                const card = toChallengeCard(challenge)
                const taxonomy = getChallengeTaxonomy(card, t)
                const difficulty = DIFFICULTY_ID[challenge.difficulty]
                return (
                  <TableRow key={challenge.id}>
                    <TableCell>
                      <Link
                        to="/challenge/$challengeId"
                        params={{ challengeId: challenge.id.toString() }}
                        className="font-medium text-link hover:underline"
                      >
                        {challenge.name}
                      </Link>
                    </TableCell>
                    <TableCell>{challenge.owner.name}</TableCell>
                    <TableCell className="text-center">
                      {formatNumber(percentDone(challenge.counts) / 100, { style: 'percent' })}
                    </TableCell>
                    <TableCell className="text-center">
                      {taxonomy.length > 0 ? (
                        <ChallengeTaxonomy challenge={card} className="justify-center" />
                      ) : (
                        <span className="text-fg-muted">--</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className={cn(getDifficultyBadgeColor(difficulty), 'text-xs')}
                      >
                        {getDifficultyLabel(t, difficulty)}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(new Date(challenge.modified_at), locale)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>
      <div className="sticky left-0 w-full pr-4">
        <ListFooter />
      </div>
    </div>
  )
}
