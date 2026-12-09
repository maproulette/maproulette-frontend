import { getParentId, getParentOwnerTeamId } from '@/lib/challengeParent'
import { effectiveChallengeRole, effectiveProjectRole } from '@/lib/grantRoles'
import { PROJECT_ROLE } from '@/lib/projectRoles'
import type { Challenge } from '@/types/Challenge'
import type { Project } from '@/types/Project'
import type { User } from '@/types/User'

type ChallengeRef = Pick<Challenge, 'id' | 'parent' | 'ownerTeamId'>
type ProjectRef = Pick<Project, 'id' | 'ownerTeamId'>

/**
 * The role the user holds on a challenge, resolved the way the server does: a
 * role on the challenge itself (by a grant, or through a team attached to it or
 * owning it) if there is one, and only failing that, their role on the parent
 * project.
 *
 * Kept in step with Permission.effectiveRole on the server. Being wrong in the
 * lenient direction offers a control the server then refuses; being wrong in
 * the strict direction hides work someone is entitled to.
 */
const challengeRole = (
  user: User | null | undefined,
  challenge: ChallengeRef | null | undefined,
  projectOwnerTeamId?: number | null
) =>
  effectiveChallengeRole(user, challenge) ??
  // Endpoints disagree on whether `parent` is the project id or the embedded
  // project, so normalize before comparing it against a grant's target.
  effectiveProjectRole(
    user,
    getParentId(challenge?.parent),
    projectOwnerTeamId ?? getParentOwnerTeamId(challenge?.parent)
  ) ??
  null

const projectRole = (user: User | null | undefined, project: ProjectRef | null | undefined) =>
  effectiveProjectRole(user, project?.id, project?.ownerTeamId) ?? null

const atLeast = (role: number | null, required: number) => role != null && role <= required

export const canManageChallenge = (
  user: User | null | undefined,
  challenge: ChallengeRef | null | undefined,
  projectOwnerTeamId?: number | null
) => atLeast(challengeRole(user, challenge, projectOwnerTeamId), PROJECT_ROLE.write)

export const canAdminChallenge = (
  user: User | null | undefined,
  challenge: ChallengeRef | null | undefined,
  projectOwnerTeamId?: number | null
) => atLeast(challengeRole(user, challenge, projectOwnerTeamId), PROJECT_ROLE.admin)

export const canManageProject = (
  user: User | null | undefined,
  project: ProjectRef | null | undefined
) => atLeast(projectRole(user, project), PROJECT_ROLE.write)

export const canAdminProject = (
  user: User | null | undefined,
  project: ProjectRef | null | undefined
) => atLeast(projectRole(user, project), PROJECT_ROLE.admin)
