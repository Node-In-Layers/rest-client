import {
  AnnotatedFunctionProps,
  CrossLayerProps,
  NilAnnotatedFunction,
  Response,
} from '@node-in-layers/core'
import type { JsonAble, JsonObj } from 'functional-models'
import { RestClientNamespace } from '../types.js'

export enum HttpMethod {
  get = 'get',
  post = 'post',
  put = 'put',
  delete = 'delete',
  patch = 'patch',
}

export type RestHttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete'

export type RestFeatureRouteOptions = Readonly<{
  path?: string
  method?: RestHttpMethod
  urlPrefix?: string
}>

export type ResolvedFeatureRestRoute = Readonly<{
  method: RestHttpMethod
  path: string
}>

export type RouteRegistration = Readonly<{
  method: RestHttpMethod
  path: string
  source: string
}>

export type RouteRegistry = Readonly<{
  entries: ReadonlyMap<string, RouteRegistration>
}>

export type ModelCrudRouteSeed = Readonly<{
  namespace: string
  pluralName: string
}>

/* eslint-disable functional/no-classes, functional/no-this-expressions -- Error subclass */
export class RouteCollisionError extends Error {
  constructor(
    method: string,
    path: string,
    existing: RouteRegistration,
    attempted: RouteRegistration
  ) {
    super(
      `REST route collision: ${method.toUpperCase()} ${path} already registered (${existing.source}) cannot register (${attempted.source})`
    )
    this.name = 'RouteCollisionError'
  }
}
/* eslint-enable functional/no-classes, functional/no-this-expressions */

export type HttpClientInputs = Readonly<{
  method: HttpMethod
  url: string
  data?: object
  headers?: object
}>

export type HttpClient = <T>(inputs: HttpClientInputs) => Promise<T>

export type OAuth2Config = Readonly<{
  tokenUrl: string
  clientId: string
  clientSecret: string
  scopes: readonly string[]
  extraParams?: Readonly<Record<string, JsonAble>>
}>

export type OAuth2Manager = Readonly<{
  getAccessToken: () => Promise<string>
  handle401AndRetry: <T>(fn: () => Promise<T>) => Promise<T>
}>

export type RestAuthResolutionResult = Readonly<{
  key: string
  header?: string
  formatter?: (key: string) => string
}>

export type RestServices = Readonly<{
  executeRestFeature: <TInput extends JsonObj, TOutput extends JsonObj | void>(
    annotationProps: AnnotatedFunctionProps<TInput, TOutput>,
    input: TInput,
    crossLayerProps?: CrossLayerProps,
    routeOptions?: RestFeatureRouteOptions
  ) => Promise<Response<TOutput>>
  createRestFeature: <TProps extends JsonObj, TOutput extends JsonObj | void>(
    annotationProps: AnnotatedFunctionProps<TProps, TOutput>,
    routeOptions?: RestFeatureRouteOptions
  ) => NilAnnotatedFunction<TProps, TOutput>
}>

export type RestServicesLayer = Readonly<{
  [RestClientNamespace.Core]: RestServices
}>

export type CoreFeatures = Readonly<object>

export type CoreFeaturesLayer = Readonly<{
  [RestClientNamespace.Core]: CoreFeatures
}>
