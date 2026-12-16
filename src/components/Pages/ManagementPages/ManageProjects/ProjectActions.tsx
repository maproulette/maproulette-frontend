import type { Project } from '@/types/Project'
import { ProjectActionsMenu } from './ProjectActionsMenu'

export const ProjectActions = ({ project }: { project: Project }) => (
  <div className="flex items-center gap-1">
    <ProjectActionsMenu project={project} />
  </div>
)
