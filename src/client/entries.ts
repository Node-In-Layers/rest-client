import merge from 'lodash/merge.js'
import {
  CoreNamespace,
  loadSystem as loadCoreSystem,
  LogFormat,
  LogLevelNames,
} from '@node-in-layers/core'
import type { ClientBasicConfig, RestClientConfig } from '../types.js'
import { RestClientNamespace } from '../types.js'
import type { Client } from './types.js'

export const createClient = async <T extends Record<string, unknown>>(
  config: ClientBasicConfig
): Promise<Client<T>> => {
  const theConfig = merge(
    {
      [CoreNamespace.root]: {
        logging: {
          logLevel: LogLevelNames.info,
          logFormat: LogFormat.json,
          ignoreLayerFunctions: {
            [RestClientNamespace.Client]: true,
          },
          layerOrder: ['services', 'features'],
          modelFactory: RestClientNamespace.Data,
          modelCruds: true,
        },
      },
    },
    config,
    {
      [CoreNamespace.root]: {
        domains: config[RestClientNamespace.Client].domains,
      },
    }
  ) as unknown as RestClientConfig

  const system = await loadCoreSystem({
    environment: theConfig.environment,
    config: theConfig,
  })
  // @ts-ignore
  return system.features as Client<T>
}
