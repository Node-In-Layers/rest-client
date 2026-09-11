import { ServicesContext } from '@node-in-layers/core/index.js'
import { createOrm, ModelInstanceFetcher } from 'functional-models'
import { datastoreProvider as restDatastoreProvider } from 'functional-models-orm-rest-client'
import type { RestClientProviderConfig } from 'functional-models-orm-rest-client/types.js'
import { memoizeValueSync } from '@node-in-layers/core/utils.js'
import { RestClientConfig, RestClientNamespace } from '../types.js'
import { createAuthenticatedHttpClient } from '../core/httpAuth.js'
import { DataServices } from './types.js'

const _buildRestConfig = (
  context: ServicesContext<RestClientConfig>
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
    (context: ServicesContext<RestClientConfig>) => {
      return restDatastoreProvider(_buildRestConfig(context))
    }
  )

  const getModelProps = <
    TModelOverrides extends object = object,
    TModelInstanceOverrides extends object = object,
  >(
    context: ServicesContext
  ) => {
    const myContext = context as ServicesContext<RestClientConfig>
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
