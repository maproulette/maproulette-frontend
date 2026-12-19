import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { ViewModeToggle } from '@/components/shared/ViewModeToggle'
import { Button } from '@/components/ui/Button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/Collapsible'
import { useIsDesktopLayoutContext } from '@/contexts/LayoutContext'
import { useIntl } from '@/i18n'
import { useExploreChallengesSearchContext } from '../contexts/ExploreChallengesSearchContext'
import { LocationSearchFilter } from './LocationSearchFilter'
import { SortByFilter } from './SortByFilter'

const VIEW_MODES = ['grid-map', 'grid', 'list'] as const

/**
 * Location search, sort and view mode for the explore page, sitting above the
 * results. Writing the filter state back to the URL is the provider's job, not
 * this component's.
 */
export const FilterBar = () => {
  const { t } = useIntl()
  const { viewMode, setViewMode, locationOsmType, locationOsmId } =
    useExploreChallengesSearchContext()
  const viewModeToggle = (
    <ViewModeToggle value={viewMode} onValueChange={setViewMode} modes={VIEW_MODES} />
  )
  const isDesktop = useIsDesktopLayoutContext()
  const [filtersOpen, setFiltersOpen] = useState(false)

  if (!isDesktop) {
    const activeCount = Number(locationOsmType !== undefined && locationOsmId !== undefined)

    return (
      <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen} className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <CollapsibleTrigger asChild>
            <Button variant="outline" size="sm" aria-expanded={filtersOpen}>
              <SlidersHorizontal className="size-3.5" />
              {t(
                {
                  id: 'exploreChallenges.filterBar.filtersToggle',
                  defaultMessage:
                    '{count, plural, =0 {Filters} one {Filters (#)} other {Filters (#)}}',
                },
                { count: activeCount }
              )}
            </Button>
          </CollapsibleTrigger>
          <div className="ml-auto">{viewModeToggle}</div>
        </div>
        <CollapsibleContent className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <LocationSearchFilter />
          </div>
          <SortByFilter />
        </CollapsibleContent>
      </Collapsible>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <LocationSearchFilter />
      <SortByFilter />
      <div className="ml-auto">{viewModeToggle}</div>
    </div>
  )
}
