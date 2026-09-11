import { assert } from 'chai'
import sinon from 'sinon'
import { authToHeaders, createRestAuthResolver } from '../../../src/core/httpAuth.ts'
import { RestClientNamespace } from '../../../src/types.ts'

describe('/src/core/httpAuth.ts', () => {
  describe('#authToHeaders()', () => {
    it('should format bearer token by default', () => {
      const headers = authToHeaders({
        key: 'abc',
        formatter: (k: string) => `Bearer ${k}`,
      })
      assert.deepEqual(headers, { Authorization: 'Bearer abc' })
    })

    it('should use custom header name', () => {
      const headers = authToHeaders({
        key: 'secret',
        header: 'X-Api-Key',
      })
      assert.deepEqual(headers, { 'X-Api-Key': 'secret' })
    })
  })

  describe('#createRestAuthResolver()', () => {
    it('should resolve credentials key from client config', async () => {
      const resolve = createRestAuthResolver(
        {
          config: {
            [RestClientNamespace.Client]: {
              domains: [],
              baseUrl: 'http://x',
              credentials: { key: 'direct-key' },
            },
          },
          services: { getServices: sinon.stub() },
        } as never,
        {
          domains: [],
          baseUrl: 'http://x',
          credentials: { key: 'direct-key' },
        }
      )
      const headers = await resolve()
      assert.equal(headers.Authorization, 'direct-key')
    })
  })
})
