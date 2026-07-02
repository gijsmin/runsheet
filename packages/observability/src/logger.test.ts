import {
  type Context,
  type ContextManager,
  context as otelContext,
  ROOT_CONTEXT,
  TraceFlags,
  trace,
} from "@opentelemetry/api";
import { pino } from "pino";
import { afterEach, describe, expect, it } from "vitest";
import {
  createLogger,
  logger,
  pushLoggerContext,
  withLoggerContext,
} from "./logger";
import { REDACT_PATHS } from "./redaction";

const createMemoryLogger = () => {
  const lines: string[] = [];
  const stream = {
    write: (line: string) => {
      lines.push(line);
    },
  };
  const root = pino(
    {
      base: null,
      level: "info",
      timestamp: false,
    },
    stream,
  );
  return { lines, root };
};

const parseLogs = (lines: readonly string[]): Record<string, unknown>[] =>
  lines.map((line) => JSON.parse(line) as Record<string, unknown>);

const createMemoryStream = () => {
  const lines: string[] = [];
  const stream = {
    write: (line: string) => {
      lines.push(line);
    },
  };
  return { lines, stream };
};

describe("logger context", () => {
  it("isolates nested withLoggerContext scopes", () => {
    const { lines, root } = createMemoryLogger();

    withLoggerContext(root.child({ requestId: "outer" }), () => {
      logger.info("outer before");
      withLoggerContext(root.child({ requestId: "inner" }), () => {
        logger.info("inner");
      });
      logger.info("outer after");
    });

    expect(parseLogs(lines).map((line) => line.requestId)).toEqual([
      "outer",
      "inner",
      "outer",
    ]);
  });

  it("merges pushed bindings into the active context logger", () => {
    const { lines, root } = createMemoryLogger();

    withLoggerContext(root.child({ requestId: "req-1" }), () => {
      pushLoggerContext({ workspaceId: "ws-1" });
      pushLoggerContext({ userId: "user-1" });
      logger.info("merged context");
    });

    expect(parseLogs(lines)[0]).toMatchObject({
      requestId: "req-1",
      workspaceId: "ws-1",
      userId: "user-1",
    });
  });
});

describe("trace log correlation", () => {
  afterEach(() => {
    otelContext.disable();
  });

  it("adds trace and span ids when a span is active", () => {
    otelContext.setGlobalContextManager(new TestContextManager());
    const traceId = "1234567890abcdef1234567890abcdef";
    const spanId = "1234567890abcdef";
    const span = trace.wrapSpanContext({
      traceId,
      spanId,
      traceFlags: TraceFlags.SAMPLED,
    });
    const { lines, stream } = createMemoryStream();
    const root = createLogger(
      {
        name: "api",
        level: "info",
        pretty: false,
        environment: "test",
      },
      stream,
    );

    otelContext.with(trace.setSpan(otelContext.active(), span), () =>
      root.info({ msg: "inside span" }),
    );

    expect(parseLogs(lines)[0]).toMatchObject({
      trace_id: traceId,
      span_id: spanId,
    });
  });

  it("does not add fake trace fields when no span is active", () => {
    const { lines, stream } = createMemoryStream();
    const root = createLogger(
      {
        name: "api",
        level: "info",
        pretty: false,
        environment: "test",
      },
      stream,
    );

    root.info({ msg: "outside span" });

    expect(parseLogs(lines)[0]).not.toHaveProperty("trace_id");
    expect(parseLogs(lines)[0]).not.toHaveProperty("span_id");
  });
});

class TestContextManager implements ContextManager {
  #activeContext: Context = ROOT_CONTEXT;

  active(): Context {
    return this.#activeContext;
  }

  with<A extends unknown[], F extends (...args: A) => ReturnType<F>>(
    context: Context,
    fn: F,
    thisArg?: ThisParameterType<F>,
    ...args: A
  ): ReturnType<F> {
    const previous = this.#activeContext;
    this.#activeContext = context;
    try {
      return fn.call(thisArg, ...args);
    } finally {
      this.#activeContext = previous;
    }
  }

