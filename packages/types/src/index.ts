// RateLimitKit — Shared Types

export type Plan = 'free' | 'pro' | 'business'

export type IdentifierType = 'ip' | 'user_id' | 'api_key' | 'global'

export type Strategy = 'sliding_window' | 'fixed_window' | 'token_bucket'

export interface RateLimitCheckRequest {
  /** The rule name or ID to check against */
  rule: string
  /** The identifier to rate limit (IP, userId, apiKey, etc.) */
  identifier: string
  /** Cost of this request (default: 1) */
  cost?: number
}

export interface RateLimitCheckResponse {
  /** Whether this request is allowed */
  allowed: boolean
  /** Remaining requests in the current window */
  remaining: number
  /** When the rate limit resets (ISO 8601) */
  resetAt: string
  /** The maximum allowed requests */
  limit: number
  /** The rule that was applied */
  rule: string
}

export interface RateLimitRule {
  id: string
  workspaceId: string
  name: string
  identifier: IdentifierType
  strategy: Strategy
  limit: number
  windowMs: number
  burstLimit?: number
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface ApiKey {
  id: string
  workspaceId: string
  name: string
  keyPrefix: string
  lastUsedAt?: Date
  createdAt: Date
  isActive: boolean
}

export interface Workspace {
  id: string
  name: string
  slug: string
  plan: Plan
  checksUsed: number
  checksLimit: number
}

export interface PlanLimits {
  checksPerMonth: number
  rules: number
  apiKeys: number
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: { checksPerMonth: 100_000, rules: 3, apiKeys: 2 },
  pro: { checksPerMonth: 5_000_000, rules: 20, apiKeys: 10 },
  business: { checksPerMonth: Infinity, rules: Infinity, apiKeys: Infinity },
}
