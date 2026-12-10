import z from 'zod'
import type { TranslateFn } from '@/i18n'
import { type Locale, localeOptions, normalizeLocale } from '@/i18n/locales'
import { EDITORS, preferredEditor } from '@/lib/editors'
import type { UserSettings } from '@/types/User'

export const makeFormSchema = (t: TranslateFn) =>
  z
    .object({
      defaultEditor: z
        .number()
        .refine((val) => EDITORS.includes(val), {
          message: t({
            id: 'settings.general.invalidEditor',
            defaultMessage: 'Invalid editor option',
          }),
        })
        .optional(),
      locale: z
        .string()
        .refine((val) => localeOptions.some((option) => option.value === val), {
          message: t({
            id: 'settings.general.invalidLanguage',
            defaultMessage: 'Invalid language option',
          }),
        })
        .optional(),
      email: z.email().optional().or(z.literal('')),
      emailOptIn: z.boolean().optional(),
      leaderboardOptOut: z.boolean().optional(),
      theme: z.number().min(0).max(2).optional(),
      disableTaskConfirm: z.boolean().optional(),
      // Saved in the user's properties, not their settings
      overpassUrl: z
        .url(t({ id: 'common.invalidUrl', defaultMessage: 'Must be a valid URL' }))
        .optional()
        .or(z.literal('')),
    })
    // Allow plugin-contributed settings fields (e.g. from getUserSettingsFields)
    .loose()

export type SettingsFormValues = z.infer<ReturnType<typeof makeFormSchema>>

export const getDefaultValues = (
  settings: UserSettings,
  fallbackLocale: Locale
): SettingsFormValues => ({
  defaultEditor: preferredEditor(settings.defaultEditor),
  email: settings.email ?? '',
  locale: normalizeLocale(settings.locale) ?? fallbackLocale,
})
