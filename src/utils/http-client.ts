import { AppError } from './AppError.js';
import { logger } from './logger.js';
import { getRequestContext } from './request-context.js';

/**
 * Outbound HTTP Propagation (src/utils/httpClient.ts)

 - Use Node's native fetch (built into Node 18+) wrapped in a helper that reads requestId from getRequestContext() and injects x-request-id into every outgoing service-to-service call.
 */

interface HttpRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
}

export async function tracedFetch<T>(
  url: string,
  options: HttpRequestOptions = {},
): Promise<T> {
  const { body, headers, timeoutMs = 10_000, ...rest } = options;
  const context = getRequestContext();

  const mergedHeaders = new Headers(headers);
  if (context?.requestId && !mergedHeaders.has('x-request-id')) {
    mergedHeaders.set('x-request-id', context.requestId);
  }
  if (body !== undefined && !mergedHeaders.has('content-type')) {
    mergedHeaders.set('content-type', 'application/json');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    logger.debug(
      { url, method: rest.method ?? 'GET' },
      'Outgoing HTTP request',
    );

    const response = await fetch(url, {
      ...rest,
      headers: mergedHeaders,
      signal: controller.signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    if (!response.ok) {
      throw new AppError(
        `Upstream request failed with status ${response.status}`,
        response.status >= 500 ? 502 : response.status,
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AppError(
        `Upstream request timed out after ${timeoutMs}ms`,
        504,
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

/*
 * Why this works well with your ESLint & TSConfig setup:

  - exactOptionalPropertyTypes safe: Conditionally spreads body only when body !== undefined, preventing Type 'string | undefined' is not assignable to type 'BodyInit' compiler errors.
  -  recommendedTypeChecked safe: Explicitly casts await response.json() once at the boundary rather than leaking any into calling services.
  - End-to-end tracing: Any downstream microservice receiving x-request-id will automatically reuse the same ID in its own httpLogger, linking logs across your entire system.
*/

// usage example:
// Example Usage in a Service Layer

/*
import { tracedFetch } from '../utils/httpClient';

interface BillingProfile {
  plan: string;
  active: boolean;
}

export async function getUserBilling(userId: string): Promise<BillingProfile> {
  // Automatically sends `x-request-id` header and logs with `requestId` + `userId`
  return tracedFetch<BillingProfile>(`https://billing.internal{userId}`);
}
*/
