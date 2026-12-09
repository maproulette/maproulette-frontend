import { zodResolver } from '@hookform/resolvers/zod'
import { Copy, TriangleAlert } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import z from 'zod'
import { type CreatedAccessToken, type TokenScope, useCreateAccessToken } from '@/api/user'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from '@/components/ui/Form'
import { Input } from '@/components/ui/Input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/InputGroup'
import { Label } from '@/components/ui/Label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'
import { useIntl } from '@/i18n'
import { getErrorMessage } from '@/lib/apiError'

const expiryChoices = ['30', '90', '365', 'never'] as const
type ExpiryChoice = (typeof expiryChoices)[number]

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  scopes: z.array(z.custom<TokenScope>()).min(1),
  expiry: z.enum(expiryChoices),
})

type FormValues = z.infer<typeof schema>

const expiresAt = (expiry: ExpiryChoice): string | null =>
  expiry === 'never' ? null : new Date(Date.now() + Number(expiry) * 86_400_000).toISOString()

export const CreateAccessTokenDialog = ({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) => {
  const { t } = useIntl()
  const create = useCreateAccessToken()
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', scopes: ['challenges:write'], expiry: '90' },
  })

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      form.reset()
      create.reset()
    }
    onOpenChange(next)
  }

  const onSubmit = async ({ name, scopes, expiry }: FormValues) => {
    try {
      await create.mutateAsync({ name, scopes, expires_at: expiresAt(expiry) })
    } catch (error) {
      toast.error(
        await getErrorMessage(
          error,
          t({ id: 'settings.tokens.createError', defaultMessage: 'Failed to create the token' })
        )
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent size="md">
        {create.data ? (
          <CreatedTokenView token={create.data} />
        ) : (
          <Form {...form}>
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                // The dialog renders in a portal, but React still bubbles its submit event
                // to the settings form that contains the tab.
                e.stopPropagation()
                void form.handleSubmit(onSubmit)(e)
              }}
            >
              <DialogHeader>
                <DialogTitle>
                  {t({ id: 'settings.tokens.createTitle', defaultMessage: 'New access token' })}
                </DialogTitle>
              </DialogHeader>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t({
                        id: 'settings.tokens.nameLabel',
                        defaultMessage: 'Name',
                        description: 'Label for the name of a personal access token',
                      })}
                    </FormLabel>
                    <FormControl>
                      <Input autoFocus autoComplete="off" maxLength={100} {...field} />
                    </FormControl>
                    <FormDescription>
                      {t({
                        id: 'settings.tokens.nameDescription',
                        defaultMessage: 'A label to help you remember what the token is used for',
                      })}
                    </FormDescription>
                  </FormItem>
                )}
              />
              <ScopesField form={form} />
              <FormField
                control={form.control}
                name="expiry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t({ id: 'settings.tokens.expiryLabel', defaultMessage: 'Expiration' })}
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {expiryChoices.map((choice) => (
                          <SelectItem key={choice} value={choice}>
                            {choice === 'never'
                              ? t({
                                  id: 'settings.tokens.expiryNever',
                                  defaultMessage: 'No expiration',
                                })
                              : t(
                                  {
                                    id: 'settings.tokens.expiryDays',
                                    defaultMessage: '{days, plural, one {# day} other {# days}}',
                                  },
                                  { days: Number(choice) }
                                )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      {t({
                        id: 'settings.tokens.expiryDescription',
                        defaultMessage:
                          'Tokens expire automatically if they have not been used for 90 days.',
                      })}
                    </FormDescription>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    {t({ id: 'common.cancel', defaultMessage: 'Cancel' })}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting && <Spinner />}
                  {t({ id: 'settings.tokens.createSubmit', defaultMessage: 'Create token' })}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  )
}

const ScopesField = ({ form }: { form: ReturnType<typeof useForm<FormValues>> }) => {
  const { t } = useIntl()
  const scopeDescriptions: Record<TokenScope, string> = {
    'challenges:read': t({
      id: 'settings.tokens.scope.challengesReadDescription',
      defaultMessage:
        'List the challenges you have a role on and read their activity feed, including who did what.',
    }),
    'challenges:write': t({
      id: 'settings.tokens.scope.challengesWriteDescription',
      defaultMessage: 'Replace tasks or update metadata of challenges you can edit.',
    }),
  }

  return (
    <FormField
      control={form.control}
      name="scopes"
      render={({ field }) => (
        <FormItem>
          <FormLabel>
            {t({ id: 'settings.tokens.scopesLabel', defaultMessage: 'Scopes' })}
          </FormLabel>
          {Object.entries(scopeDescriptions).map(([scope, description]) => (
            <div key={scope} className="flex items-start gap-3">
              <Checkbox
                id={`token-scope-${scope}`}
                checked={field.value.includes(scope as TokenScope)}
                onCheckedChange={(checked) =>
                  field.onChange(
                    checked
                      ? [...field.value, scope as TokenScope]
                      : field.value.filter((s) => s !== scope)
                  )
                }
              />
              <div className="grid gap-1">
                <Label htmlFor={`token-scope-${scope}`}>{scope}</Label>
                <p className="text-fg-muted text-sm">{description}</p>
              </div>
            </div>
          ))}
        </FormItem>
      )}
    />
  )
}

const CreatedTokenView = ({ token }: { token: CreatedAccessToken }) => {
  const { t } = useIntl()

  const copy = async () => {
    await navigator.clipboard.writeText(token.token)
    toast.success(t({ id: 'common.copiedToClipboard', defaultMessage: 'Copied to clipboard' }))
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {t({ id: 'settings.tokens.createdTitle', defaultMessage: 'Token created' })}
        </DialogTitle>
        <DialogDescription>{token.name}</DialogDescription>
      </DialogHeader>
      <Alert variant="warning">
        <TriangleAlert />
        <AlertTitle>
          {t({ id: 'settings.tokens.copyNowTitle', defaultMessage: 'Copy your token now' })}
        </AlertTitle>
        <AlertDescription>
          {t({
            id: 'settings.tokens.copyNowDescription',
            defaultMessage:
              "You won't be able to see it again. Keep it secret; anyone who has it can act as you.",
          })}
        </AlertDescription>
      </Alert>
      <InputGroup>
        <InputGroupInput
          readOnly
          value={token.token}
          className="font-mono"
          onFocus={(e) => e.currentTarget.select()}
          aria-label={t({ id: 'settings.tokens.tokenLabel', defaultMessage: 'Access token' })}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton type="button" onClick={copy}>
            <Copy />
            {t({ id: 'common.copy', defaultMessage: 'Copy' })}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button">{t({ id: 'settings.tokens.done', defaultMessage: 'Done' })}</Button>
        </DialogClose>
      </DialogFooter>
    </>
  )
}
