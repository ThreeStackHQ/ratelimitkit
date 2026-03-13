/**
 * Core rate limiting logic — implements sliding window, fixed window, token bucket
 * Uses Redis for state storage.
 */

import { getRedis } from './redis'

export interface RateLimitOptions {
  /** Unique rule name (used as Redis key prefix) */
  ruleName: string
  /** The identifier (IP, userId, apiKey, etc.) */
  identifier: string
  /** Max requests allowed */
  limit: number
  /** Time window in milliseconds */
  windowMs: number
  /** Cost of this request (default: 1) */
  cost?: number
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: Date
  limit: number
}

/**
 * Sliding window rate limiter using Redis sorted sets.
 * Very accurate — no boundary artifacts.
 */
export async function slidingWindowCheck(opts: RateLimitOptions): Promise<RateLimitResult> {
  const redis = await getRedis()
  const now = Date.now()
  const windowStart = now - opts.windowMs
  const key = `rlk:sw:${opts.ruleName}:${opts.identifier}`
  const cost = opts.cost ?? 1

  // Remove expired entries
  await redis.zremrangebyscore(key, '-inf', windowStart)

  // Count current requests in window
  const count = (await redis.zcard(key)) as number

  if (count + cost > opts.limit) {
    const resetAt = new Date(now + opts.windowMs)
    return {
      allowed: false,
      remaining: 0,
      resetAt,
      limit: opts.limit,
    }
  }

  // Add new request(s)
  for (let i = 0; i < cost; i++) {
    await redis.zadd(key, { score: now, member: `${now}-${Math.random()}` })
  }

  // Set TTL on the key
  await redis.expire(key, Math.ceil(opts.windowMs / 1000) + 1)

  const resetAt = new Date(now + opts.windowMs)
  return {
    allowed: true,
    remaining: Math.max(0, opts.limit - count - cost),
    resetAt,
    limit: opts.limit,
  }
}

/**
 * Fixed window rate limiter.
 * Simple and low overhead — counts requests in discrete time buckets.
 */
export async function fixedWindowCheck(opts: RateLimitOptions): Promise<RateLimitResult> {
  const redis = await getRedis()
  const now = Date.now()
  const windowSize = opts.windowMs
  const windowId = Math.floor(now / windowSize)
  const key = `rlk:fw:${opts.ruleName}:${opts.identifier}:${windowId}`
  const windowExpiry = Math.ceil(windowSize / 1000) + 1
  const cost = opts.cost ?? 1

  const current = (await redis.incr(key)) as number

  if (current === 1) {
    await redis.expire(key, windowExpiry)
  }

  // If this increment pushed us over, it's denied
  if (current > opts.limit) {
    const windowEnd = (windowId + 1) * windowSize
    return {
      allowed: false,
      remaining: 0,
      resetAt: new Date(windowEnd),
      limit: opts.limit,
    }
  }

  const windowEnd = (windowId + 1) * windowSize
  return {
    allowed: true,
    remaining: Math.max(0, opts.limit - current),
    resetAt: new Date(windowEnd),
    limit: opts.limit,
  }
}

/**
 * Token bucket rate limiter.
 * Allows controlled bursts while enforcing average rate.
 */
export async function tokenBucketCheck(opts: RateLimitOptions & { burstLimit?: number }): Promise<RateLimitResult> {
  const redis = await getRedis()
  const now = Date.now()
  const cost = opts.cost ?? 1
  const burstLimit = opts.burstLimit ?? opts.limit
  const refillRate = opts.limit / (opts.windowMs / 1000) // tokens per second

  const key = `rlk:tb:${opts.ruleName}:${opts.identifier}`
  const lastKey = `rlk:tb:${opts.ruleName}:${opts.identifier}:last`

  const [tokensRaw, lastTimeRaw] = await Promise.all([
    redis.get(key),
    redis.get(lastKey),
  ])

  const lastTime = lastTimeRaw ? parseInt(lastTimeRaw as string) : now
  const tokens = tokensRaw ? parseFloat(tokensRaw as string) : burstLimit

  // Refill tokens based on elapsed time
  const elapsed = (now - lastTime) / 1000
  const refilled = Math.min(burstLimit, tokens + elapsed * refillRate)
  const resetAt = new Date(now + ((cost - refilled) / refillRate) * 1000)

  if (refilled < cost) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: resetAt < new Date() ? new Date(now + 1000) : resetAt,
      limit: burstLimit,
    }
  }

  const newTokens = refilled - cost
  const ttl = Math.ceil(burstLimit / refillRate) + 10

  await redis.set(key, String(newTokens), { ex: ttl })
  await redis.set(lastKey, String(now), { ex: ttl })

  return {
    allowed: true,
    remaining: Math.floor(newTokens),
    resetAt: new Date(now + (cost / refillRate) * 1000),
    limit: burstLimit,
  }
}

export async function resetRateLimit(ruleName: string, identifier: string): Promise<void> {
  const redis = await getRedis()
  await redis.del(
    `rlk:sw:${ruleName}:${identifier}`,
    `rlk:fw:${ruleName}:${identifier}`,
    `rlk:tb:${ruleName}:${identifier}`,
    `rlk:tb:${ruleName}:${identifier}:last`,
  )
}
