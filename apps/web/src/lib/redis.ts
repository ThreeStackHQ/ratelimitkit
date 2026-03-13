/**
 * Redis client — uses Upstash REST API via @upstash/redis
 * Compatible with any Redis server that has the Upstash REST API,
 * or self-hosted Redis via ioredis fallback.
 */

let redisClient: any = null

export async function getRedis() {
  if (redisClient) return redisClient

  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    const { Redis } = await import('@upstash/redis')
    redisClient = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  } else {
    // Fallback: minimal Redis adapter using ioredis
    const IORedis = (await import('ioredis')).default
    const client = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379')
    // Wrap ioredis to match Upstash interface
    redisClient = {
      async get(key: string) {
        return client.get(key)
      },
      async set(key: string, value: any, opts?: { ex?: number; nx?: boolean }) {
        if (opts?.ex && opts?.nx) {
          return client.set(key, value, 'EX', opts.ex, 'NX')
        } else if (opts?.ex) {
          return client.set(key, value, 'EX', opts.ex)
        } else if (opts?.nx) {
          return client.set(key, value, 'NX')
        }
        return client.set(key, value)
      },
      async incr(key: string) {
        return client.incr(key)
      },
      async expire(key: string, seconds: number) {
        return client.expire(key, seconds)
      },
      async del(...keys: string[]) {
        return client.del(...keys)
      },
      async zadd(key: string, ...args: any[]) {
        return (client as any).zadd(key, ...args)
      },
      async zrangebyscore(key: string, min: string | number, max: string | number) {
        return client.zrangebyscore(key, min, max)
      },
      async zremrangebyscore(key: string, min: string | number, max: string | number) {
        return client.zremrangebyscore(key, min, max)
      },
      async zcard(key: string) {
        return client.zcard(key)
      },
    }
  }

  return redisClient
}
