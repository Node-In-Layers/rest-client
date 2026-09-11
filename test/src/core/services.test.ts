import { assert } from 'chai'
import sinon from 'sinon'
import { ServicesContext } from '@node-in-layers/core'
import { createRestServices } from '../../../src/core/services.ts'
import { RestClientNamespace } from '../../../src/types.ts'
import { HttpMethod } from '../../../src/core/types.ts'

const _createContext = (args?: { baseUrl?: string; credentialKey?: string }) => ({
  context: {
    config: {
      systemName: 'test-system',
      [RestClientNamespace.Client]: {
        domains: [],
        baseUrl: args?.baseUrl ?? 'http://api.example.com',
        credentials: args?.credentialKey
          ? { key: args.credentialKey, formatter: (k: string) => `Bearer ${k}` }
          : undefined,
      },
    },
    services: {
      getServices: sinon.stub(),
    },
    log: {
      getInnerLogger: () => ({
        trace: () => undefined,
        debug: () => undefined,
        info: () => undefined,
        warn: () => undefined,
        error: () => undefined,
      }),
    },
  } as unknown as ServicesContext,
})

describe('/src/core/services.ts', () => {
  describe('#createRestServices()', () => {
    it('should call httpClient with default route and return response', async () => {
      const httpClient = sinon.stub().resolves({ status: 'ok' })
      const setup = _createContext()
      const services = createRestServices(setup.context, { httpClient })

      const result = await services.executeRestFeature(
        {
          domain: 'health',
          functionName: 'getHealth',
          args: {} as never,
        },
        {}
      )

      assert.equal(result.status, 'ok')
      assert.equal(httpClient.callCount, 1)
      assert.equal(httpClient.firstCall.args[0].method, HttpMethod.post)
      assert.equal(
        httpClient.firstCall.args[0].url,
        'http://api.example.com/health/get-health'
      )
      assert.deepEqual(httpClient.firstCall.args[0].data, {
        args: {},
      })
    })

    it('should use explicit route options when provided to createRestFeature', async () => {
      const httpClient = sinon.stub().resolves({ status: 'logged-in' })
      const setup = _createContext()
      const services = createRestServices(setup.context, { httpClient })
      const login = services.createRestFeature(
        {
          domain: 'auth',
          functionName: 'login',
          args: {} as never,
        },
        { path: '/auth/login', method: 'post' }
      )

      const result = await login({})

      assert.equal(result.status, 'logged-in')
      assert.equal(httpClient.firstCall.args[0].url, 'http://api.example.com/auth/login')
    })
  })
})
