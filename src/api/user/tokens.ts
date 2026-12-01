import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/types/openApiV3Types'
import { apiV3Request } from '../client'

export type AccessToken = components['schemas']['Token']
export type CreatedAccessToken = components['schemas']['CreatedToken']
export type NewAccessToken = components['schemas']['NewToken']
export type TokenScope = components['schemas']['Scope']

const tokensKey = ['user', 'tokens'] as const

/** The signed-in user's active personal access tokens. */
export const accessTokensOptions = () =>
  queryOptions({
    queryKey: tokensKey,
    queryFn: () => apiV3Request.get('me/tokens').json<AccessToken[]>(),
  })

export const useCreateAccessToken = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (token: NewAccessToken) =>
      apiV3Request.post('me/tokens', { json: token }).json<CreatedAccessToken>(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tokensKey }),
  })
}

export const useRevokeAccessToken = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => apiV3Request.delete(`me/tokens/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tokensKey }),
  })
}
