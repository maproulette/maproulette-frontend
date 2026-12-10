import { useQuery } from '@tanstack/react-query'
import { useCallback } from 'react'
import { imageryStyleOptions } from '@/components/Map/imagery'
import { getCurrentMapStyle } from '@/components/Map/mapStyles'
import { editorImagery } from '@/lib/editorImagery'
import { useChallengeContext } from './contexts/ChallengeContext'
import { useTaskMapContext } from './contexts/TaskMapContext'

export const useEditorImagery = () => {
  const { challenge } = useChallengeContext()
  const { map } = useTaskMapContext()
  const { data: challengeStyle } = useQuery(imageryStyleOptions(challenge.imagery))
  return useCallback(
    () =>
      editorImagery(map.current?.getMap().getStyle() ?? challengeStyle ?? getCurrentMapStyle(), {
        imagery: challenge.imagery,
        drawable: challengeStyle !== null,
      }),
    [map, challenge.imagery, challengeStyle]
  )
}
