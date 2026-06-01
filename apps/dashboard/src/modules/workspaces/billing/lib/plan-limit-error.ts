import type { AppError } from "@/lib/app-error";

type PlanLimitViolationInfo = {
  resource: string;
  current: number;
  limit: number;
};

export type PlanLimitErrorInfo = PlanLimitViolationInfo & {
  violations: PlanLimitViolationInfo[];
};

export const parsePlanLimitError = (
  error: AppError | null | undefined,
): PlanLimitErrorInfo | null => {
  if (error?.code !== "PLAN_LIMIT_EXCEEDED") return null;
  const details = error.details;
  if (!details) return null;

  const root = parseViolation(details);
  if (!root) return null;

  return {
    ...root,
    violations: parseViolations(details.violations),
  };
};

const parseViolations = (value: unknown): PlanLimitViolationInfo[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = parseViolation(item);
    return parsed ? [parsed] : [];
  });
};

const parseViolation = (value: unknown): PlanLimitViolationInfo | null => {
  if (!isObjectRecord(value)) return null;
  const { resource, current, limit } = value;
  if (typeof resource !== "string") return null;
  if (!isFiniteNumber(current) || !isFiniteNumber(limit)) return null;
  return { resource, current, limit };
};

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
