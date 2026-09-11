# REST Client

Node-in-Layers package for REST SDKs and frontends: load annotated features over HTTP, ORM models via `functional-models-orm-rest-client`, and shared route conventions with `@node-in-layers/rest-api`.

## Package layout

| Domain | Namespace | Role |
|--------|-----------|------|
| `client` | `@node-in-layers/rest-client/client` | `createClient()` bootstrap |
| `core` | `@node-in-layers/rest-client/core` | `createRestFeature`, HTTP calls, `featureLibs`, oauth2, auth |
| `data` | `@node-in-layers/rest-client/data` | `getModelProps` for ORM REST datastore |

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
{ "args": { }, "crossLayerProps": { } }
```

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
