import { GetModelPropsFunc } from '@node-in-layers/core/index.js'
import { RestClientNamespace } from '../types.js'

export type DataServices = Readonly<{
  getModelProps: GetModelPropsFunc
}>

export type DataServicesLayer = Readonly<{
  [RestClientNamespace.Data]: DataServices
}>

export type DataFeatures = Readonly<object>

export type DataFeaturesLayer = Readonly<{
  [RestClientNamespace.Data]: DataFeatures
}>
