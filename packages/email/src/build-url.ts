const join = (origin: string, path: string): string =>
  new URL(path, origin).toString();

export const buildInviteUrl = (origin: string, rawToken: string): string =>
  join(origin, `/invite/${encodeURIComponent(rawToken)}`);

export const buildPasswordResetUrl = (
  origin: string,
  rawToken: string,
): string =>
  join(origin, `/reset-password?token=${encodeURIComponent(rawToken)}`);

export const buildEmailVerifyUrl = (origin: string, rawToken: string): string =>
  join(origin, `/verify-email?token=${encodeURIComponent(rawToken)}`);

export const buildEmailChangeConfirmUrl = (
  origin: string,
  rawToken: string,
): string =>
  join(
    origin,
    `/verify-email?token=${encodeURIComponent(rawToken)}&intent=email_change`,
  );

export const buildEmailChangeCancelUrl = (
  origin: string,
  rawCancelToken: string,
): string =>
  join(
    origin,
    `/cancel-email-change?token=${encodeURIComponent(rawCancelToken)}`,
  );

export const buildDashboardUrl = (origin: string, path = "/"): string =>
  join(origin, path);

export const buildSupportUrl = (origin: string): string =>
  join(origin, "/support");
