import { assert } from 'chai'
import { describe, it } from 'mocha'
import { schema } from '../../../src/client/config.js'
import { RestClientNamespace } from '../../../src/types.js'

describe('/src/client/config.ts', () => {
  describe('#schema', () => {
    it('should accept a valid client config slice', () => {
      const input = {
        systemName: 'my-system',
        environment: 'test',
        [RestClientNamespace.Client]: {
          domains: [{ name: 'demo' }],
          baseUrl: 'https://api.example.com',
          credentials: {
            key: 'token',
            header: 'Authorization',
            formatter: (key: string) => `Bearer ${key}`,
          },
        },
      }
      const actual = schema.safeParse(input)
      assert.isTrue(actual.success)
    })
    it('should reject when baseUrl is missing', () => {
      const input = {
        systemName: 'my-system',
        environment: 'test',
        [RestClientNamespace.Client]: {
          domains: [],
        },
      }
      const actual = schema.safeParse(input)
      assert.isFalse(actual.success)
    })
    it('should reject when the client slice is missing', () => {
      const input = {
        systemName: 'my-system',
        environment: 'test',
      }
      const actual = schema.safeParse(input)
      assert.isFalse(actual.success)
    })
    it('should reject a domain without a name', () => {
      const input = {
        systemName: 'my-system',
        environment: 'test',
        [RestClientNamespace.Client]: {
          domains: [{}],
          baseUrl: 'https://api.example.com',
        },
      }
      const actual = schema.safeParse(input)
      assert.isFalse(actual.success)
    })
    it('should reject oauth2 without required fields', () => {
      const input = {
        systemName: 'my-system',
        environment: 'test',
        [RestClientNamespace.Client]: {
          domains: [],
          baseUrl: 'https://api.example.com',
          oauth2: {
            tokenUrl: 'https://auth.example.com/token',
          },
        },
      }
      const actual = schema.safeParse(input)
      assert.isFalse(actual.success)
    })
  })
})
