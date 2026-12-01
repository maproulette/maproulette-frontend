import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { type AccessToken, accessTokensOptions, useRevokeAccessToken } from '@/api/user'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/AlertDialog'
import { Button } from '@/components/ui/Button'
import { Empty, EmptyDescription, EmptyHeader } from '@/components/ui/Empty'
import { FieldDescription, FieldLegend, FieldSet } from '@/components/ui/Field'
import { Loader } from '@/components/ui/Loader'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table'
import { useIntl } from '@/i18n'
import { getErrorMessage } from '@/lib/apiError'
import { formatDate, formatDateTime, formatTimeAgo } from '@/lib/date'
import { CreateAccessTokenDialog } from './CreateAccessTokenDialog'

export const AccessTokenSettings = () => {
  const { t } = useIntl()
  const [creating, setCreating] = useState(false)

  return (
    <FieldSet className="min-h-0 min-w-0 flex-auto">
      <FieldLegend>
        {t({ id: 'settings.tokens.title', defaultMessage: 'Personal access tokens' })}
      </FieldLegend>
      <FieldDescription>
        {t(
          {
            id: 'settings.tokens.description',
            defaultMessage:
              'Tokens let you use the MapRoulette API from scripts. They only work with <code>/api/v3/</code> endpoints. To use one, send it in an <code>Authorization: Bearer</code> header.',
          },
          { code: (chunks) => <code className="font-mono text-xs">{chunks}</code> }
        )}
      </FieldDescription>
      <div>
        <Button type="button" onClick={() => setCreating(true)}>
          <Plus />
          {t({ id: 'settings.tokens.create', defaultMessage: 'New token' })}
        </Button>
      </div>
      <div className="min-h-0 flex-auto overflow-y-auto">
        <TokenList />
      </div>
      <CreateAccessTokenDialog open={creating} onOpenChange={setCreating} />
    </FieldSet>
  )
}

const TokenList = () => {
  const { t, locale } = useIntl()
  const tokens = useQuery(accessTokensOptions())
  const [revoking, setRevoking] = useState<AccessToken>()
  const revokeLabel = t({
    id: 'settings.tokens.revoke',
    defaultMessage: 'Revoke',
    description: 'Button that permanently disables a personal access token',
  })

  if (tokens.isPending) return <Loader />
  if (tokens.isError) {
    return (
      <p className="text-danger text-sm">
        {t({ id: 'settings.tokens.loadError', defaultMessage: 'Failed to load your tokens' })}
      </p>
    )
  }
  if (tokens.data.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyDescription>
            {t({ id: 'settings.tokens.empty', defaultMessage: 'No active tokens' })}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              {t({
                id: 'settings.tokens.nameColumn',
                defaultMessage: 'Name',
                description: 'Column heading for the name of a personal access token',
              })}
            </TableHead>
            <TableHead>
              {t({ id: 'settings.tokens.scopesColumn', defaultMessage: 'Scopes' })}
            </TableHead>
            <TableHead>
              {t({ id: 'settings.tokens.createdColumn', defaultMessage: 'Created' })}
            </TableHead>
            <TableHead>
              {t({ id: 'settings.tokens.lastUsedColumn', defaultMessage: 'Last used' })}
            </TableHead>
            <TableHead>
              {t({ id: 'settings.tokens.expiresColumn', defaultMessage: 'Expires' })}
            </TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {tokens.data.map((token) => (
            <TableRow key={token.id}>
              <TableCell className="font-medium">{token.name}</TableCell>
              <TableCell>{token.scopes.join(', ')}</TableCell>
              <TableCell>{formatDate(new Date(token.created_at), locale)}</TableCell>
              <TableCell title={formatDateTime(new Date(token.last_used_at), locale)}>
                {formatTimeAgo(new Date(token.last_used_at), locale)}
              </TableCell>
              <TableCell>
                {token.expires_at
                  ? formatDate(new Date(token.expires_at), locale)
                  : t({
                      id: 'settings.tokens.expiresNever',
                      defaultMessage: 'Never',
                      description: 'A personal access token has no expiration date',
                    })}
              </TableCell>
              <TableCell className="w-0 text-right">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="text-danger"
                  title={revokeLabel}
                  aria-label={revokeLabel}
                  onClick={() => setRevoking(token)}
                >
                  <Trash2 />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <RevokeTokenDialog token={revoking} onClose={() => setRevoking(undefined)} />
    </>
  )
}

const RevokeTokenDialog = ({
  token,
  onClose,
}: {
  token: AccessToken | undefined
  onClose: () => void
}) => {
  const { t } = useIntl()
  const revoke = useRevokeAccessToken()

  const onConfirm = async (id: number) => {
    try {
      await revoke.mutateAsync(id)
      toast.success(t({ id: 'settings.tokens.revoked', defaultMessage: 'Token revoked' }))
    } catch (error) {
      toast.error(
        await getErrorMessage(
          error,
          t({ id: 'settings.tokens.revokeError', defaultMessage: 'Failed to revoke the token' })
        )
      )
    }
  }

  return (
    <AlertDialog open={!!token} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t(
              { id: 'settings.tokens.revokeTitle', defaultMessage: 'Revoke token "{name}"?' },
              { name: token?.name }
            )}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t({
              id: 'settings.tokens.revokeDescription',
              defaultMessage: 'It will stop working immediately. This cannot be undone.',
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
          </AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => token && onConfirm(token.id)}>
            {t({ id: 'settings.tokens.revokeConfirm', defaultMessage: 'Revoke token' })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
