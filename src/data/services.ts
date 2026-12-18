import { ConfigWith, ServicesContext } from '@node-in-layers/core'
import { createOrm, ModelInstanceFetcher } from 'functional-models'
import { datastoreProvider as restDatastoreProvider } from 'functional-models-orm-rest-client'
import type { RestClientProviderConfig } from 'functional-models-orm-rest-client/types.js'
import { memoizeValueSync } from '@node-in-layers/core/utils.js'
import type { ClientConfig } from '../client/types.js'
import { RestClientNamespace } from '../types.js'
import { createAuthenticatedHttpClient } from '../core/httpAuth.js'
import { DataServices } from './types.js'

const _buildRestConfig = (
  context: ServicesContext<ConfigWith<[ClientConfig]>>
): RestClientProviderConfig => {
  const clientConfig = context.config[RestClientNamespace.Client]
  const httpClient = createAuthenticatedHttpClient(context, clientConfig)
  return {
    baseUrl: { default: clientConfig.baseUrl },
    httpClient,
  }
}

const create = (): DataServices => {
  const getDatastoreProvider = memoizeValueSync(
    (context: ServicesContext<ConfigWith<[ClientConfig]>>) => {
      return restDatastoreProvider(_buildRestConfig(context))
    }
  )

  const getModelProps = <
    TModelOverrides extends object = object,
    TModelInstanceOverrides extends object = object,
  >(
    context: ServicesContext
  ) => {
    const myContext = context as ServicesContext<ConfigWith<[ClientConfig]>>
    const datastoreProvider = getDatastoreProvider(myContext)
    const orm = createOrm({
      datastoreAdapter: datastoreProvider,
    })
    return {
      Model: orm.Model,
      fetcher: orm.fetcher as ModelInstanceFetcher<
        TModelOverrides,
        TModelInstanceOverrides
      >,
    }
  }

  return {
    getModelProps,
  }
}

export { create }
