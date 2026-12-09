import { useInfiniteQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  exportProjectTasksCsv,
  managedProjectsInfiniteOptions,
  useDeleteProject,
  useUpdateProject,
} from '@/api/project'
import { useManageActionErrors } from '@/components/Pages/ManagementPages/shared/useManageActionErrors'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { Project } from '@/types/Project'
import { useProjectChallengeCounts } from './useProjectChallengeCounts'

type ViewMode = 'grid' | 'list'

const PAGE_SIZE = 20

const useManageProjectsState = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [onlyOwned, setOnlyOwned] = useState(false)
  const [onlyShowArchived, setOnlyShowArchived] = useState(false)
  const [deleteProjectConfirm, setDeleteProjectConfirm] = useState<{
    projectId: number
    projectName: string
  } | null>(null)

  const debouncedSearchQuery = useDebouncedValue(searchQuery)

  const { data, isLoading, isFetching, hasNextPage, fetchNextPage } = useInfiniteQuery({
    ...managedProjectsInfiniteOptions(
      {
        searchString: debouncedSearchQuery,
        onlyOwned,
        isArchived: onlyShowArchived,
      },
      PAGE_SIZE
    ),
  })
  const projects = useMemo(() => data?.pages.flat() ?? [], [data])

  const updateProjectMutation = useUpdateProject()
  const deleteProjectMutation = useDeleteProject()
  const actionErrors = useManageActionErrors()

  const challengeCountsByProjectId = useProjectChallengeCounts(projects)

  // All useCallback hooks below are stored in the context value — stable references
  // prevent all context consumers from re-rendering on every provider render.
  const handleExportCsv = useCallback(
    (projectId: number) => {
      const name =
        projects.find((p) => p.id === projectId)?.displayName ??
        projects.find((p) => p.id === projectId)?.name
      const safeName = name ? name.replace(/[^a-zA-Z0-9-_]/g, '-') : ''
      void exportProjectTasksCsv(projectId, safeName ? `project-${safeName}-tasks.csv` : undefined)
    },
    [projects]
  )

  const handleArchiveProject = useCallback(
    (projectId: number, isArchived: boolean) => {
      updateProjectMutation.mutate(
        {
          projectId,
          updates: { isArchived: !isArchived } as Partial<Project>,
        },
        { onError: actionErrors.projectSave }
      )
    },
    [updateProjectMutation, actionErrors]
  )

  const handleDeleteProject = useCallback((projectId: number, projectName: string) => {
    setDeleteProjectConfirm({ projectId, projectName })
  }, [])

  const confirmDeleteProject = useCallback(() => {
    if (!deleteProjectConfirm) return
    deleteProjectMutation.mutate(
      { projectId: deleteProjectConfirm.projectId },
      { onSettled: () => setDeleteProjectConfirm(null), onError: actionErrors.projectDelete }
    )
  }, [deleteProjectConfirm, deleteProjectMutation, actionErrors])

  const loadMore = useCallback(() => {
    void fetchNextPage()
  }, [fetchNextPage])

  // Reason: context value must be stable to prevent all consumers from re-rendering
  return useMemo(
    () => ({
      projects,
      isLoading,
      isFetching,
      hasNextPage,
      searchQuery,
      setSearchQuery,
      onlyOwned,
      setOnlyOwned,
      onlyShowArchived,
      setOnlyShowArchived,
      viewMode,
      setViewMode,
      loadMore,
      challengeCountsByProjectId,
      handleExportCsv,
      handleArchiveProject,
      deleteProjectConfirm,
      handleDeleteProject,
      confirmDeleteProject,
      setDeleteProjectConfirm,
    }),
    [
      projects,
      isLoading,
      isFetching,
      hasNextPage,
      searchQuery,
      onlyOwned,
      onlyShowArchived,
      viewMode,
      loadMore,
      challengeCountsByProjectId,
      handleExportCsv,
      handleArchiveProject,
      deleteProjectConfirm,
      handleDeleteProject,
      confirmDeleteProject,
    ]
  )
}

type ManageProjectsContextType = ReturnType<typeof useManageProjectsState>
const ManageProjectsContext = createContext<ManageProjectsContextType | undefined>(undefined)

export const ManageProjectsProvider = ({ children }: { children: ReactNode }) => {
  return (
    <ManageProjectsContext.Provider value={useManageProjectsState()}>
      {children}
    </ManageProjectsContext.Provider>
  )
}

export const useManageProjectsContext = () => {
  const context = useContext(ManageProjectsContext)
  if (context === undefined) {
    throw new Error('useManageProjectsContext must be used within a ManageProjectsProvider')
  }
  return context
}
