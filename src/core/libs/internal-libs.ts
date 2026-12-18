export const normalizeUrlPrefix = (urlPrefix?: string): string => {
  if (!urlPrefix || urlPrefix === '/') {
    return '/'
  }
  const withLeading = urlPrefix.startsWith('/') ? urlPrefix : `/${urlPrefix}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}

export const joinUrlPrefixAndPath = (
  urlPrefix: string,
  path: string
): string => {
  if (path.startsWith('/')) {
    return path
  }
  if (urlPrefix === '/') {
    return `/${path}`
  }
  return `${urlPrefix.replace(/\/$/u, '')}/${path}`
}
