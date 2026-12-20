import { useExploreChallengesSearchContext } from '@/components/Pages/ExploreChallengesPage/contexts/ExploreChallengesSearchContext'
import { Label } from '@/components/ui/Label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import { useIntl } from '@/i18n'
import type { SortBy } from './filterTypes'

export const SortByFilter = () => {
  const { t } = useIntl()
  const { sortBy, setSortBy } = useExploreChallengesSearchContext()
  return (
    <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
      <Label className="whitespace-nowrap font-medium text-fg text-sm">
        {t({ id: 'exploreChallenges.filterBar.sortBy.label', defaultMessage: 'Sort by' })}
      </Label>
      <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortBy)}>
        <SelectTrigger className="h-9 w-full md:w-auto">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="popular">
            {t({
              id: 'exploreChallenges.filterBar.sortBy.popular',
              defaultMessage: 'Popular',
              description: 'Sort order: challenges the most mappers have worked on lately first',
            })}
          </SelectItem>
          <SelectItem value="active">
            {t({
              id: 'exploreChallenges.filterBar.sortBy.active',
              defaultMessage: 'Recently active',
              description: 'Sort order: challenges mappers worked on most recently first',
            })}
          </SelectItem>
          <SelectItem value="newest">
            {t({
              id: 'exploreChallenges.filterBar.sortBy.newest',
              defaultMessage: 'Newest',
              description: 'Sort order: the most recently created challenges first',
            })}
          </SelectItem>
          <SelectItem value="name">
            {t({
              id: 'exploreChallenges.filterBar.sortBy.name',
              defaultMessage: 'Name',
              description: 'Sort order: alphabetical by challenge name',
            })}
          </SelectItem>
          <SelectItem value="difficulty">
            {t({
              id: 'exploreChallenges.filterBar.sortBy.difficulty',
              defaultMessage: 'Difficulty',
              description: 'Sort order: easiest challenges first',
            })}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
