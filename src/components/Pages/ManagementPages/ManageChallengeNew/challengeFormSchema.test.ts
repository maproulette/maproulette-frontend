// This unit test runs in Vitest's `node` environment (see TESTING.md — zod
// schema tests belong in `*.test.ts`), which unlike a browser doesn't define
// a global `File` on Node 18. The schema uses `z.instanceof(File)`, so
// polyfill it from `node:buffer` (available since Node 18.13) before any
// schema is built.
import { File as NodeFile } from 'node:buffer'
import { describe, expect, it } from 'vitest'
import type { ChallengeV3 } from '@/api/challenge'
import { testT } from '@/test/translate'
import {
  buildFormValues,
  type ChallengeFormValues,
  makeChallengeFormSchema,
} from './challengeFormSchema'

globalThis.File ??= NodeFile as unknown as typeof File

// A fake `t` matching the real IntlContext signature: returns the default
// message when provided (like the real implementation does when a
// translation key is missing from the catalog).
const t = testT

const validValues: ChallengeFormValues = {
  projectId: 1,
  name: 'A valid name',
  description: 'A description',
  instruction: 'Some instructions',
  difficulty: 1,
  checkinComment: 'Fixed roads',
  checkinSource: 'Bing',
  imagerySource: 'none',
  imageryId: '',
  imageryUrl: '',
  automatedEditsCodeAgreement: true,
}

const existing = {
  name: 'Existing Challenge',
  description: 'Existing description',
  instruction: 'Existing instructions',
  difficulty: 'expert',
  changeset_comment: 'Existing comment #maproulette',
  changeset_source: null,
  imagery: 'EsriWorldImagery',
} as unknown as ChallengeV3

describe('buildFormValues', () => {
  it('builds defaults for a brand new challenge (no challenge provided)', () => {
    expect(buildFormValues(undefined, 42)).toEqual({
      projectId: 42,
      name: '',
      description: '',
      instruction: '',
      difficulty: 2,
      checkinComment: '',
      checkinSource: '',
      imagerySource: 'none',
      imageryId: '',
      imageryUrl: '',
      automatedEditsCodeAgreement: false,
    })
  })

  it('populates values from an existing challenge', () => {
    expect(buildFormValues(existing, 1)).toEqual({
      projectId: 1,
      name: 'Existing Challenge',
      description: 'Existing description',
      instruction: 'Existing instructions',
      difficulty: 3,
      checkinComment: 'Existing comment #maproulette',
      checkinSource: '',
      imagerySource: 'index',
      imageryId: 'EsriWorldImagery',
      imageryUrl: '',
      automatedEditsCodeAgreement: true,
    })
  })

  it('fills in a custom imagery template', () => {
    const template = 'https://e.org/{zoom}/{x}/{y}.png'
    expect(buildFormValues({ ...existing, imagery: template }, 1)).toMatchObject({
      imagerySource: 'custom',
      imageryUrl: template,
    })
  })
})

