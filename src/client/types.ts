import { RestClientNamespace } from '../types.js'

export type Client<T extends Record<string, unknown>> = T

export type ClientEntries = Readonly<{
  createClient: <T extends Record<string, unknown>>(
    config: import('../types.js').ClientBasicConfig
  ) => Promise<Client<T>>
}>

export type ClientEntriesLayer = Readonly<{
  [RestClientNamespace.Client]: ClientEntries
}>
