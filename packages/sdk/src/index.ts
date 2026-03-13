/**
 * @ratelimitkit/sdk
 * Drop-in rate limiting for any Node.js API — ratelimitkit.threestack.io
 */

export interface RateLimitKitConfig {
  /** Your RateLimitKit API key (starts with rlk_) */
  apiKey: string
  /** Override the API base URL (default: https://ratelimitkit.threestack.io) */
  baseUrl?: string
  /** Request timeout in ms (default: 5000) */
  timeout?: number
}

export interface CheckOptions {
  /** The identifier to rate limit: IP address, user ID, API key, etc. */
  identifier: string
  /** Cost of this request (default: 1) */
  cost?: number
}

export interface RateLimitResult {
  /** Whether this request is allowed */
  allowed: boolean
  /** Remaining requests in the current window */
  remaining: number
  /** When the rate limit resets (ISO 8601 string) */
  resetAt: string
  /** The maximum allowed requests */
  limit: number
}

export class RateLimitKitError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number
  ) {
    super(message)
    this.name = 'RateLimitKitError'
  }
}

export class RateLimitKit {
  private readonly apiKey: string
  private readonly baseUrl: string
  private readonly timeout: number

  constructor(config: RateLimitKitConfig) {
    if (!config.apiKey) {
      throw new RateLimitKitError('API key is required')
    }
    if (!config.apiKey.startsWith('rlk_')) {
      throw new RateLimitKitError('Invalid API key format. Keys must start with "rlk_"')
    }
    this.apiKey = config.apiKey
    this.baseUrl = config.baseUrl?.replace(/\/$/, '') ?? 'https://ratelimitkit.threestack.io'
    this.timeout = config.timeout ?? 5000
  }

  /**
   * Check if a request is within the rate limit for a given rule.
   *
   * @example
   * ```typescript
   * const { allowed, remaining } = await ratelimit.check('my-api', {
   *   identifier: req.ip
   * })
   * if (!allowed) {
   *   return res.status(429).json({ error: 'Rate limit exceeded' })
   * }
   * ```
   */
  async check(rule: string, options: CheckOptions): Promise<RateLimitResult> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const response = await fetch(`${this.baseUrl}/api/v1/check`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify({
          rule,
          identifier: options.identifier,
          cost: options.cost ?? 1,
        }),
        signal: controller.signal,
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new RateLimitKitError(
          error.error ?? `HTTP ${response.status}`,
          response.status
        )
      }

      return await response.json()
    } catch (err) {
      if (err instanceof RateLimitKitError) throw err
      if ((err as Error).name === 'AbortError') {
        throw new RateLimitKitError('Request timed out', 408)
      }
      throw new RateLimitKitError(`Network error: ${(err as Error).message}`)
    } finally {
      clearTimeout(timeoutId)
    }
  }

  /**
   * Reset the rate limit counter for a given rule + identifier.
   * Useful for admin actions (e.g., unblocking a specific IP).
   */
  async reset(rule: string, identifier: string): Promise<void> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const response = await fetch(`${this.baseUrl}/api/v1/reset`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify({ rule, identifier }),
        signal: controller.signal,
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new RateLimitKitError(error.error ?? `HTTP ${response.status}`, response.status)
      }
    } finally {
      clearTimeout(timeoutId)
    }
  }

  /**
   * Get the current status of a rate limit (without consuming a check).
   */
  async status(rule: string, identifier: string): Promise<RateLimitResult> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const params = new URLSearchParams({ rule, identifier })
      const response = await fetch(`${this.baseUrl}/api/v1/status?${params}`, {
        method: 'GET',
        headers: { 'X-API-Key': this.apiKey },
        signal: controller.signal,
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }))
        throw new RateLimitKitError(error.error ?? `HTTP ${response.status}`, response.status)
      }

      return await response.json()
    } finally {
      clearTimeout(timeoutId)
    }
  }
}

// Convenience factory
export function createRateLimiter(config: RateLimitKitConfig) {
  return new RateLimitKit(config)
}

export default RateLimitKit
