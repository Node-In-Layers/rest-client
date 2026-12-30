# REST Client

![Unit Tests](https://github.com/Node-In-Layers/rest-client/actions/workflows/ut.yml/badge.svg?branch=main)
[![Coverage Status](https://coveralls.io/repos/github/Node-In-Layers/rest-client/badge.svg?branch=main)](https://coveralls.io/github/Node-In-Layers/rest-client?branch=main)

Node-in-Layers package for REST SDKs and frontends: load annotated features over HTTP, ORM models via `functional-models-orm-rest-client`, and shared route conventions with `@node-in-layers/rest-api`.

## Package layout

| Domain   | Namespace                            | Role                                                         |
| -------- | ------------------------------------ | ------------------------------------------------------------ |
| `client` | `@node-in-layers/rest-client/client` | `createClient()` bootstrap                                   |
| `core`   | `@node-in-layers/rest-client/core`   | `createRestFeature`, HTTP calls, `featureLibs`, oauth2, auth |
| `data`   | `@node-in-layers/rest-client/data`   | `getModelProps` for ORM REST datastore                       |

**Dependency rule:** `rest-client` does not depend on `rest-api`. `rest-api` depends on `rest-client` for `featureLibs` and route registration.

## Authentication and HTTP

Auth (API keys, bearer tokens, OAuth2 client credentials, `authAdapter`) is applied through a shared **axios-backed `httpClient`** passed to:

- `functional-models-orm-rest-client` `datastoreProvider` (model CRUD over REST)
- `core` `executeRestFeature` (annotated feature calls)

Configure credentials on `[RestClientNamespace.Client]`:

```typescript
{
  '@node-in-layers/rest-client/client': {
    domains: [data, core, /* your domains */],
    baseUrl: 'https://api.example.com',
    credentials: {
      key: accessToken,
      header: 'Authorization',
      formatter: (key) => `Bearer ${key}`,
    },
    oauth2: {
      tokenUrl: 'https://auth.example.com/oauth/token',
      clientId: '...',
      clientSecret: '...',
      scopes: ['api'],
    },
    authAdapter: {
      module: '@node-in-layers/auth/client',
      authFunctionName: 'getAuth',
    },
  },
}
```

## Feature routes

Default path (POST):

```
{baseUrl}/{kebab(domain)}/{kebab(functionName)}
```

Explicit path per feature:

```typescript
context.services[RestClientNamespace.Core].createRestFeature(loginProps, {
  path: '/auth/login',
  method: 'post',
})
```

Request body:

```json
{ "args": {}, "crossLayerProps": {} }
```

## Error results

REST endpoints preserve their HTTP status codes and return the standard
`ErrorObject` JSON shape for HTTP failures. `executeRestFeature()` and
`createRestFeature()` normalize those responses so consumers can handle
successful values and errors consistently:

```typescript
const result = await client.health.getHealth()

if ('error' in result) {
  // result.error.code and result.error.message
}
```

Transport failures without a valid server `ErrorObject` are returned as
`REST_CALL_FAILED`. OAuth2 401 retry behavior remains active before the final
error result is returned.

## Server: auto-register features

On the backend, use `@node-in-layers/rest-api`:

```typescript
import { registerAnnotatedFeatures } from '@node-in-layers/rest-api'

registerAnnotatedFeatures(context, {
  urlPrefix: '/api',
  featureRoutes: {
    'auth.login': { path: '/auth/login', method: 'post' },
  },
})
```

Duplicate `method+path` registrations throw `RouteCollisionError` at startup.

## `createClient`

```typescript
import { createClient, RestClientNamespace } from '@node-in-layers/rest-client'
import * as data from '@node-in-layers/rest-client/data'
import * as core from '@node-in-layers/rest-client/core'

const client = await createClient({
  environment: 'dev',
  [RestClientNamespace.Client]: {
    domains: [data, core, mySdkDomain],
    baseUrl: 'https://api.example.com',
    credentials: { key: token },
  },
})

await client.health.getHealth()
```

## Layer order (backend with rest-api)

`['services', 'features', ['entries', 'express']]` — call `registerAnnotatedFeatures` from your express layer after the express host exists.
