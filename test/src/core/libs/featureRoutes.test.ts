import { assert } from 'chai'
import {
  createRouteRegistry,
  registerRoute,
  resolveFeatureRestRoute,
  featureRouteKey,
  buildFeatureRequest,
  normalizeFeaturePathSegment,
} from '../../../../src/core/libs/index.js'
import { RouteCollisionError } from '../../../../src/core/types.js'

describe('core/libs', () => {
  describe('featureRoutes', () => {
    it('should use default convention with kebab segments', () => {
      const route = resolveFeatureRestRoute(
        { domain: 'health', functionName: 'getHealth' },
        { urlPrefix: '/' }
      )
      assert.equal(route.method, 'post')
      assert.equal(route.path, '/health/get-health')
    })

    it('should honor explicit path override', () => {
      const route = resolveFeatureRestRoute(
        { domain: 'health', functionName: 'getHealth' },
        { path: '/api/health', method: 'get' }
      )
      assert.equal(route.method, 'get')
      assert.equal(route.path, '/api/health')
    })
  })

  describe('routeRegistry', () => {
    it('should throw RouteCollisionError on duplicate method+path', () => {
      const registry = createRouteRegistry()
      const first = registerRoute(registry, {
        method: 'post',
        path: '/health/get-health',
        source: 'feature health.getHealth',
      })
      assert.throws(
        () =>
          registerRoute(first, {
            method: 'post',
            path: '/health/get-health',
            source: 'feature other.other',
          }),
        RouteCollisionError
      )
    })
  })

  describe('annotatedFeatures', () => {
    it('should wrap args and crossLayerProps in buildFeatureRequest', () => {
      const body = buildFeatureRequest({ foo: 'bar' }, { logging: {} })
      assert.deepEqual(body, {
        args: { foo: 'bar' },
        crossLayerProps: { logging: {} },
      })
    })
  })

  describe('featureRouteKey', () => {
    it('should join domain and function name', () => {
      assert.equal(featureRouteKey('health', 'getHealth'), 'health.getHealth')
    })
  })

  describe('normalizeFeaturePathSegment', () => {
    it('should kebab-case segments', () => {
      assert.equal(normalizeFeaturePathSegment('getHealth'), 'get-health')
    })
  })
})
