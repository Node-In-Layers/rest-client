import {
  RouteCollisionError,
  RouteRegistration,
  RouteRegistry,
  RestHttpMethod,
} from '../types.js'

export const routeRegistryKey = (
  method: RestHttpMethod,
  path: string
): string => `${method.toUpperCase()}:${path}`

export const createRouteRegistry = (): RouteRegistry => ({
  entries: new Map<string, RouteRegistration>(),
})

export const assertRouteNotRegistered = (
  registry: RouteRegistry,
  registration: RouteRegistration
): void => {
  const key = routeRegistryKey(registration.method, registration.path)
  const existing = registry.entries.get(key)
  if (existing) {
    throw new RouteCollisionError(
      registration.method,
      registration.path,
      existing,
      registration
    )
  }
}

export const registerRoute = (
  registry: RouteRegistry,
  registration: RouteRegistration
): RouteRegistry => {
  assertRouteNotRegistered(registry, registration)
  const key = routeRegistryKey(registration.method, registration.path)
  const nextEntries = new Map(registry.entries)
  nextEntries.set(key, registration)
  return { entries: nextEntries }
}

export const seedRouteRegistry = (
  registry: RouteRegistry,
  registrations: readonly RouteRegistration[]
): RouteRegistry =>
  registrations.reduce(
    (acc, registration) => registerRoute(acc, registration),
    registry
  )
