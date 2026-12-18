import merge from 'lodash/merge.js'
import {
  ConfigWith,
  CoreNamespace,
  loadSystem as loadCoreSystem,
  LogFormat,
  LogLevelNames,
} from '@node-in-layers/core'
import { RestClientNamespace } from '../types.js'
import type { Client, ClientConfig, CreateClientConfig } from './types.js'

export const createClient = async <T extends Record<string, unknown>>(
  config: CreateClientConfig
): Promise<Client<T>> => {
  const theConfig = merge(
    {
      systemName: config.systemName ?? 'rest-client',
      [CoreNamespace.root]: {
        logging: {
          logLevel: LogLevelNames.info,
          logFormat: LogFormat.json,
          ignoreLayerFunctions: {
            [RestClientNamespace.Client]: true,
          },
        },
        layerOrder: ['services', 'features'],
        modelFactory: RestClientNamespace.Data,
        modelCruds: true,
        domains: config[RestClientNamespace.Client].domains,
      },
    },
    config
  ) as ConfigWith<[ClientConfig]>

  const system = await loadCoreSystem({
    environment: theConfig.environment,
    config: theConfig,
  })
  // @ts-ignore
  return system.features as Client<T>
}
