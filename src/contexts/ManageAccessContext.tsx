import { useMatch } from '@tanstack/react-router'
import { createContext, type ReactNode, useContext, useMemo } from 'react'

interface ManageAccessContextType {
  canAdmin: boolean
}

const ManageAccessContext = createContext<ManageAccessContextType | undefined>(undefined)

export const ManageAccessProvider = ({
  canAdmin: canAdminOverride,
  children,
}: {
  canAdmin?: boolean
  children: ReactNode
}) => {
  const challengeCanAdmin = useMatch({
    from: '/_app/manage/challenge/$challengeId',
    shouldThrow: false,
    select: (match) => match.loaderData?.canAdmin,
  })
  const projectCanAdmin = useMatch({
    from: '/_app/manage/project/$projectId',
    shouldThrow: false,
    select: (match) => match.loaderData?.canAdmin,
  })
  const canAdmin = canAdminOverride ?? challengeCanAdmin ?? projectCanAdmin ?? true

  const value = useMemo(() => ({ canAdmin }), [canAdmin])
  return <ManageAccessContext.Provider value={value}>{children}</ManageAccessContext.Provider>
}

export const useAdminOnly = (adminOnly = false) => {
  const context = useContext(ManageAccessContext)
  if (adminOnly && !context) {
    throw new Error('An adminOnly control must be used within a ManageAccessProvider')
  }
  return adminOnly && !context?.canAdmin
}
