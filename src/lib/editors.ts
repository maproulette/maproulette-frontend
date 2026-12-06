import { defineMessages, type MessageDescriptor } from 'react-intl'

// Editor option values (mirrors MR3 server-side constants)
export const EDITOR = {
  id: 0,
  josm: 1,
  josmLayer: 2,
  level0: 3,
  josmFeatures: 4,
  rapid: 5,
} as const

export const EDITORS: number[] = Object.values(EDITOR)

/**
 * The editor a stored `defaultEditor` setting selects. Unset and MR3's -1
 * ("None") both mean iD.
 */
export const preferredEditor = (stored: number | null | undefined): number =>
  stored != null && EDITORS.includes(stored) ? stored : EDITOR.id

export const EDITOR_LABELS: Record<number, MessageDescriptor> = defineMessages({
  [EDITOR.id]: { id: 'editors.id.label', defaultMessage: 'Edit in iD' },
  [EDITOR.josm]: { id: 'editors.josm.label', defaultMessage: 'Edit in JOSM' },
  [EDITOR.josmLayer]: { id: 'editors.josmLayer.label', defaultMessage: 'Edit in new JOSM layer' },
  [EDITOR.level0]: { id: 'editors.level0.label', defaultMessage: 'Edit in Level0' },
  [EDITOR.josmFeatures]: {
    id: 'editors.josmFeatures.label',
    defaultMessage: 'Edit just features in JOSM',
    description: 'Load only the task features into JOSM, without the surrounding map data',
  },
  [EDITOR.rapid]: { id: 'editors.rapid.label', defaultMessage: 'Edit in Rapid' },
})

// These names aren't translated on purpose
export const EDITOR_NAMES: Record<number, string> = {
  [EDITOR.id]: 'iD',
  [EDITOR.josm]: 'JOSM',
  [EDITOR.josmLayer]: 'JOSM',
  [EDITOR.level0]: 'Level0',
  [EDITOR.josmFeatures]: 'JOSM',
  [EDITOR.rapid]: 'Rapid',
}

export const isJosmEditor = (editor: number | null | undefined): boolean =>
  editor === EDITOR.josm || editor === EDITOR.josmLayer || editor === EDITOR.josmFeatures