describe('makeChallengeFormSchema', () => {
  describe('imagery', () => {
    const errorAt = (values: Partial<ChallengeFormValues>) => {
      const result = makeChallengeFormSchema(true, t).safeParse({ ...validValues, ...values })
      return result.success ? null : result.error.issues.map((i) => i.path.join('.'))
    }

    it('needs a layer picked from the index', () => {
      expect(errorAt({ imagerySource: 'index', imageryId: '' })).toEqual(['imageryId'])
      expect(errorAt({ imagerySource: 'index', imageryId: 'Bing' })).toBeNull()
    })

    it.each(['', 'http://t/{zoom}/{x}/{y}.png', 'https://t/tiles.png'])(
      'refuses the custom URL %s',
      (url) => {
        expect(errorAt({ imagerySource: 'custom', imageryUrl: url })).toEqual(['imageryUrl'])
      }
    )

    it('accepts a custom template, and ignores the fields of the other sources', () => {
      expect(
        errorAt({ imagerySource: 'custom', imageryUrl: 'https://t/{z}/{x}/{y}.png' })
      ).toBeNull()
      expect(errorAt({ imagerySource: 'none', imageryUrl: 'nonsense' })).toBeNull()
    })
  })

  describe('shared field validation (applies in both create and edit mode)', () => {
    it.each([true, false])('accepts a fully valid submission (isEdit=%s)', (isEdit) => {
      const result = makeChallengeFormSchema(isEdit, t).safeParse(validValues)
      expect(result.success).toBe(true)
    })

    it('accepts no project, which leaves a new challenge in the home project', () => {
      const result = makeChallengeFormSchema(false, t).safeParse({ ...validValues, projectId: 0 })
      expect(result.success).toBe(true)
    })

    it.each([true, false])('rejects a blank changeset comment (isEdit=%s)', (isEdit) => {
      const result = makeChallengeFormSchema(isEdit, t).safeParse({
        ...validValues,
        checkinComment: '   ',
      })
      expect(result.success).toBe(false)
      expect(result.success ? undefined : result.error.issues[0].message).toBe(
        'A changeset comment is required'
      )
    })

    it.each([true, false])('rejects a blank changeset source (isEdit=%s)', (isEdit) => {
      const result = makeChallengeFormSchema(isEdit, t).safeParse({
        ...validValues,
        checkinSource: '   ',
      })
      expect(result.success).toBe(false)
      expect(result.success ? undefined : result.error.issues[0].message).toBe(
        'A changeset source is required'
      )
    })

    it.each([true, false])('rejects a name shorter than 3 characters (isEdit=%s)', (isEdit) => {
      const result = makeChallengeFormSchema(isEdit, t).safeParse({ ...validValues, name: 'ab' })
      expect(result.success).toBe(false)
      expect(result.success ? undefined : result.error.issues[0].message).toBe(
        'Challenge name must be at least 3 characters'
      )
    })

    it.each([true, false])('rejects a name longer than 255 characters (isEdit=%s)', (isEdit) => {
      const result = makeChallengeFormSchema(isEdit, t).safeParse({
        ...validValues,
        name: 'a'.repeat(256),
      })
      expect(result.success).toBe(false)
    })

    it.each([true, false])('rejects an empty description (isEdit=%s)', (isEdit) => {
      const result = makeChallengeFormSchema(isEdit, t).safeParse({
        ...validValues,
        description: '',
      })
      expect(result.success).toBe(false)
      expect(result.success ? undefined : result.error.issues[0].message).toBe(
        'Description is required'
      )
    })

    it.each([true, false])('rejects an empty instruction (isEdit=%s)', (isEdit) => {
      const result = makeChallengeFormSchema(isEdit, t).safeParse({
        ...validValues,
        instruction: '',
      })
      expect(result.success).toBe(false)
      expect(result.success ? undefined : result.error.issues[0].message).toBe(
        'Instructions are required'
      )
    })

    it.each([true, false])('rejects a difficulty outside 1-3 (isEdit=%s)', (isEdit) => {
      expect(
        makeChallengeFormSchema(isEdit, t).safeParse({ ...validValues, difficulty: 0 }).success
      ).toBe(false)
      expect(
        makeChallengeFormSchema(isEdit, t).safeParse({ ...validValues, difficulty: 4 }).success
      ).toBe(false)
    })
  })

  describe('create-mode-only requirements', () => {
    it('requires the automated edits agreement checkbox when creating', () => {
      const result = makeChallengeFormSchema(false, t).safeParse({
        ...validValues,
        automatedEditsCodeAgreement: false,
      })
      expect(result.success).toBe(false)
      const issue = result.success ? undefined : result.error.issues[0]
      expect(issue?.message).toBe('You must read and accept the Automated Edits code of conduct')
      expect(issue?.path).toEqual(['automatedEditsCodeAgreement'])
    })

    it('does not require the automated edits agreement checkbox when editing', () => {
      const result = makeChallengeFormSchema(true, t).safeParse({
        ...validValues,
        automatedEditsCodeAgreement: false,
      })
      expect(result.success).toBe(true)
    })
  })

  it('reports every applicable issue at once (multiple blank required fields on create)', () => {
    const result = makeChallengeFormSchema(false, t).safeParse({
      ...validValues,
      name: '',
      description: '',
      instruction: '',
      automatedEditsCodeAgreement: false,
    })
    expect(result.success).toBe(false)
    if (result.success) return
    const paths = result.error.issues.map((issue) => issue.path.join('.'))
    expect(paths).toEqual(
      expect.arrayContaining(['name', 'description', 'instruction', 'automatedEditsCodeAgreement'])
    )
  })
})