  bind<T>(_context: Context, target: T): T {
    return target;
  }

  enable(): this {
    return this;
  }

  disable(): this {
    this.#activeContext = ROOT_CONTEXT;
    return this;
  }
}

describe("redaction paths", () => {
  it("redacts request secrets and common token fields", () => {
    const lines: string[] = [];
    const stream = {
      write: (line: string) => {
        lines.push(line);
      },
    };
    const redactingLogger = pino(
      {
        base: null,
        level: "info",
        redact: { paths: [...REDACT_PATHS] },
        timestamp: false,
      },
      stream,
    );

    redactingLogger.info({
      req: {
        headers: {
          authorization: "Bearer secret",
          cookie: "session=secret",
        },
        url: "/callback?token=secret",
        originalUrl: "/callback?token=secret",
      },
      user: {
        password: "secret",
        currentPassword: "secret",
        newPassword: "secret",
      },
      credentials: {
        passwordResetToken: "secret",
        resetUrl: "https://app/reset?token=secret",
        token: "secret",
        tokenHash: "secret",
        storage_key: "tenant/file.png",
      },
      storageKey: "tenant/file.png",
      safe: "visible",
    });

    expect(parseLogs(lines)[0]).toMatchObject({
      req: {
        headers: {
          authorization: "[Redacted]",
          cookie: "[Redacted]",
        },
        url: "[Redacted]",
        originalUrl: "[Redacted]",
      },
      user: {
        password: "[Redacted]",
        currentPassword: "[Redacted]",
        newPassword: "[Redacted]",
      },
      credentials: {
        passwordResetToken: "[Redacted]",
        resetUrl: "[Redacted]",
        token: "[Redacted]",
        tokenHash: "[Redacted]",
        storage_key: "[Redacted]",
      },
      storageKey: "[Redacted]",
      safe: "visible",
    });
  });

  it("redacts raw secret env-var names so an accidental process.env dump stays safe", () => {
    const lines: string[] = [];
    const stream = {
      write: (line: string) => {
        lines.push(line);
      },
    };
    const redactingLogger = pino(
      {
        base: null,
        level: "info",
        redact: { paths: [...REDACT_PATHS] },
        timestamp: false,
      },
      stream,
    );

    redactingLogger.info({
      env: {
        STRIPE_SECRET_KEY: "sk_live_secret",
        STRIPE_WEBHOOK_SECRET: "whsec_secret",
        RESEND_API_KEY: "re_secret",
        MAIL_OUTBOX_BODY_ENCRYPTION_KEY: "key",
        TOKEN_SECRET: "token-secret",
        EMAIL_CHANGE_CANCEL_TOKEN_SECRET: "cancel-secret",
        S3_SECRET_ACCESS_KEY: "s3-secret",
        GOOGLE_CLIENT_SECRET: "google-secret",
        DATABASE_URL: "postgres://user:pass@host/db",
        TEST_DATABASE_URL: "postgres://user:pass@host/test_db",
        SAFE_VAR: "ok",
      },
    });

    expect(parseLogs(lines)[0]).toMatchObject({
      env: {
        STRIPE_SECRET_KEY: "[Redacted]",
        STRIPE_WEBHOOK_SECRET: "[Redacted]",
        RESEND_API_KEY: "[Redacted]",
        MAIL_OUTBOX_BODY_ENCRYPTION_KEY: "[Redacted]",
        TOKEN_SECRET: "[Redacted]",
        EMAIL_CHANGE_CANCEL_TOKEN_SECRET: "[Redacted]",
        S3_SECRET_ACCESS_KEY: "[Redacted]",
        GOOGLE_CLIENT_SECRET: "[Redacted]",
        DATABASE_URL: "[Redacted]",
        TEST_DATABASE_URL: "[Redacted]",
        SAFE_VAR: "ok",
      },
    });
  });
});
