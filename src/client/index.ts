import { RestClientNamespace } from '../types.js'

export const name = RestClientNamespace.Client
export * as config from './config.js'
export { createClient } from './entries.js'
