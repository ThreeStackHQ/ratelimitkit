import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  integer,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

// Enums
export const planEnum = pgEnum('plan', ['free', 'pro', 'business'])
export const identifierEnum = pgEnum('identifier_type', ['ip', 'user_id', 'api_key', 'global'])
export const strategyEnum = pgEnum('strategy', ['sliding_window', 'fixed_window', 'token_bucket'])
export const memberRoleEnum = pgEnum('member_role', ['owner', 'admin', 'member'])

// Users
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  image: text('image'),
  emailVerified: timestamp('email_verified'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// Workspaces
export const workspaces = pgTable('workspaces', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  plan: planEnum('plan').notNull().default('free'),
  planCustomerId: varchar('plan_customer_id', { length: 255 }),
  planSubscriptionId: varchar('plan_subscription_id', { length: 255 }),
  checksUsed: integer('checks_used').notNull().default(0),
  checksLimit: integer('checks_limit').notNull().default(100000),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// Workspace Members
export const workspaceMembers = pgTable('workspace_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: memberRoleEnum('role').notNull().default('member'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// API Keys
export const apiKeys = pgTable('api_keys', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  keyHash: varchar('key_hash', { length: 64 }).notNull().unique(),
  keyPrefix: varchar('key_prefix', { length: 8 }).notNull(),
  lastUsedAt: timestamp('last_used_at'),
  isActive: boolean('is_active').notNull().default(true),
  revokedAt: timestamp('revoked_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Rate Limit Rules
export const rateLimitRules = pgTable('rate_limit_rules', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  identifier: identifierEnum('identifier').notNull().default('ip'),
  strategy: strategyEnum('strategy').notNull().default('sliding_window'),
  limit: integer('limit').notNull(),
  windowMs: integer('window_ms').notNull(),
  burstLimit: integer('burst_limit'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// Rate Limit Checks (recent log for analytics)
export const rateLimitChecks = pgTable('rate_limit_checks', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  ruleId: uuid('rule_id').references(() => rateLimitRules.id, { onDelete: 'set null' }),
  identifier: varchar('identifier', { length: 512 }).notNull(),
  allowed: boolean('allowed').notNull(),
  remaining: integer('remaining').notNull(),
  resetAt: timestamp('reset_at').notNull(),
  checkedAt: timestamp('checked_at').notNull().defaultNow(),
})

// Violations — aggregated records when limit is exceeded
export const violations = pgTable('violations', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  ruleId: uuid('rule_id').references(() => rateLimitRules.id, { onDelete: 'set null' }),
  ruleName: varchar('rule_name', { length: 255 }).notNull(),
  identifier: varchar('identifier', { length: 512 }).notNull(),
  violationCount: integer('violation_count').notNull().default(1),
  firstViolatedAt: timestamp('first_violated_at').notNull().defaultNow(),
  lastViolatedAt: timestamp('last_violated_at').notNull().defaultNow(),
})

// NextAuth tables
export const accounts = pgTable('accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 255 }).notNull(),
  provider: varchar('provider', { length: 255 }).notNull(),
  providerAccountId: varchar('provider_account_id', { length: 255 }).notNull(),
  refresh_token: text('refresh_token'),
  access_token: text('access_token'),
  expires_at: integer('expires_at'),
  token_type: text('token_type'),
  scope: text('scope'),
  id_token: text('id_token'),
  session_state: text('session_state'),
})

export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionToken: varchar('session_token', { length: 512 }).notNull().unique(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires').notNull(),
})

export const verificationTokens = pgTable('verification_tokens', {
  identifier: varchar('identifier', { length: 255 }).notNull(),
  token: varchar('token', { length: 512 }).notNull().unique(),
  expires: timestamp('expires').notNull(),
})

// Relations
export const workspacesRelations = relations(workspaces, ({ many }) => ({
  members: many(workspaceMembers),
  apiKeys: many(apiKeys),
  rules: many(rateLimitRules),
  checks: many(rateLimitChecks),
  violations: many(violations),
}))

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(workspaceMembers),
}))

export const rateLimitRulesRelations = relations(rateLimitRules, ({ one, many }) => ({
  workspace: one(workspaces, { fields: [rateLimitRules.workspaceId], references: [workspaces.id] }),
  checks: many(rateLimitChecks),
  violations: many(violations),
}))
