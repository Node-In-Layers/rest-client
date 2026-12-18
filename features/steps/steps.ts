import assert from 'node:assert'
import http from 'node:http'
import { AddressInfo } from 'node:net'
import {
  After,
  Before,
  Given,
  Then,
  When,
  setDefaultTimeout,
  setWorldConstructor,
} from '@cucumber/cucumber'
import express from 'express'
import bodyParser from 'body-parser'
import {
  ConfigWith,
  CoreNamespace,
  FeaturesContext,
  annotationFunctionProps,
  loadSystem,
  LogFormat,
  LogLevelNames,
} from '@node-in-layers/core'
import { z } from 'zod'
import { JsonObj } from 'functional-models'
import * as core from '../../src/core/index.js'
import * as data from '../../src/data/index.js'
import { createClient } from '../../src/client/entries.js'
import type {
  ClientConfig,
  CreateClientConfig,
} from '../../src/client/types.js'
import { RestClientNamespace } from '../../src/types.js'
import type { RestServices } from '../../src/core/types.js'

setDefaultTimeout(30_000)

type CapturedRequest = Readonly<{
  method: string
  path: string
  headers: Record<string, string | string[] | undefined>
  body: unknown
}>

type TestWorld = {
  mockServer?: http.Server
  baseUrl?: string
  lastRequest?: CapturedRequest
  lastResponse?: Record<string, unknown>
  restServices?: RestServices
  clientFeatures?: Record<string, Record<string, unknown>>
  credentialKey?: string
}

setWorldConstructor(function (this: TestWorld) {})

const getHealthProps = annotationFunctionProps<JsonObj, { status: string }>({
  functionName: 'getHealth',
  domain: 'health',
  args: z.object({}),
  returns: z.object({ status: z.string() }),
})

const loginProps = annotationFunctionProps<JsonObj, { status: string }>({
  functionName: 'login',
  domain: 'auth',
  args: z.object({}),
  returns: z.object({ status: z.string() }),
})

const testSdkDomain = {
  name: 'testSdk',
  features: {
    create: (context: FeaturesContext<ConfigWith<[ClientConfig]>, object>) => {
      const getHealth =
        context.services[RestClientNamespace.Core].createRestFeature(
          getHealthProps
        )
      return { getHealth }
    },
  },
}

let _captureRequest: ((req: CapturedRequest) => void) | undefined

const _startMockServer = (): Promise<{
  server: http.Server
  baseUrl: string
}> =>
  new Promise((resolve, reject) => {
    const app = express()
    app.use(bodyParser.json())
    app.use((req, res, next) => {
      const captured: CapturedRequest = {
        method: req.method,
        path: req.path,
        headers: req.headers as Record<string, string | string[] | undefined>,
        body: req.body,
      }
      _captureRequest?.(captured)
      next()
    })
    app.post('/health/get-health', (req, res) => {
      res.json({ status: 'ok', args: req.body?.args })
    })
    app.post('/auth/login', (_req, res) => {
      res.json({ status: 'logged-in' })
    })

    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      })
    })
    server.on('error', reject)
  })

const _loadRestServices = async (
  world: TestWorld,
  credentialKey?: string
): Promise<RestServices> => {
  if (!world.baseUrl) {
    throw new Error('mock server baseUrl is not set')
  }
  const config = {
    systemName: '@node-in-layers/rest-client/features-test',
    environment: 'test',
    [CoreNamespace.root]: {
      domains: [data, core],
      layerOrder: ['services', 'features'],
      logging: {
        logLevel: LogLevelNames.error,
        logFormat: LogFormat.json,
      },
    },
    [RestClientNamespace.Client]: {
      domains: [data, core],
      baseUrl: world.baseUrl,
      ...(credentialKey
        ? {
            credentials: {
              key: credentialKey,
              formatter: (key: string) => `Bearer ${key}`,
            },
          }
        : {}),
    },
  } as unknown as ConfigWith<[ClientConfig]>

  const system = await loadSystem({ environment: 'test', config })
  return system.services[RestClientNamespace.Core] as RestServices
}

Before(function (this: TestWorld) {
  _captureRequest = req => {
    this.lastRequest = req
  }
})

After(async function (this: TestWorld) {
  if (this.mockServer) {
    await new Promise<void>((resolve, reject) => {
      this.mockServer?.close(err => (err ? reject(err) : resolve()))
    })
    this.mockServer = undefined
  }
  _captureRequest = undefined
})

Given('a mock REST server is running', async function (this: TestWorld) {
  const { server, baseUrl } = await _startMockServer()
  this.mockServer = server
  this.baseUrl = baseUrl
})

Given(
  'rest-client services are loaded against the mock server',
  async function (this: TestWorld) {
    this.restServices = await _loadRestServices(this)
  }
)

Given(
  'rest-client services are loaded against the mock server with credential key {string}',
  async function (this: TestWorld, credentialKey: string) {
    this.credentialKey = credentialKey
    this.restServices = await _loadRestServices(this, credentialKey)
  }
)

When(
  'I execute getHealth with executeRestFeature',
  async function (this: TestWorld) {
    if (!this.restServices) {
      throw new Error('restServices not loaded')
    }
    this.lastResponse = (await this.restServices.executeRestFeature(
      getHealthProps,
      {}
    )) as Record<string, unknown>
  }
)

When(
  'I call login via createRestFeature with path {string}',
  async function (this: TestWorld, path: string) {
    if (!this.restServices) {
      throw new Error('restServices not loaded')
    }
    const login = this.restServices.createRestFeature(loginProps, {
      path,
      method: 'post',
    })
    this.lastResponse = (await login({})) as Record<string, unknown>
  }
)

When(
  'I create a REST client against the mock server',
  async function (this: TestWorld) {
    if (!this.baseUrl) {
      throw new Error('mock server baseUrl is not set')
    }
    const config = {
      environment: 'test',
      [RestClientNamespace.Client]: {
        domains: [data, core, testSdkDomain],
        baseUrl: this.baseUrl,
      },
    } as CreateClientConfig

    this.clientFeatures = (await createClient(config)) as Record<
      string,
      Record<string, unknown>
    >
  }
)

When('I call getHealth on the client', async function (this: TestWorld) {
  const getHealth = this.clientFeatures?.testSdk?.getHealth as
    | ((input: JsonObj) => Promise<{ status: string }>)
    | undefined
  if (!getHealth) {
    throw new Error('client testSdk.getHealth is missing')
  }
  this.lastResponse = (await getHealth({})) as Record<string, unknown>
})

Then(
  'the REST response status is {string}',
  function (this: TestWorld, status: string) {
    assert.equal(this.lastResponse?.status, status)
  }
)

Then(
  'the mock server received a POST at {string}',
  function (this: TestWorld, path: string) {
    assert.ok(this.lastRequest, 'expected a captured request')
    assert.equal(this.lastRequest.method, 'POST')
    assert.equal(this.lastRequest.path, path)
  }
)

Then(
  'the mock server received header {string} with value {string}',
  function (this: TestWorld, headerName: string, expected: string) {
    assert.ok(this.lastRequest, 'expected a captured request')
    const actual = this.lastRequest.headers[headerName.toLowerCase()]
    const value = Array.isArray(actual) ? actual[0] : actual
    assert.equal(value, expected)
  }
)
