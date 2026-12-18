import axios, { type AxiosInstance } from 'axios'
import {
  CrossLayerProps,
  createErrorObject,
  ErrorObject,
  isErrorObject,
  ServicesContext,
} from '@node-in-layers/core'
import { RestClientNamespace } from '../types.js'
import type { ClientConfigValue } from '../client/types.js'
import { createOAuth2Manager } from './oauth2.js'
import { HttpClient, HttpMethod, RestAuthResolutionResult } from './types.js'

type _TransportAuth = Readonly<{
  key?: string
  header?: string
  formatter?: (key: string) => string
}>

export const toRestErrorObject = (error: unknown): ErrorObject => {
  if (isErrorObject(error)) {
    return error
  }

  if (
    error &&
    typeof error === 'object' &&
    'response' in error &&
    isErrorObject((error as { response?: { data?: unknown } }).response?.data)
  ) {
    return (error as { response: { data: ErrorObject } }).response.data
  }

  return createErrorObject('REST_CALL_FAILED', 'REST call failed', error)
}

export const createAxiosHttpClient = (
  resolveHeaders: () => Promise<Record<string, string>>
): HttpClient => {
  const instance: AxiosInstance = axios.create()
  return async <T>(inputs: {
    method: HttpMethod
    url: string
    data?: object
    headers?: object
  }): Promise<T> => {
    const authHeaders = await resolveHeaders()
    const response = await instance.request({
      method: inputs.method,
      url: inputs.url,
      data: inputs.data,
      headers: {
        ...(inputs.headers as Record<string, string>),
        ...authHeaders,
      },
    })
    return response.data as T
  }
}

const _formatAuthHeaderValue = (auth: _TransportAuth): string | undefined => {
  if (!auth.key) {
    return undefined
  }
  return auth.formatter ? auth.formatter(auth.key) : auth.key
}

export const authToHeaders = (
  auth?: _TransportAuth
): Record<string, string> => {
  const keyValue = _formatAuthHeaderValue(auth ?? {})
  if (!keyValue) {
    return {}
  }
  const header = auth?.header ?? 'Authorization'
  return { [header]: keyValue }
}

export const createRestAuthResolver = (
  context: ServicesContext,
  clientConfig: ClientConfigValue
) => {
  const oauth2Manager = clientConfig.oauth2
    ? createOAuth2Manager(
        clientConfig.oauth2,
        createAxiosHttpClient(async () => ({}))
      )
    : undefined

  const _requireAuthResolution = (
    auth: RestAuthResolutionResult | undefined,
    errorMessage: string
  ): _TransportAuth => {
    if (auth === undefined) {
      throw new Error(errorMessage)
    }
    if (typeof auth.key !== 'string' || auth.key.trim().length === 0) {
      throw new Error(
        'rest-client authAdapter returned invalid auth: key must be a non-empty string'
      )
    }
    return {
      key: auth.key,
      header: auth.header,
      formatter: auth.formatter,
    }
  }

  const _resolveSystemTransportAuth = async (): Promise<_TransportAuth> => {
    const directToken = clientConfig.credentials?.key
    if (directToken) {
      return {
        key: directToken,
        header: clientConfig.credentials?.header,
        formatter: clientConfig.credentials?.formatter,
      }
    }
    if (oauth2Manager) {
      const accessToken = await oauth2Manager.getAccessToken()
      return {
        key: accessToken,
        header: clientConfig.credentials?.header,
        formatter: clientConfig.credentials?.formatter,
      }
    }
    return {
      key: clientConfig.credentials?.key,
      header: clientConfig.credentials?.header,
      formatter: clientConfig.credentials?.formatter,
    }
  }

  const adapterConfig = clientConfig.authAdapter
  if (!adapterConfig) {
    return async () => authToHeaders(await _resolveSystemTransportAuth())
  }

  const domainName = adapterConfig.module ?? RestClientNamespace.Client
  const authFunctionName = adapterConfig.authFunctionName ?? 'getAuth'

  return async (crossLayerProps?: CrossLayerProps) => {
    const domainServices = context.services.getServices(domainName)
    if (!domainServices) {
      throw new Error(
        `rest-client authAdapter services for domain "${domainName}" were not found`
      )
    }
    const authFunction = domainServices[authFunctionName]
    if (typeof authFunction !== 'function') {
      throw new Error(
        `rest-client authAdapter function "${authFunctionName}" is missing on services for domain "${domainName}"`
      )
    }
    const auth = await Promise.resolve(
      authFunction(crossLayerProps) as Promise<
        RestAuthResolutionResult | undefined
      >
    )
    const authOrFallback = auth ?? adapterConfig.fallbackAuth
    if (authOrFallback === undefined) {
      return authToHeaders(await _resolveSystemTransportAuth())
    }
    const validatedAuth = _requireAuthResolution(
      authOrFallback,
      `rest-client authAdapter function "${authFunctionName}" returned invalid auth for domain "${domainName}"`
    )
    return authToHeaders({
      key: validatedAuth.key,
      header: validatedAuth.header ?? clientConfig.credentials?.header,
      formatter: validatedAuth.formatter ?? clientConfig.credentials?.formatter,
    })
  }
}

export const createAuthenticatedHttpClient = (
  context: ServicesContext,
  clientConfig: ClientConfigValue
): HttpClient => {
  const resolveHeaders = createRestAuthResolver(context, clientConfig)
  const baseClient = createAxiosHttpClient(() => resolveHeaders())
  if (!clientConfig.oauth2) {
    return baseClient
  }
  const tokenClient = createAxiosHttpClient(async () => ({}))
  const oauth2Manager = createOAuth2Manager(clientConfig.oauth2, tokenClient)
  return inputs => oauth2Manager.handle401AndRetry(() => baseClient(inputs))
}
