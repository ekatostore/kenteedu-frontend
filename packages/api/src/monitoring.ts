const SECRET_PARAMS = /((?:^|[?&])(?:token|ticket|code|password|secret)=)[^&#]*/gi;

export function scrubUrl(url: string): string {
  return url.replace(SECRET_PARAMS, "$1[removed]");
}

interface Crumb {
  data?: Record<string, unknown>;
}

interface ScrubbableEvent {
  request?: { url?: string; query_string?: unknown; cookies?: unknown; data?: unknown };
  user?: unknown;
  breadcrumbs?: Crumb[];
}

export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  if (event.request) {
    delete event.request.cookies;
    delete event.request.data;
    if (typeof event.request.url === "string") event.request.url = scrubUrl(event.request.url);
    if (typeof event.request.query_string === "string") {
      event.request.query_string = scrubUrl(event.request.query_string);
    }
  }
  delete event.user;
  for (const crumb of event.breadcrumbs ?? []) {
    for (const key of ["url", "to", "from"]) {
      const value = crumb.data?.[key];
      if (typeof value === "string" && crumb.data) crumb.data[key] = scrubUrl(value);
    }
  }
  return event;
}

export function sentryOrigin(dsn: string | undefined): string {
  if (!dsn) return "";
  try {
    return new URL(dsn).origin;
  } catch {
    return "";
  }
}

export interface MonitoringSettings {
  app: "web" | "console" | "school";
  dsn: string | undefined;
  environment: string | undefined;
  release: string | undefined;
}

export function sentryOptions({ app, dsn, environment, release }: MonitoringSettings) {
  return {
    dsn,
    enabled: Boolean(dsn),
    environment,
    release,
    initialScope: { tags: { app } },
    sendDefaultPii: false,
    tracesSampleRate: 0,
    beforeSend: scrubEvent,
    beforeBreadcrumb: <C extends Crumb>(crumb: C): C => {
      scrubEvent({ breadcrumbs: [crumb] });
      return crumb;
    },
  };
}
