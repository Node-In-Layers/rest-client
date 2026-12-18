import {
  AnnotatedFunctionProps,
  ConfigWith,
  CrossLayerProps,
  ServicesContext,
  LogLevelNames,
  Response,
  annotatedFunction,
} from '@node-in-layers/core'
import { JsonObj } from 'functional-models'
import type { ClientConfig } from '../client/types.js'
import { RestClientNamespace } from '../types.js'
import {
  buildFeatureRequest,
  parseFeatureResponse,
  resolveFeatureRestRoute,
} from './libs/index.js'
import type { RestFeatureRouteOptions } from './types.js'
import { createAuthenticatedHttpClient, toRestErrorObject } from './httpAuth.js'
import { HttpClient, HttpMethod, RestServices } from './types.js'

type _CreateRestServicesDeps = Readonly<{
  httpClient?: HttpClient
}>

const _methodToHttpMethod = (method: string): HttpMethod => {
  const normalized = method.toLowerCase()
  if (normalized === 'get') {
    return HttpMethod.get
  }
  if (normalized === 'put') {
    return HttpMethod.put
  }
  if (normalized === 'patch') {
    return HttpMethod.patch
  }
  if (normalized === 'delete') {
    return HttpMethod.delete
  }
  return HttpMethod.post
}

export const createRestServices = (
  context: ServicesContext<ConfigWith<[ClientConfig]>, object>,
  deps?: _CreateRestServicesDeps
): RestServices => {
  const clientConfig = context.config[RestClientNamespace.Client]
  const httpClient =
    deps?.httpClient ?? createAuthenticatedHttpClient(context, clientConfig)

  const executeRestFeature = async <
    TInput extends JsonObj,
    TOutput extends JsonObj | void,
  >(
    annotationProps: AnnotatedFunctionProps<TInput, TOutput>,
    input: TInput,
    crossLayerProps?: CrossLayerProps,
    routeOptions?: RestFeatureRouteOptions
  ): Promise<Response<TOutput>> => {
    const log = context.log.getInnerLogger(
      'executeRestFeature',
      crossLayerProps
    )
    const route = resolveFeatureRestRoute(annotationProps, {
      ...routeOptions,
      urlPrefix: routeOptions?.urlPrefix,
    })
    const url = `${clientConfig.baseUrl.replace(/\/$/u, '')}${route.path}`
    const body = buildFeatureRequest(input, crossLayerProps)

    log[
      context.config[RestClientNamespace.Client].logging?.requestLevel ??
        LogLevelNames.info
    ]('REST client request', {
      method: route.method,
      url,
      body,
    })

    return httpClient<TOutput>({
      method: _methodToHttpMethod(route.method),
      url,
      data: body,
    })
      .then(response => {
        const actualData = parseFeatureResponse<TOutput>(response)
        log[
          context.config[RestClientNamespace.Client].logging?.responseLevel ??
            LogLevelNames.info
        ]('REST client response', {
          method: route.method,
          url,
          response: actualData,
        })
        return actualData
      })
      .catch(e => {
        const error = toRestErrorObject(e)
        log[
          context.config[RestClientNamespace.Client].logging?.errorLevel ??
            LogLevelNames.error
        ]('REST client error', {
          method: route.method,
          url,
          error,
        })
        return error as Response<TOutput>
      })
  }

  const createRestFeature = <
    TProps extends JsonObj,
    TOutput extends JsonObj | void,
  >(
    annotationProps: AnnotatedFunctionProps<TProps, TOutput>,
    routeOptions?: RestFeatureRouteOptions
  ) => {
    async function _wrapper(input: TProps, crossLayerProps?: CrossLayerProps) {
      return executeRestFeature<TProps, TOutput>(
        annotationProps,
        input,
        crossLayerProps,
        routeOptions
      )
    }
    return annotatedFunction<TProps, TOutput>(
      annotationProps,
      // @ts-ignore
      _wrapper
    )
  }

  return {
    executeRestFeature,
    createRestFeature,
  }
}

const create = (context: ServicesContext<ConfigWith<[ClientConfig]>, object>) =>
  createRestServices(context)

export { create }
