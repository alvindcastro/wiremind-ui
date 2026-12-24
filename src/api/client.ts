import createClient from "openapi-fetch";
import { apiKey } from "./apiKey";
import type { paths } from "./schema";

const API_URL = import.meta.env.VITE_API_URL || "/api/v1";

export const client = createClient<paths>({
  baseUrl: API_URL,
});

client.use({
  onRequest({ request }) {
    const key = apiKey.get();
    if (key) request.headers.set("Authorization", `Bearer ${key}`);
    return request;
  },
});

/** The API answered, but refused the request or failed. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * Returns the data of a request, or throws. Use it for every request: a failure that is
 * ignored shows an empty table, which looks like a clean capture.
 */
export async function load<T>(
  request: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T | undefined> {
  const { data, error, response } = await request;
  if (!response.ok) {
    // The API explains itself in plain text. A proxy in front of it sends a web page.
    const text = typeof error === "string" ? error.trim() : "";
    const { status } = response;
    const proxy = status === 502 || status === 504;
    throw new ApiError(
      status,
      text && !text.startsWith("<") ? text : `the API ${proxy ? "did not answer" : "refused or failed"} (status ${status}).`,
    );
  }
  return data;
}
