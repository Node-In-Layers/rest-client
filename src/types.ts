import { Config, Domain, LogLevelNames } from '@node-in-layers/core'
import type {
  OAuth2Config,
  RestAuthResolutionResult,
} from './core/types.js'

export enum RestClientNamespace {
  Client = '@node-in-layers/rest-client/client',
  Core = '@node-in-layers/rest-client/core',
  Data = '@node-in-layers/rest-client/data',
}

export type RestAuthAdapterConfig = Readonly<{
  module?: string
  authFunctionName?: string
  fallbackAuth?: RestAuthResolutionResult
}>

export type RestClientClientConfig = Readonly<{
  domains: readonly Domain[]
  baseUrl: string
  version?: string
  logging?: Readonly<{
    requestLevel?: LogLevelNames
    responseLevel?: LogLevelNames
    errorLevel?: LogLevelNames
  }>
  credentials?: Readonly<{
    header?: string
    key?: string
    formatter?: (key: string) => string
    apiKey?: string
    oauthToken?: string
  }>
  oauth2?: OAuth2Config
  authAdapter?: RestAuthAdapterConfig
}>

export type ClientBasicConfig = Partial<Config> &
  Readonly<{
    [RestClientNamespace.Client]: RestClientClientConfig
  }>

export type RestClientConfig = Config & ClientBasicConfig
