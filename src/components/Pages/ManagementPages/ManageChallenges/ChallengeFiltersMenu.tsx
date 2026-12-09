import { ListFilter } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu'
import { useIntl } from '@/i18n'
import { countActiveFilters, type ManageChallengesSearch } from './filters'

interface ChallengeFiltersMenuProps {
  filters: ManageChallengesSearch
  onChange: (filters: Partial<ManageChallengesSearch>) => void
}

export const ChallengeFiltersMenu = ({ filters, onChange }: ChallengeFiltersMenuProps) => {
  const { t } = useIntl()
  const activeCount = countActiveFilters(filters)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 gap-2 rounded-full px-3 font-normal"
        >
          <ListFilter className="h-4 w-4" />
          {t({ id: 'manageChallenges.filters.button', defaultMessage: 'Filters' })}
          {activeCount > 0 && (
            <Badge className="h-5 min-w-5 rounded-full px-1.5 text-xs">
              {t(
                { id: 'manageChallenges.filters.count', defaultMessage: '{count, number}' },
                {
                  count: activeCount,
                }
              )}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>
          {t({
            id: 'manageChallenges.filters.state',
            defaultMessage: 'State',
            description: 'Heading for the choice between active and archived challenges',
          })}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={filters.archived ? 'archived' : 'active'}
          onValueChange={(value) => onChange({ archived: value === 'archived' || undefined })}
        >
          <DropdownMenuRadioItem value="active">
            {t({
              id: 'manageChallenges.filters.active',
              defaultMessage: 'Active',
              description: 'Filter choice: challenges that are not archived',
            })}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="archived">
            {t({
              id: 'manageChallenges.filters.archived',
              defaultMessage: 'Archived',
              description: 'Filter choice: challenges that are archived',
            })}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>
          {t({ id: 'manageChallenges.filters.visibility', defaultMessage: 'Visibility' })}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={filters.visibility ?? 'any'}
          onValueChange={(value) =>
            onChange({ visibility: value === 'any' ? undefined : (value as 'public' | 'unlisted') })
          }
        >
          <DropdownMenuRadioItem value="any">
            {t({
              id: 'manageChallenges.filters.anyVisibility',
              defaultMessage: 'Any',
              description: 'Filter choice: challenges with any visibility',
            })}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="public">
            {t({
              id: 'manageChallenges.filters.public',
              defaultMessage: 'Public',
              description: 'Filter choice: challenges listed for everyone to find',
            })}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="unlisted">
            {t({
              id: 'manageChallenges.filters.unlisted',
              defaultMessage: 'Unlisted',
              description: 'Filter choice: challenges reachable only by their link',
            })}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>
          {t({ id: 'manageChallenges.filters.role', defaultMessage: 'Your role' })}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={filters.role ?? 'any'}
          onValueChange={(value) => onChange({ role: value === 'admin' ? 'admin' : undefined })}
        >
          <DropdownMenuRadioItem value="any">
            {t({
              id: 'manageChallenges.filters.anyRole',
              defaultMessage: 'Any role',
              description: 'Filter choice: challenges the user has any role on',
            })}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="admin">
            {t({
              id: 'manageChallenges.filters.managed',
              defaultMessage: 'Challenges I manage',
            })}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={activeCount === 0}
          onSelect={() => onChange({ archived: undefined, visibility: undefined, role: undefined })}
        >
          {t({ id: 'manageChallenges.filters.reset', defaultMessage: 'Reset filters' })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
