import { readFileSync } from 'node:fs'
import type { APIRequestContext, Page } from '@playwright/test'
import type { StructuredCatalog } from '@/i18n/messageFormatting'
import type { UserWhoamiResponse } from '@/types/User'
import {
  BACKEND_URL,
  createChallenge,
  createProject,
  createTask,
  deleteProject,
  expectOk,
  type TestUser,
} from './fixtures'
import { expect, test } from './helpers/misc'
import { getProject } from './helpers/project'

type Locale = 'en-US' | 'de' | 'es' | 'fr' | 'ja' | 'pt-BR'

const LANGUAGE_NAMES: Record<Locale, string> = {
  'en-US': 'English (U.S.)',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  ja: '日本語',
  'pt-BR': 'Português Brasileiro',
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

// Picks the branch Intl.PluralRules gives for `total` and fills in `#` and any
// `{name, number}` arguments. Branches may hold nested braces, so this scans for
// the matching close brace rather than using a regex.
const pluralMessage = (
  locale: Locale,
  id: string,
  total: number,
  values: Record<string, number>
) => {
  const text = message(locale, id)
  const branch = new Intl.PluralRules(locale).select(total)
  const start = text.indexOf(`${branch} {`)
  if (start < 0) throw new Error(`${locale} has no "${branch}" branch for ${id}`)
  let depth = 0
  let end = start + branch.length + 1
  for (; end < text.length; end++) {
    if (text[end] === '{') depth++
    else if (text[end] === '}' && --depth === 0) break
  }
  const format = (n: number) => new Intl.NumberFormat(locale).format(n)
  return text
    .slice(start + branch.length + 2, end)
    .replace(/\{(\w+), number\}/g, (_, name: string) => format(values[name]))
    .replace('#', format(total))
    .trim()
}

const storedLocale = async (request: APIRequestContext) => {
  const response = await request.get(`${BACKEND_URL}/api/v2/user/whoami`)
  expect(response.ok()).toBe(true)
  return ((await response.json()) as UserWhoamiResponse).settings.locale
}

const saveLocaleThroughApi = async (request: APIRequestContext, user: TestUser, locale: Locale) => {
  const response = await request.put(`${BACKEND_URL}/api/v2/user/${user.id}`, {
    data: { locale },
  })
  expect(response.ok(), await response.text()).toBe(true)
}

async function chooseLanguage(page: Page, current: Locale, next: Locale) {
  await page.goto('/settings')
  await page
    .getByRole('combobox', { name: message(current, 'settings.general.languageLabel') })
    .click({ timeout: 20_000 })
  await page.getByRole('option', { name: LANGUAGE_NAMES[next], exact: true }).click()
  await page.getByRole('button', { name: message(current, 'settings.submit.saveChanges') }).click()
}

test.describe.configure({ timeout: 120_000 })

test('each language translates the interface, falls back to English where untranslated and survives a reload', async ({
  memberPage: page,
  memberRequest,
}) => {
  let current: Locale = 'en-US'

  for (const locale of ['de', 'ja'] as const) {
    await chooseLanguage(page, current, locale)
    await expect.poll(() => storedLocale(memberRequest)).toBe(locale)
    current = locale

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
  }

  await chooseLanguage(page, current, 'en-US')
  await expect.poll(() => storedLocale(memberRequest)).toBe('en-US')
  await page.reload()
  await expect(
    page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Dashboard' })
  ).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('tab', { name: 'General' })).toBeVisible()
})

test('counted words take the plural form each language uses for one and for several', async ({
  member,
  memberPage: page,
  memberRequest,
}) => {
  const project = await createProject(memberRequest, { description: 'Localization test project' })
  const id = 'manageChallengeDetail.tasksExplorer.showingCount'

  try {
    const [one, two] = await Promise.all([
      createChallenge(memberRequest, project.id),
      createChallenge(memberRequest, project.id),
    ])
    await createTask(memberRequest, one.id)
    await createTask(memberRequest, two.id)
    await createTask(memberRequest, two.id)
    // fr is the language that translates this message
    for (const locale of ['fr', 'en-US'] as const) {
      await saveLocaleThroughApi(memberRequest, member, locale)
      for (const [challenge, total] of [
        [one, 1],
        [two, 2],
      ] as const) {
        await page.goto(`/manage/challenge/${challenge.id}`)
        await expect(
          page.getByText(pluralMessage(locale, id, total, { shown: total }), { exact: true })
        ).toBeVisible({ timeout: 20_000 })
      }
    }
  } finally {
    await deleteProject(memberRequest, project.id)
  }
})

test('dates and decimal numbers follow the chosen language', async ({
  request,
  project,
  member,
  memberPage: page,
  memberRequest,
}) => {
  await expectOk(
    await request.post(`${BACKEND_URL}/api/v2/user/${member.id}/project/${project.id}/2`),
    'Granting the member write access on the project'
  )
  const { created: createdAt } = await getProject(request, project.id)
  if (createdAt === undefined) throw new Error(`Project ${project.id} has no created date`)
  const created = new Date(createdAt)
  const feature = (pad: string) =>
    JSON.stringify({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'node/1',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { pad },
        },
      ],
    })
  const upload = Buffer.from(feature('x'.repeat(1_587 - feature('').length)))

  for (const locale of ['de', 'ja', 'en-US'] as const) {
    await saveLocaleThroughApi(memberRequest, member, locale)

    await page.goto(`/project/${project.id}`)
    await expect(
      page
        .getByText(new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(created), {
          exact: true,
        })
        .first()
    ).toBeVisible({ timeout: 20_000 })

    await page.goto(`/manage/challenge/new?projectId=${project.id}`)
    await page
      .getByRole('radio', { name: /GeoJSON/ })
      .first()
      .check({ timeout: 20_000 })
    await page.getByRole('button', { name: 'Next' }).click()
    await page.locator('input[type="file"]').setInputFiles({
      name: 'size.geojson',
      mimeType: 'application/geo+json',
      buffer: upload,
    })
    const size = new Intl.NumberFormat(locale, {
      style: 'unit',
      unit: 'kilobyte',
      maximumFractionDigits: 1,
    }).format(upload.length / 1024)
    await expect(page.getByText(size, { exact: false })).toBeVisible({ timeout: 15_000 })
  }
})
