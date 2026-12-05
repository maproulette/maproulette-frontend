import z from 'zod'
import { BASEMAP_CURRENT, CHALLENGE_BASEMAP } from '@/components/Map/basemap'
import type { TranslateFn } from '@/i18n'
import { type Locale, localeOptions, normalizeLocale } from '@/i18n/locales'
import { EDITORS, preferredEditor } from '@/lib/editors'
import type { UserSettings } from '@/types/User'

export const BASEMAP_LAYERS: Record<string, string> = {
  Bing: 'Bing Maps Aerial',
  EsriWorldImagery: 'Esri World Imagery',
  EsriWorldImageryClarity: 'Esri World Imagery (Clarity) Beta',
  MAPNIK: 'OpenStreetMap (Standard)',
}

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
      defaultBasemap: z
        .union([z.number(), z.string()])
        .refine(
          (val) =>
            val === BASEMAP_CURRENT ||
            val === CHALLENGE_BASEMAP.none ||
            val === CHALLENGE_BASEMAP.custom ||
            Object.hasOwn(BASEMAP_LAYERS, val),
          {
            message: t({
              id: 'settings.general.invalidBasemap',
              defaultMessage: 'Invalid basemap option',
            }),
          }
        ),
      defaultBasemapId: z.string().optional(),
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
    .refine(
      (values) =>
        values.defaultBasemap !== CHALLENGE_BASEMAP.custom || !!values.defaultBasemapId?.trim(),
      {
        path: ['defaultBasemapId'],
        message: t({
          id: 'settings.general.customBasemapRequired',
          defaultMessage: 'Enter a tile URL for your custom basemap',
        }),
      }
    )

export type SettingsFormValues = z.infer<ReturnType<typeof makeFormSchema>>

const LAYER_ID_FOR_BASEMAP: Record<number, string> = {
  [CHALLENGE_BASEMAP.openStreetMap]: 'MAPNIK',
  [CHALLENGE_BASEMAP.openCycleMap]: 'tf-cycle',
  [CHALLENGE_BASEMAP.bing]: 'Bing',
}

const basemapSelection = ({ defaultBasemap, defaultBasemapId }: UserSettings): number | string => {
  if (defaultBasemap == null || defaultBasemap === CHALLENGE_BASEMAP.none) {
    return CHALLENGE_BASEMAP.none
  }
  if (defaultBasemap === CHALLENGE_BASEMAP.custom && defaultBasemapId) {
    return CHALLENGE_BASEMAP.custom
  }
  const layerId =
    defaultBasemap === CHALLENGE_BASEMAP.identified
      ? defaultBasemapId
      : LAYER_ID_FOR_BASEMAP[defaultBasemap]
  return layerId && Object.hasOwn(BASEMAP_LAYERS, layerId) ? layerId : BASEMAP_CURRENT
}

const basemapUrl = (settings: UserSettings): string =>
  settings.defaultBasemap === CHALLENGE_BASEMAP.identified ? '' : (settings.defaultBasemapId ?? '')

export const basemapSettings = (
  values: SettingsFormValues,
  settings: UserSettings
): Pick<UserSettings, 'defaultBasemap' | 'defaultBasemapId'> => {
  const url = values.defaultBasemapId ?? ''
  if (values.defaultBasemap === basemapSelection(settings) && url === basemapUrl(settings)) {
    return { defaultBasemap: settings.defaultBasemap, defaultBasemapId: settings.defaultBasemapId }
  }
  if (values.defaultBasemap === BASEMAP_CURRENT) {
    return { defaultBasemap: settings.defaultBasemap, defaultBasemapId: url }
  }
  if (typeof values.defaultBasemap === 'string') {
    return { defaultBasemap: CHALLENGE_BASEMAP.identified, defaultBasemapId: values.defaultBasemap }
  }
  return {
    defaultBasemap: values.defaultBasemap,
    defaultBasemapId: values.defaultBasemap === CHALLENGE_BASEMAP.custom ? url.trim() : '',
  }
}

export const getDefaultValues = (
  settings: UserSettings,
  fallbackLocale: Locale
): SettingsFormValues => ({
  defaultEditor: preferredEditor(settings.defaultEditor),
  defaultBasemap: basemapSelection(settings),
  defaultBasemapId: basemapUrl(settings),
  email: settings.email ?? '',
  locale: normalizeLocale(settings.locale) ?? fallbackLocale,
})
