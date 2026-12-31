import { reportServerError } from "./lib/error-alert";

// Next.js instrumentation hook (stable in Next 15). register() is required
// for the file to be picked up; onRequestError forwards unhandled server
// errors to the env-gated alert hook in lib/error-alert.ts. When
// SENTRY_DSN is unset the hook is a no-op. Only the route pattern and
// method are forwarded, never the raw URL, query string or headers.
export async function register(): Promise<void> {}

export async function onRequestError(
  error: unknown,
  request: { method?: string },
  context: { routePath?: string },
): Promise<void> {
  await reportServerError(error, {
    routePath: context?.routePath,
    method: request?.method,
  });
}
