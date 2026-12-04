import { redactSensitiveText } from '@kirorelay/core';

export interface HttpFetchOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  signal?: AbortSignal;
  knownSecrets?: readonly string[];
}

export class ProviderHttpError extends Error {
  constructor(
    public readonly provider: 'github' | 'vercel',
    public readonly status: number,
    message: string,
    public readonly retryAfterSec?: number,
    knownSecrets: readonly string[] = []
  ) {
    super(redactSensitiveText(message, knownSecrets));
    this.name = 'ProviderHttpError';
  }
}

export async function fetchJsonWithRetry<T>(
  provider: 'github' | 'vercel',
  url: string,
  options: HttpFetchOptions = {}
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 12_000;
  const maxRetries = options.retries ?? 1;
  const knownSecrets = options.knownSecrets ?? [];

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onExternalAbort = () => controller.abort();
    options.signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const response = await fetch(url, {
        method: options.method ?? 'GET',
        headers: options.headers,
        signal: controller.signal,
      });

      if (response.ok) {
        return (await response.json()) as T;
      }

      const retryAfterHeader = response.headers.get('retry-after');
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : undefined;
      const bodyText = redactSensitiveText(await response.text().catch(() => ''), knownSecrets);

      if ((response.status === 429 || response.status >= 500) && attempt < maxRetries) {
        const delayMs = Math.min((retryAfterSec ?? 1) * 1000, 3000);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }

      throw new ProviderHttpError(
        provider,
        response.status,
        `${provider.toUpperCase()} API error (${response.status}): ${bodyText.slice(0, 200)}`,
        retryAfterSec,
        knownSecrets
      );
    } catch (err) {
      if (err instanceof ProviderHttpError) {
        throw err;
      }
      if (attempt < maxRetries && !(err instanceof Error && err.name === 'AbortError' && options.signal?.aborted)) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      const msg = err instanceof Error ? err.message : String(err);
      throw new ProviderHttpError(
        provider,
        0,
        `${provider.toUpperCase()} request failed: ${msg}`,
        undefined,
        knownSecrets
      );
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  throw new ProviderHttpError(provider, 0, `${provider.toUpperCase()} request exhausted retries.`, undefined, knownSecrets);
}
