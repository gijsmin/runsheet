import { COOKIE_CONSENT_STORAGE_KEY } from "@/lib/cookie-consent";

const GTM_SCRIPT_ID = "runsheet-gtm-script";
const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;

type GtmScriptElement = Pick<HTMLScriptElement, "async" | "id" | "src">;
type DataLayerWindow = {
  dataLayer?: unknown[];
};

export type GoogleTagManagerRuntime = {
  window: DataLayerWindow;
  document: {
    createElement: (tagName: "script") => GtmScriptElement;
    getElementById: (id: string) => unknown;
    head: {
      appendChild: (script: GtmScriptElement) => unknown;
    };
  };
};

export type GoogleTagManagerConsentOptions = {
  cookieConsentEnabled: boolean;
};

const getRuntime = (): GoogleTagManagerRuntime | null => {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }
  return {
    window: window as unknown as DataLayerWindow,
    document: document as unknown as GoogleTagManagerRuntime["document"],
  };
};

export function isValidGoogleTagManagerId(value: string | null): boolean {
  return value !== null && GTM_ID_PATTERN.test(value);
}

export function buildGoogleTagManagerSrc(gtmId: string | null): string | null {
  if (!isValidGoogleTagManagerId(gtmId)) return null;
  return `https://www.googletagmanager.com/gtm.js?id=${gtmId}`;
}

export function loadGoogleTagManager(
  gtmId: string | null,
  runtime: GoogleTagManagerRuntime | null = getRuntime(),
): boolean {
  if (!runtime) return false;
  const src = buildGoogleTagManagerSrc(gtmId);
  if (!src || runtime.document.getElementById(GTM_SCRIPT_ID)) return false;

  runtime.window.dataLayer = runtime.window.dataLayer ?? [];
  runtime.window.dataLayer.push({
    "gtm.start": Date.now(),
    event: "gtm.js",
  });

  const script = runtime.document.createElement("script");
  script.async = true;
  script.id = GTM_SCRIPT_ID;
  script.src = src;
  runtime.document.head.appendChild(script);
  return true;
}

export function pushMarketingEvent(
  event: string,
  runtime: Pick<GoogleTagManagerRuntime, "window"> | null = getRuntime(),
): boolean {
  const dataLayer = runtime?.window.dataLayer;
  if (!dataLayer) return false;
  dataLayer.push({ event });
  return true;
}

export function createGoogleTagManagerBootstrapScript(
  gtmId: string | null,
  options: GoogleTagManagerConsentOptions = { cookieConsentEnabled: true },
): string | null {
  const src = buildGoogleTagManagerSrc(gtmId);
  if (!src) return null;
  const consentGuard = options.cookieConsentEnabled
    ? `var raw=window.localStorage&&window.localStorage.getItem(${JSON.stringify(
        COOKIE_CONSENT_STORAGE_KEY,
      )});if(raw!=="accepted")return;`
    : "";
  return `(function(){try{${consentGuard}if(document.getElementById(${JSON.stringify(
    GTM_SCRIPT_ID,
  )}))return;window.dataLayer=window.dataLayer||[];window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});var script=document.createElement("script");script.async=true;script.id=${JSON.stringify(
    GTM_SCRIPT_ID,
  )};script.src=${JSON.stringify(
    src,
  )};document.head.appendChild(script);}catch(error){}})();`;
}
