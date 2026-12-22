/**
 * Server error capture hook (Next.js instrumentation).
 * Every unhandled server error (route handlers, server components, RSC
 * renders) is recorded in the admin-only error log. Visitors only ever see
 * clean messages — this hook never affects the response.
 */
export async function onRequestError(
  err: unknown,
  request: { path?: string; method?: string },
  context: { routerKind?: string; routePath?: string; routeType?: string },
): Promise<void> {
  try {
    const { logError } = await import('@/lib/errors');
    const { errorMessage } = await import('@/lib/error-log');
    await logError({
      category: 'server',
      message: errorMessage(err),
      path: request.path ?? null,
      method: request.method ?? null,
      details: {
        routerKind: context.routerKind,
        routePath: context.routePath,
        routeType: context.routeType,
      },
    });
  } catch {
    // Logging must never crash the server.
  }
}
