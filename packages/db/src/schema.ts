import {
  pgTable,
  text,
  integer,
  real,
  timestamp,
  jsonb,
  primaryKey,
} from "drizzle-orm/pg-core";

export const technologies = pgTable("technologies", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  vendor: text("vendor").notNull(),
  description: text("description").notNull(),
  website: text("website"),
  github: text("github"),
  license: text("license"),
  payload: jsonb("payload").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
});

export const technologyCategories = pgTable(
  "technology_categories",
  {
    technologyId: text("technology_id").notNull(),
    categoryId: text("category_id").notNull(),
  },
  (table) => [primaryKey({ columns: [table.technologyId, table.categoryId] })],
);

export const technologyRelationships = pgTable("technology_relationships", {
  sourceId: text("source_id").notNull(),
  relationshipType: text("relationship_type").notNull(),
  targetId: text("target_id").notNull(),
  confidence: real("confidence").notNull(),
  source: text("source").notNull(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email"),
});

export const stackItems = pgTable("stack_items", {
  userId: text("user_id").notNull(),
  technologyId: text("technology_id").notNull(),
  status: text("status").notNull(),
  monthlyCostUsd: integer("monthly_cost_usd").notNull().default(0),
  notes: text("notes"),
});

export const subscriptions = pgTable("subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  technologyId: text("technology_id").notNull(),
  priceUsd: integer("price_usd").notNull(),
  cadence: text("cadence").notNull(),
  renewal: text("renewal"),
});

export const decisions = pgTable("decisions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  technologyId: text("technology_id").notNull(),
  recommendation: text("recommendation").notNull(),
  reasoning: jsonb("reasoning").notNull(),
  confidence: integer("confidence").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const watchRules = pgTable("watch_rules", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  technologyId: text("technology_id").notNull(),
  conditions: jsonb("conditions").notNull(),
});

export const analyses = pgTable("analyses", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  url: text("url").notNull(),
  status: text("status").notNull(),
  result: jsonb("result"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const evidenceSnapshots = pgTable("evidence_snapshots", {
  id: text("id").primaryKey(),
  technologyId: text("technology_id").notNull(),
  source: text("source").notNull(),
  payload: jsonb("payload").notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow(),
});

export const scoringWeights = pgTable("scoring_weights", {
  userId: text("user_id").primaryKey(),
  weights: jsonb("weights").notNull(),
});
