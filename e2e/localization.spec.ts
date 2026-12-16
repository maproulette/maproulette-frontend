import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import type { StructuredCatalog } from '@/i18n/messageFormatting'
import { expect, test } from './helpers/misc'

type Locale = 'en-US' | 'de'

const LANGUAGE_NAMES: Record<Locale, string> = {
  'en-US': 'English (U.S.)',
  de: 'Deutsch',
}

const catalogs = new Map<Locale, Record<string, string>>()
const catalog = (locale: Locale) => {
  if (!catalogs.has(locale)) {
    const file = new URL(`../lang/${locale}.json`, import.meta.url)
    const entries = Object.entries(JSON.parse(readFileSync(file, 'utf8')) as StructuredCatalog)
    catalogs.set(locale, Object.fromEntries(entries.map(([id, entry]) => [id, entry.string])))
  }
  return catalogs.get(locale) ?? {}
}

const message = (locale: Locale, id: string) => (catalog(locale)[id] ?? catalog('en-US')[id]).trim()

async function chooseLanguage(page: Page, current: Locale, next: Locale) {
  await page.goto('/settings')
  await page
    .getByRole('combobox', { name: message(current, 'settings.general.languageLabel') })
    .click({ timeout: 20_000 })
  await page.getByRole('option', { name: LANGUAGE_NAMES[next], exact: true }).click()
  await page.getByRole('button', { name: message(current, 'settings.submit.saveChanges') }).click()
}

test('a chosen language is saved, translates the interface and survives a reload', async ({
  memberPage: page,
}) => {
  const locale = 'de'
  await chooseLanguage(page, 'en-US', locale)
  await expect(page.getByText(message(locale, 'settings.account.saveSuccess'))).toBeVisible({
    timeout: 15_000,
  })

  await page.reload()
  const nav = page.getByRole('navigation', { name: message(locale, 'common.primary') })
  await expect(
    nav.getByRole('link', { name: message(locale, 'appLayout.header.nav.dashboard') })
  ).toBeVisible({ timeout: 20_000 })
  await expect(
    page.getByRole('tab', { name: message(locale, 'settings.general.title') })
  ).toBeVisible()
  await expect(
    page.getByRole('combobox', { name: message(locale, 'settings.general.languageLabel') })
  ).toHaveText(LANGUAGE_NAMES[locale])
  await expect(page.locator('html')).toHaveAttribute('lang', locale)
})
