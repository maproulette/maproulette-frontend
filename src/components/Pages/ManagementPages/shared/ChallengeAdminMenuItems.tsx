import { ArrowRightLeft, Trash2 } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/DropdownMenu'
import { useMoveChallengeContext } from '@/contexts/MoveChallengeContext'
import { useIntl } from '@/i18n'

export const MoveChallengeMenuItem = ({
  challenge,
}: {
  challenge: { id: number; name: string }
}) => {
  const { t } = useIntl()
  const { openMoveModal } = useMoveChallengeContext()
  return (
    <DropdownMenuItem
      adminOnly
      onClick={() => openMoveModal({ id: challenge.id, name: challenge.name })}
      className="flex cursor-pointer items-center gap-2"
    >
      <ArrowRightLeft className="h-4 w-4" />
      {t({ id: 'common.moveChallenge', defaultMessage: 'Move challenge' })}
    </DropdownMenuItem>
  )
}

export const DeleteChallengeMenuItem = ({ onDelete }: { onDelete: () => void }) => {
  const { t } = useIntl()
  return (
    <DropdownMenuItem
      adminOnly
      onClick={onDelete}
      variant="destructive"
      className="flex cursor-pointer items-center gap-2"
    >
      <Trash2 className="h-4 w-4" />
      {t({ id: 'common.deleteChallenge', defaultMessage: 'Delete challenge' })}
    </DropdownMenuItem>
  )
}
