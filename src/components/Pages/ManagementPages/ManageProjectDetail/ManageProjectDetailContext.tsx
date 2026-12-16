import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  projectChallengesOptions,
  projectOptions,
  useDeleteProject,
  useUpdateProject,
} from '@/api/project'
import { useManageActionErrors } from '@/components/Pages/ManagementPages/shared/useManageActionErrors'
import { useSetPageTitle } from '@/contexts/ChromeContext'
import type { Challenge } from '@/types/Challenge'
import type { Project } from '@/types/Project'

export interface ManageProjectDetailContextType {
  // Data
  projectId: string
  project: Project | undefined
  projectData: Project | undefined
  isLoadingProject: boolean
  challenges: Challenge[] | undefined
  isLoadingChallenges: boolean
  filteredChallenges: Challenge[]
  challengeSummary: { total: number; enabled: number; tasksRemaining: number }

  // Filter state
  searchQuery: string
  setSearchQuery: (query: string) => void
  viewMode: 'grid' | 'list'
  setViewMode: (mode: 'grid' | 'list') => void

  // Modal state
  cloneChallenge: (challenge: { id: number; name: string } | null) => void
  deleteProjectConfirm: boolean
  setDeleteProjectConfirm: (open: boolean) => void
  managersModalOpen: boolean
  setManagersModalOpen: (open: boolean) => void

  // Handlers
  handleArchiveProject: () => void
  handleToggleEnabled: () => void
  confirmDeleteProject: () => void
}

const ManageProjectDetailContext = createContext<ManageProjectDetailContextType | undefined>(
  undefined
)

export const useManageProjectDetailContext = () => {
  const context = useContext(ManageProjectDetailContext)
  if (!context) {
    throw new Error('useManageProjectDetailContext must be used within ManageProjectDetailProvider')
  }
  return context
}

export const ManageProjectDetailProvider = ({ children }: { children: ReactNode }) => {
  const { projectId } = useParams({ from: '/_app/manage/project/$projectId/' })
  const navigate = useNavigate()

  // Local state
  const [searchQuery, setSearchQuery] = useState('')
  const [deleteProjectConfirm, setDeleteProjectConfirm] = useState(false)
  const [managersModalOpen, setManagersModalOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  // API queries
  const { data: projectData, isLoading: isLoadingProject } = useQuery(
    projectOptions(Number(projectId))
  )
  useSetPageTitle(projectData?.displayName || projectData?.name || null)

  const { data: challenges, isLoading: isLoadingChallenges } = useQuery(
    projectChallengesOptions(Number(projectId))
  )

  // API mutations
  const updateProjectMutation = useUpdateProject()
  const deleteProjectMutation = useDeleteProject()
  const actionErrors = useManageActionErrors()

  // Derived values
  const filteredChallenges = useMemo(
    () =>
      (challenges ?? []).filter((challenge) =>
        challenge.name.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    [challenges, searchQuery]
  )

  const challengeSummary = useMemo(() => {
    const list = challenges ?? []
    return {
      total: list.length,
      enabled: list.filter((c) => c.enabled).length,
      tasksRemaining: list.reduce((sum, c) => sum + (c.completionMetrics?.tasksRemaining ?? 0), 0),
    }
  }, [challenges])

  const project = projectData as Project | undefined

  // All useCallback hooks below are stored in the context value — stable references
  // prevent all context consumers from re-rendering on every provider render.
  const handleArchiveProject = useCallback(() => {
    if (projectData?.id == null) return
    updateProjectMutation.mutate(
      {
        projectId: projectData.id,
        updates: { isArchived: !(project?.isArchived ?? false) },
      },
      { onError: actionErrors.projectSave }
    )
  }, [projectData?.id, project?.isArchived, updateProjectMutation, actionErrors])

  const handleToggleEnabled = useCallback(() => {
    if (projectData?.id == null) return
    updateProjectMutation.mutate(
      {
        projectId: projectData.id,
        updates: { enabled: !(project?.enabled ?? false) },
      },
      { onError: actionErrors.projectSave }
    )
  }, [projectData?.id, project?.enabled, updateProjectMutation, actionErrors])

  const confirmDeleteProject = useCallback(() => {
    if (projectData?.id == null) return
    deleteProjectMutation.mutate(
      { projectId: projectData.id },
      {
        onSettled: () => setDeleteProjectConfirm(false),
        onSuccess: () => navigate({ to: '/manage/projects' }),
        onError: actionErrors.projectDelete,
      }
    )
  }, [projectData?.id, deleteProjectMutation, navigate, actionErrors])

  const cloneChallenge = useCallback(
    (challenge: { id: number; name: string } | null) => {
      if (!challenge) return
      navigate({
        to: '/manage/challenge/new',
        search: { projectId: Number(projectId), cloneFrom: challenge.id },
      })
    },
    [navigate, projectId]
  )

  // Reason: context value must be stable to prevent unnecessary consumer re-renders
  const value = useMemo<ManageProjectDetailContextType>(
    () => ({
      projectId,
      project,
      projectData,
      isLoadingProject,
      challenges,
      isLoadingChallenges,
      filteredChallenges,
      challengeSummary,
      searchQuery,
      setSearchQuery,
      viewMode,
      setViewMode,
      cloneChallenge,
      deleteProjectConfirm,
      setDeleteProjectConfirm,
      managersModalOpen,
      setManagersModalOpen,
      handleArchiveProject,
      handleToggleEnabled,
      confirmDeleteProject,
    }),
    [
      projectId,
      project,
      projectData,
      isLoadingProject,
      challenges,
      isLoadingChallenges,
      filteredChallenges,
      challengeSummary,
      searchQuery,
      viewMode,
      cloneChallenge,
      deleteProjectConfirm,
      managersModalOpen,
      handleArchiveProject,
      handleToggleEnabled,
      confirmDeleteProject,
    ]
  )

  return (
    <ManageProjectDetailContext.Provider value={value}>
      {children}
    </ManageProjectDetailContext.Provider>
  )
}
