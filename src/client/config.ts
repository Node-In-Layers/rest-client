import type { Domain } from '@node-in-layers/core'
import { LogLevelNames } from '@node-in-layers/core'
import { z } from 'zod'
import type { OAuth2Config, RestAuthResolutionResult } from '../core/types.js'
import { RestClientNamespace } from '../types.js'
import type {
  ClientConfigValue,
  ClientCredentialsConfig,
  ClientLoggingConfig,
  RestAuthAdapterConfig,
} from './types.js'

const logLevelSchema = z.enum(LogLevelNames)

const domainSchema = z.custom<Domain>(
  value =>
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Domain).name === 'string'
)

const loggingSchema: z.ZodType<ClientLoggingConfig> = z.object({
  requestLevel: logLevelSchema.optional(),
  responseLevel: logLevelSchema.optional(),
  errorLevel: logLevelSchema.optional(),
})

const credentialsSchema: z.ZodType<ClientCredentialsConfig> = z.object({
  header: z.string().optional(),
  key: z.string().optional(),
  formatter: z
    .custom<(key: string) => string>(value => typeof value === 'function')
    .optional(),
  apiKey: z.string().optional(),
  oauthToken: z.string().optional(),
})

const oauth2Schema: z.ZodType<OAuth2Config> = z.object({
  tokenUrl: z.string(),
  clientId: z.string(),
  clientSecret: z.string(),
  scopes: z.array(z.string()),
  extraParams: z.record(z.string(), z.any()).optional(),
})

const authAdapterSchema: z.ZodType<RestAuthAdapterConfig> = z.object({
  module: z.string().optional(),
  authFunctionName: z.string().optional(),
  fallbackAuth: z.custom<RestAuthResolutionResult>().optional(),
})

const clientConfigValueSchema: z.ZodType<ClientConfigValue> = z.object({
  domains: z.array(domainSchema),
  baseUrl: z.string(),
  version: z.string().optional(),
  logging: loggingSchema.optional(),
  credentials: credentialsSchema.optional(),
  oauth2: oauth2Schema.optional(),
  authAdapter: authAdapterSchema.optional(),
})

/**
 * Domain config schema for {@link RestClientNamespace.Client}.
 * Validates the post-globals system config against {@link ClientConfig}.
 */
export const schema = z.looseObject({
  [RestClientNamespace.Client]: clientConfigValueSchema,
})
