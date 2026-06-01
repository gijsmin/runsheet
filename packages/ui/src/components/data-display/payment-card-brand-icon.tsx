import { cn } from "../../lib/utils";

const DEFAULT_CARD_ICON_BASE_PATH = "/icons/cards";

const supportedCardBrands = new Set([
  "alipay",
  "amex",
  "diners",
  "discover",
  "elo",
  "hiper",
  "hipercard",
  "jcb",
  "maestro",
  "mastercard",
  "mir",
  "paypal",
  "unionpay",
  "visa",
]);

const brandAliases: Record<string, string> = {
  "american-express": "amex",
  americanexpress: "amex",
  dinersclub: "diners",
  "diners-club": "diners",
  "master-card": "mastercard",
  unionpay: "unionpay",
  "union-pay": "unionpay",
};

const normalizePaymentCardBrand = (
  brand: string | null | undefined,
): string | null => {
  const normalized = brand
    ?.trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-");

  if (!normalized) return null;
  return brandAliases[normalized] ?? normalized;
};

const joinIconPath = (basePath: string, iconName: string): string =>
  `${basePath.replace(/\/+$/, "")}/${iconName}.svg`;

export const resolvePaymentCardBrandIconSrc = (
  brand: string | null | undefined,
  basePath = DEFAULT_CARD_ICON_BASE_PATH,
): string => {
  const normalized = normalizePaymentCardBrand(brand);
  if (!normalized || !supportedCardBrands.has(normalized)) {
    return joinIconPath(basePath, "generic");
  }
  return joinIconPath(basePath, normalized);
};

export type PaymentCardBrandIconProps = {
  brand: string | null | undefined;
  alt?: string | undefined;
  decorative?: boolean | undefined;
  basePath?: string | undefined;
  className?: string | undefined;
};

/** Payment card brand icon backed by app-owned public SVG assets. */
export const PaymentCardBrandIcon = ({
  brand,
  alt,
  decorative = alt === undefined,
  basePath = DEFAULT_CARD_ICON_BASE_PATH,
  className,
}: PaymentCardBrandIconProps) => (
  <img
    src={resolvePaymentCardBrandIconSrc(brand, basePath)}
    alt={decorative ? "" : (alt ?? "")}
    aria-hidden={decorative ? true : undefined}
    className={cn("h-5 w-8 shrink-0 rounded-[3px] object-contain", className)}
  />
);
