import {
  AnnotatedFunctionProps,
  CrossLayerProps,
  isErrorObject,
  NilAnnotatedFunction,
  Response,
} from '@node-in-layers/core'
import { JsonObj } from 'functional-models'

export const isNilAnnotatedFunction = (
  fn: unknown
): fn is NilAnnotatedFunction<JsonObj, JsonObj | void> => {
  if (typeof fn !== 'function') {
    return false
  }
  return Boolean((fn as NilAnnotatedFunction<JsonObj, JsonObj | void>).schema)
}

export const annotationPropsFromNilFunction = (
  fn: NilAnnotatedFunction<JsonObj, JsonObj | void>
): Pick<
  AnnotatedFunctionProps<JsonObj, JsonObj | void>,
  'domain' | 'functionName'
> => ({
  domain: fn.domain,
  functionName: fn.functionName,
})

export const buildFeatureRequest = (
  args: JsonObj,
  crossLayerProps?: CrossLayerProps
): Readonly<{ args: JsonObj; crossLayerProps?: CrossLayerProps }> => ({
  args,
  ...(crossLayerProps !== undefined ? { crossLayerProps } : {}),
})

export const parseFeatureResponse = <T>(data: unknown): Response<T> => {
  if (isErrorObject(data)) {
    return data as Response<T>
  }
  return data as Response<T>
}
