/**
 * @vitest-environment happy-dom
 */
import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChallengeV3 } from '@/api/challenge'
import { EDITOR } from '@/lib/editors'
import { openEditorWindow } from '@/lib/editorWindow'
import { queryClientWrapper } from '@/test/queryClient'
import { renderHook } from '@/test/renderHook'
import type { Task } from '@/types/Task'

const intl = vi.hoisted(() => ({ t: undefined as unknown }))
vi.mock('@/i18n', async (importOriginal) => {
  const { testT } = await import('@/test/translate')
  intl.t = testT
  return { ...(await importOriginal<typeof import('@/i18n')>()), useIntl: () => intl }
})
vi.mock('@/contexts/AuthContext', () => ({ useAuthContext: () => ({ user: null }) }))
vi.mock('@/components/Pages/TaskEditPage/contexts/ChallengeContext', () => ({
  useChallengeContext: () => ({ challenge }),
}))
vi.mock('@/components/Pages/TaskEditPage/contexts/TaskBundleContext', () => ({
  useTaskBundleContext: () => ({ activeBundle: null }),
}))
vi.mock('@/components/Pages/TaskEditPage/contexts/EditorContext', () => ({
  useEditorContext: () => ({ openIdEditor: vi.fn() }),
}))
vi.mock('@/components/Pages/TaskEditPage/TaskMap/TaskEditMapContext', () => ({
  useOptionalTaskEditMapContext: () => null,
}))
vi.mock('@/components/Pages/TaskEditPage/useEditorImagery', () => ({
  useEditorImagery: () => () => 'Bing',
}))
vi.mock('@/lib/editorWindow', () => ({ openEditorWindow: vi.fn() }))

const RAPID_URL = 'https://rapid.example/edit'
const LEVEL0_URL = 'https://level0.example/index.php'
Object.assign(window.env, {
  VITE_RAPID_EDITOR_SERVER_URL: RAPID_URL,
  VITE_LEVEL0_EDITOR_SERVER_URL: LEVEL0_URL,
  VITE_SHORT_URL: '',
})

const { useEditorLaunch } = await import('./useEditorLaunch')

const LNG = -95.454772
const LAT = 37.6866588
const COMMENT = 'Checked Spring & Well (ref 42) #maproulette'
const SOURCE = 'Bing; survey'

const challenge = {
  id: 7,
  visibility: 'public',
  changeset_comment: 'Checked {{name}} (ref {{ref}}) #maproulette',
  changeset_source: SOURCE,
} as ChallengeV3

const task = {
  id: 102,
  location: { type: 'Point', coordinates: [LNG, LAT] },
  geometries: {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [LNG, LAT] },
        properties: { name: 'Spring & Well', ref: '42', '@id': 'node/123456' },
      },
    ],
  },
} as unknown as Task

const launch = (editor: number) => {
  const { result } = renderHook(() => useEditorLaunch(task), { wrapper: queryClientWrapper() })
  act(() => {
    result.current.openEditor(editor)
  })
  expect(openEditorWindow).toHaveBeenCalledTimes(1)
  return vi.mocked(openEditorWindow).mock.calls[0][0]
}

const hashParams = (url: string) => new URLSearchParams(url.split('#')[1])

const expectNearTask = (lat: number, lng: number) => {
  expect(lat).toBeCloseTo(LAT, 4)
  expect(lng).toBeCloseTo(LNG, 4)
}

describe('useEditorLaunch', () => {
  beforeEach(() => {
    vi.mocked(openEditorWindow).mockClear()
  })

  it('opens Rapid with the task element, an unescaped map position and the changeset comment', () => {
    const url = launch(EDITOR.rapid)

    expect(url.split('#')[0]).toBe(RAPID_URL)
    expect(url).toMatch(/[#&]map=[\d.]+\/-?[\d.]+\/-?[\d.]+(&|$)/)
    const hash = hashParams(url)
    expect(hash.get('id')).toBe('n123456')
    expect(hash.get('comment')).toBe(COMMENT)
    expect(hash.get('source')).toBe(SOURCE)
    expect(hash.get('background')).toBe('Bing')
    const [zoom, lat, lng] = (hash.get('map') ?? '').split('/').map(Number)
    expect(zoom).toBeGreaterThan(0)
    expectNearTask(lat, lng)
  })

  it('opens Level0 centred on the task with its element and the changeset comment', () => {
    const url = new URL(launch(EDITOR.level0))

    expect(`${url.origin}${url.pathname}`).toBe(LEVEL0_URL)
    const [lat, lng] = (url.searchParams.get('center') ?? '').split(',').map(Number)
    expectNearTask(lat, lng)
    expect(url.searchParams.get('comment')).toBe(COMMENT)
    expect(url.searchParams.get('url')).toBe('n123456')
  })

  it('opens iD on its node with the map, comment, source and imagery in the hash', () => {
    const url = new URL(launch(EDITOR.id))

    expect(url.searchParams.get('editor')).toBe('id')
    expect(url.searchParams.get('node')).toBe('123456')
    const hash = hashParams(url.toString())
    expect(hash.get('comment')).toBe(COMMENT)
    expect(hash.get('source')).toBe(SOURCE)
    expect(hash.get('background')).toBe('Bing')
    const [, lat, lng] = (hash.get('map') ?? '').split('/').map(Number)
    expectNearTask(lat, lng)
  })
})
