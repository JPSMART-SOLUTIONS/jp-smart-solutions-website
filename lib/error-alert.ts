// Env-gated server error alerting via the Sentry envelope API.
//
// - No-op unless SENTRY_DSN is set in the environment, so local/dev and
//   preview builds without the variable send nothing.
// - No PII is sent: only the error name, a truncated error message, the
//   route pattern (never the raw URL or query string), HTTP method and
//   environment. No user data, headers, cookies or request bodies.
// - Never throws and never blocks the response path for long: failures to
//   report are swallowed after a short timeout.

type ErrorContext = {
  routePath?: string;
  method?: string;
};

function parseDsn(dsn: string): { envelopeUrl: string; publicKey: string } | null {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+/, "");
    if (!url.username || !projectId) return null;
    return {
      envelopeUrl: `${url.protocol}//${url.host}/api/${projectId}/envelope/`,
      publicKey: url.username,
    };
  } catch {
    return null;
  }
}

export async function reportServerError(
  error: unknown,
  context: ErrorContext = {},
): Promise<void> {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  const parsed = parseDsn(dsn);
  if (!parsed) return;

  const err = error instanceof Error ? error : new Error(String(error));
  const eventId = crypto.randomUUID().replace(/-/g, "");
  const timestamp = new Date().toISOString();

  const event = {
    event_id: eventId,
    timestamp,
    platform: "node",
    level: "error",
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "production",
    exception: {
      values: [
        {
          type: err.name || "Error",
          value: (err.message || "Unknown error").slice(0, 500),
        },
      ],
    },
    tags: {
      ...(context.routePath ? { route: context.routePath } : {}),
      ...(context.method ? { method: context.method } : {}),
    },
  };

  const envelope = [
    JSON.stringify({ event_id: eventId, sent_at: timestamp, dsn }),
    JSON.stringify({ type: "event" }),
    JSON.stringify(event),
  ].join("\n");

  try {
    await fetch(parsed.envelopeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_client=jp-website/1.0, sentry_key=${parsed.publicKey}`,
      },
      body: envelope,
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Alerting must never break request handling.
  }
}
