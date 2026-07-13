const configuredApiUrl = import.meta.env.VITE_API_URL as string | undefined;
const RAW_API_URL =
  typeof configuredApiUrl === "string"
    ? configuredApiUrl
    : "http://localhost:3000";

export const apiBaseUrl = RAW_API_URL.replace(/\/+$/, "");
