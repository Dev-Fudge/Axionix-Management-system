const ROUTE_PREFIXES = ['/dashboard','/instructions','/incidents','/surveys','/recoveries','/clients','/documents','/communications','/tasks','/finance','/reports','/admin','/notifications']
export function safeActionUrl(actionUrl?: string): string | null {
  if (!actionUrl || !actionUrl.startsWith('/')) return null
  try {
    const url = new URL(actionUrl, window.location.origin)
    if (url.origin !== window.location.origin) return null
    return ROUTE_PREFIXES.some(route => url.pathname === route || url.pathname.startsWith(`${route}/`)) ? `${url.pathname}${url.search}${url.hash}` : null
  } catch { return null }
}
