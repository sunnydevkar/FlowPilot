const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL;

if (!configuredApiUrl && process.env.NODE_ENV === "production") {
  throw new Error(
    "NEXT_PUBLIC_API_URL is not configured."
  );
}

export const API_BASE_URL = (
  configuredApiUrl || "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");