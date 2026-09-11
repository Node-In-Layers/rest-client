import { Config, FeaturesContext } from '@node-in-layers/core'
import { CoreFeatures, CoreFeaturesLayer } from './types.js'

export const create = (
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _context: FeaturesContext<Config, object, CoreFeaturesLayer>
): CoreFeatures => ({})
