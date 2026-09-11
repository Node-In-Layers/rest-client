import type { OAuth2Config } from './types.js'
import { HttpClient, HttpMethod, OAuth2Manager } from './types.js'

const TOKEN_EXPIRY_BUFFER_MS = 60000
const MS_PER_SECOND = 1000
const DEFAULT_EXPIRY_SECONDS = 3600
const HTTP_401 = 401

export const createOAuth2Manager = (
  config: OAuth2Config,
  httpClient: HttpClient
): OAuth2Manager => {
  // eslint-disable-next-line functional/no-let
  let state = {
    accessToken: null as string | null,
    expiresAt: null as number | null,
    isRefreshing: false,
    refreshPromise: null as Promise<string> | null,
  }

  const getToken = async (): Promise<string> => {
    if (
      state.accessToken &&
      state.expiresAt &&
      Date.now() < state.expiresAt - TOKEN_EXPIRY_BUFFER_MS
    ) {
      return state.accessToken
    }
    if (state.isRefreshing && state.refreshPromise) {
      const token = await state.refreshPromise
      if (!token) {
        throw new Error('OAuth2: Token refresh failed')
      }
      return token
    }
    state = { ...state, isRefreshing: true }
    const refreshPromise = (async () => {
      const data = new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: config.clientId,
        client_secret: config.clientSecret,
        scope: config.scopes.join(' '),
        ...(config.extraParams || {}),
      })
      const response = await httpClient<{
        access_token?: string
        expires_in?: number
      }>({
        method: HttpMethod.post,
        url: config.tokenUrl,
        data,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
      const accessToken = response.access_token
      if (!accessToken) {
        throw new Error('OAuth2: No access_token in response')
      }
      const expiresIn = response.expires_in
      const expiresInSeconds = expiresIn
        ? expiresIn * MS_PER_SECOND
        : DEFAULT_EXPIRY_SECONDS * MS_PER_SECOND
      state = {
        ...state,
        accessToken,
        expiresAt: Date.now() + expiresInSeconds,
        isRefreshing: false,
        refreshPromise: null,
      }
      return accessToken
    })()
    state = { ...state, refreshPromise }
    const token = await refreshPromise
    if (!token) {
      throw new Error('OAuth2: Token acquisition failed')
    }
    return token
  }

  const getAccessToken = async (): Promise<string> => {
    const token = await getToken()
    if (!token) {
      throw new Error('OAuth2: getAccessToken returned null')
    }
    return token
  }

  const handle401AndRetry = async <T>(fn: () => Promise<T>): Promise<T> =>
    fn().catch(async (err: { response?: { status?: number } }) => {
      if (err?.response?.status === HTTP_401) {
        state = { ...state, accessToken: null, expiresAt: null }
        await getToken()
        return fn()
      }
      throw err
    })

  return {
    getAccessToken,
    handle401AndRetry,
  }
}
