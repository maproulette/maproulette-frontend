import type { StyleSpecification } from 'maplibre-gl'
import { useState } from 'react'
import { getCurrentMapStyle } from './mapStyles'

/**
 * The initial style for the task map; either challenge's recommended imagery,
 * or the mapper's current preference if the challenge has none.
 */
export const useInitialMapStyle = (challenge: { id: number; style: StyleSpecification | null }) => {
  const [resolved, setResolved] = useState(() => ({
    id: challenge.id,
    style: challenge.style ?? getCurrentMapStyle(),
  }))

  if (resolved.id === challenge.id) return resolved.style

  const next = { id: challenge.id, style: challenge.style ?? getCurrentMapStyle() }
  setResolved(next)
  return next.style
}
