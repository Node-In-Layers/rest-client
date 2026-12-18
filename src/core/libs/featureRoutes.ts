import kebabCase from 'lodash/kebabCase.js'
import { AnnotatedFunctionProps } from '@node-in-layers/core'
import { JsonObj } from 'functional-models'
import {
  ModelCrudRouteSeed,
  ResolvedFeatureRestRoute,
  RestFeatureRouteOptions,
  RouteRegistration,
} from '../types.js'
import { joinUrlPrefixAndPath, normalizeUrlPrefix } from './internal-libs.js'

export const normalizeFeaturePathSegment = (segment: string): string =>
  kebabCase(segment).toLowerCase()

export const resolveFeatureRestRoute = <
  TProps extends JsonObj,
  TOutput extends JsonObj | void,
>(
  props: Pick<
    AnnotatedFunctionProps<TProps, TOutput>,
    'domain' | 'functionName'
  >,
  routeOptions?: RestFeatureRouteOptions
): ResolvedFeatureRestRoute => {
  const method = routeOptions?.method ?? 'post'
  if (routeOptions?.path) {
    return { method, path: routeOptions.path }
  }
  const urlPrefix = normalizeUrlPrefix(routeOptions?.urlPrefix)
  const domainSegment = normalizeFeaturePathSegment(props.domain)
  const featureSegment = normalizeFeaturePathSegment(props.functionName)
  const path = joinUrlPrefixAndPath(
    urlPrefix,
    `${domainSegment}/${featureSegment}`
  )
  return { method, path }
}

export const resolveModelCrudRoutes = (
  models: readonly ModelCrudRouteSeed[],
  urlPrefix = '/'
): readonly RouteRegistration[] => {
  const prefix = normalizeUrlPrefix(urlPrefix)
  return models.flatMap(model => {
    const namespace = normalizeFeaturePathSegment(model.namespace)
    const name = normalizeFeaturePathSegment(model.pluralName)
    const base = joinUrlPrefixAndPath(prefix, `${namespace}/${name}`)
    const source = `model cruds: ${model.namespace}/${model.pluralName}`
    return [
      { method: 'post', path: base, source },
      { method: 'post', path: `${base}/bulk`, source },
      { method: 'get', path: `${base}/:id`, source },
      { method: 'put', path: `${base}/:id`, source },
      { method: 'delete', path: `${base}/:id`, source },
      { method: 'delete', path: `${base}/bulk`, source },
      { method: 'post', path: `${base}/search`, source },
    ] as const
  })
}

export const featureRouteKey = (domain: string, functionName: string): string =>
  `${domain}.${functionName}`
