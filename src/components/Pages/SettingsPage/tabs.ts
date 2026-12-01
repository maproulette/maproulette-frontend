import { pluginsEnabled } from '@/contexts/PluginContext'

const settingsTabs = ['general', 'notifications', 'tokens', 'plugins'] as const

export type SettingsTab = (typeof settingsTabs)[number]

export const isSettingsTab = (tab: string): tab is SettingsTab =>
  (settingsTabs as readonly string[]).includes(tab) && (tab !== 'plugins' || pluginsEnabled())
