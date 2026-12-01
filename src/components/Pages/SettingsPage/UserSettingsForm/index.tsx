import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { useUpdateUserSettings } from '@/api/user'
import { FieldGroup } from '@/components/ui/Field'
import { Form } from '@/components/ui/Form'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { pluginsEnabled } from '@/contexts/PluginContext'
import { useIntl } from '@/i18n'
import { overpassUrl, withOverpassUrl } from '@/lib/overpassServer'
import type { User, UserSettings } from '@/types/User'
import type { SettingsTab } from '../tabs'
import { AccessTokenSettings } from './AccessTokenSettings'
import {
  basemapSettings,
  getDefaultValues,
  makeFormSchema,
  type SettingsFormValues,
} from './formSchema'
import { GeneralSettings } from './GeneralSettings'
import { useNotificationSubscriptionsDraft } from './NotificationSubscriptionFields'
import { NotificationsSettings } from './NotificationsSettings'
import { PluginSettings } from './PluginSettings'
import { PluginUserSettingsFields } from './PluginUserSettingsFields'

export const UserSettingsForm = ({ user, tab }: { user: User; tab: SettingsTab }) => {
  const navigate = useNavigate()
  const updateSettingsMutation = useUpdateUserSettings()
  const subscriptions = useNotificationSubscriptionsDraft(user.id)
  const { locale, t } = useIntl()

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(makeFormSchema(t)),
    defaultValues: {
      ...getDefaultValues(user.settings, locale),
      overpassUrl: overpassUrl(user.properties),
    },
  })

  const onSubmit = async ({ overpassUrl: server = '', ...values }: SettingsFormValues) => {
    try {
      await Promise.all([
        updateSettingsMutation.mutateAsync({
          userId: user.id,
          settings: {
            ...user.settings,
            ...values,
            ...basemapSettings(values, user.settings),
          } as unknown as UserSettings,
          ...(server !== overpassUrl(user.properties) && {
            properties: withOverpassUrl(user.properties, server),
          }),
        }),
        subscriptions.isDirty ? subscriptions.save() : null,
      ])

      toast.success(
        t({ id: 'settings.account.saveSuccess', defaultMessage: 'User settings updated' })
      )
    } catch {
      toast.error(
        t({
          id: 'settings.account.saveError',
          defaultMessage: 'Failed to update user settings',
        })
      )
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col gap-4 py-4"
      >
        <h1 className="font-bold text-base">
          {t({ id: 'settings.account.title', defaultMessage: 'Account' })}
        </h1>
        <Tabs
          value={tab}
          onValueChange={(value) => navigate({ to: '/settings/$tab', params: { tab: value } })}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList>
            <TabsTrigger value="general">
              {t({ id: 'settings.general.title', defaultMessage: 'General' })}
            </TabsTrigger>
            <TabsTrigger value="notifications">
              {t({ id: 'common.notifications', defaultMessage: 'Notifications' })}
            </TabsTrigger>
            <TabsTrigger value="tokens">
              {t({ id: 'settings.tokens.tab', defaultMessage: 'Access tokens' })}
            </TabsTrigger>
            {pluginsEnabled() && (
              <TabsTrigger value="plugins">
                {t({ id: 'common.plugins', defaultMessage: 'Plugins' })}
              </TabsTrigger>
            )}
          </TabsList>
          <div className="flex max-h-full min-h-0 flex-initial flex-col overflow-hidden rounded-lg bg-inset p-4 lg:p-6">
            <FieldGroup className="min-h-0 flex-auto">
              <TabsContent value="general" fill>
                <GeneralSettings form={form}>
                  <PluginUserSettingsFields form={form} settings={user.settings} />
                </GeneralSettings>
              </TabsContent>
              <TabsContent value="notifications" fill>
                <NotificationsSettings form={form} subscriptions={subscriptions} />
              </TabsContent>
              <TabsContent value="tokens" fill>
                <AccessTokenSettings />
              </TabsContent>
              {pluginsEnabled() && (
                <TabsContent value="plugins" fill>
                  <PluginSettings />
                </TabsContent>
              )}
            </FieldGroup>
          </div>
        </Tabs>
      </form>
    </Form>
  )
}
