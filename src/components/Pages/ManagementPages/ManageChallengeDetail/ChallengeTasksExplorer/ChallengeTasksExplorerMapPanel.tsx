import { useQuery } from '@tanstack/react-query'
import { challengeV3Options } from '@/api/challenge'
import { ChallengeTasksMap } from '@/components/Map/ChallengeTasksMap'
import { useExplorerContext } from './ChallengeTasksExplorerContext'

/** Mini map showing the current (status/priority filtered) task markers. */
export const ChallengeTasksExplorerMapPanel = () => {
  const {
    challengeId,
    prioritized,
    mapMarkers,
    isLoading,
    setViewportBounds,
    selectedTask,
    setSelectedTask,
  } = useExplorerContext()
  const { data: challenge } = useQuery(challengeV3Options(challengeId))

  return (
    <div className="relative h-full">
      <ChallengeTasksMap
        markers={mapMarkers}
        isLoading={isLoading}
        prioritized={prioritized}
        imagery={challenge?.imagery}
        showLegend={false}
        className="rounded-lg border border-line"
        onBoundsChange={setViewportBounds}
        selectedTask={selectedTask}
        onSelectTask={setSelectedTask}
      />
      <div className="-translate-x-1/2 -translate-y-1/2 pointer-events-none absolute top-1/2 left-0 z-20">
        <div className="flex h-14 w-4 items-center justify-center rounded-full bg-popover shadow-md">
          <div className="grid grid-cols-2 gap-[3px]">
            <div className="h-1 w-1 rounded-full bg-fg-subtle" />
            <div className="h-1 w-1 rounded-full bg-fg-subtle" />
            <div className="h-1 w-1 rounded-full bg-fg-subtle" />
            <div className="h-1 w-1 rounded-full bg-fg-subtle" />
            <div className="h-1 w-1 rounded-full bg-fg-subtle" />
            <div className="h-1 w-1 rounded-full bg-fg-subtle" />
          </div>
        </div>
      </div>
    </div>
  )
}
