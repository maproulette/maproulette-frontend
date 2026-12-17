// Links from the app into the MapRoulette documentation site
// (https://github.com/maproulette/docs). The site is deployed separately, so
// its host is runtime-configurable via VITE_DOCS_BASE_URL — deployments that
// run their own copy of the docs can point the whole app at it without a
// rebuild.
//
// The file name deliberately avoids a leading "docs": Rollup names the emitted
// chunk after this module, and deployments that proxy a docs site off the same
// hostname tend to match /docs as a path substring, which would swallow
// /assets/docs-<hash>.js and break every route that imports this table.

const DEFAULT_DOCS_BASE_URL = 'https://learn.maproulette.org'

/**
 * Documentation pages linked from the app, keyed by a stable name so call
 * sites don't repeat slugs. Values are paths on the docs site, which serves
 * every page of the `documentation` collection at /documentation/<slug>/.
 */
export const DOCS_PAGES = {
  // Mapping
  defaultOsmEditor: 'documentation/setting-your-default-osm-editor',
  solvingMultipleTasksTogether: 'documentation/solving-multiple-tasks-together',
  tagFixChallenges: 'documentation/tag-fix-challenges',
  notificationsAndEmail: 'documentation/notifications-and-email',
  // Creating challenges
  creatingAChallenge: 'documentation/creating-a-challenge',
  overpass: 'documentation/overpass',
  taskFiles: 'documentation/task-files',
  writingInstructions: 'documentation/writing-instructions',
  // Teams and projects
  teams: 'documentation/teams',
  projectsAndProjectManagers: 'documentation/projects-and-project-managers',
} as const

export type DocsPage = keyof typeof DOCS_PAGES

/** Docs site root, without a trailing slash. */
export const docsBaseUrl = (): string =>
  (window.env?.VITE_DOCS_BASE_URL || DEFAULT_DOCS_BASE_URL).replace(/\/+$/, '')

/**
 * URL of a documentation page, or of the docs home page when no page is given.
 * Paths keep their trailing slash: the docs site's canonical URLs end in one.
 */
export const docsUrl = (page?: DocsPage): string =>
  page ? `${docsBaseUrl()}/${DOCS_PAGES[page]}/` : `${docsBaseUrl()}/`
