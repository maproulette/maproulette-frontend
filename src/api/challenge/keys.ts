export const challengeKeys = {
  list: ['challenge', 'list'] as const,
  // under ['challenge', id] so that invalidating ['challenge', *] covers this too
  v3: (challengeId: number) => ['challenge', challengeId, 'v3'] as const,
}
