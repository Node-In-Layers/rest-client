import type { Domain, LogLevelNames } from '@node-in-layers/core'
import type { OAuth2Config, RestAuthResolutionResult } from '../core/types.js'
import { RestClientNamespace } from '../types.js'

export type Client<T extends Record<string, unknown>> = T

export type RestAuthAdapterConfig = Readonly<{
  module?: string
  authFunctionName?: string
  fallbackAuth?: RestAuthResolutionResult
}>

export type ClientLoggingConfig = Readonly<{
  requestLevel?: LogLevelNames
  responseLevel?: LogLevelNames
  errorLevel?: LogLevelNames
}>

export type ClientCredentialsConfig = Readonly<{
  header?: string
  key?: string
  formatter?: (key: string) => string
  apiKey?: string
  oauthToken?: string
}>

/**
 * Inner config under {@link RestClientNamespace.Client}.
 */
export type ClientConfigValue = Readonly<{
  domains: readonly Domain[]
  baseUrl: string
  version?: string
  logging?: ClientLoggingConfig
  credentials?: ClientCredentialsConfig
  oauth2?: OAuth2Config
  authAdapter?: RestAuthAdapterConfig
}>

/**
 * Client domain config slice. Compose with ConfigWith<[ClientConfig]>.
 */
export type ClientConfig = Readonly<{
  [RestClientNamespace.Client]: ClientConfigValue
}>

/**
 * Bootstrap input for {@link createClient}.
 * Requires the client slice plus `environment` (core defaults are merged in).
 */
export type CreateClientConfig = ClientConfig &
  Readonly<{
    environment: string
    systemName?: string
  }>

export type ClientEntries = Readonly<{
  createClient: <T extends Record<string, unknown>>(
    config: CreateClientConfig
  ) => Promise<Client<T>>
}>

export type ClientEntriesLayer = Readonly<{
  [RestClientNamespace.Client]: ClientEntries
}>
