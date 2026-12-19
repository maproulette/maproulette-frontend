import { Badge } from '@/components/ui/Badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/Tooltip'
import { useIntl } from '@/i18n'
import { cn } from '@/lib/utils'

export const StaleBadge = ({ message, className }: { message?: string; className?: string }) => {
  const { t } = useIntl()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="warning" tabIndex={0} className={cn('cursor-help', className)}>
          {t({
            id: 'shared.staleBadge.label',
            defaultMessage: 'Stale',
            description: 'A challenge whose tasks have probably gone out of date',
          })}
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        {message ??
          t({
            id: 'shared.staleBadge.description',
            defaultMessage:
              'Nobody has worked on this challenge or updated its task data in over 6 months; many of its tasks may already be fixed or out of date.',
          })}
      </TooltipContent>
    </Tooltip>
  )
}
