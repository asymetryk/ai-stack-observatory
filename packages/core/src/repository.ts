import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { CATALOG, STACK } from "./demo-store.js";
import { unknownFact, ObservatoryError, type CatalogEntry, type CatalogRevision, type ObservatoryRepository, type OperatorStackItem, type SavedDecision, type StackPlan } from "./catalog-types.js";

function defaultPath(): string {
  if (process.env.OBSERVATORY_DB_PATH) return resolve(process.env.OBSERVATORY_DB_PATH);
  let root = process.cwd();
  while (!existsSync(resolve(root, "pnpm-workspace.yaml")) && dirname(root) !== root) root = dirname(root);
  if (dirname(root) === root) throw new Error("Set OBSERVATORY_DB_PATH for the persistent Observatory catalog");
  return resolve(root, "data/observatory.sqlite");
}

function significant(entry: CatalogEntry): Record<string, unknown> {
  return {
    name: entry.name, description: entry.description, primaryCategory: entry.primaryCategory,
    secondaryCapabilities: entry.secondaryCapabilities, formFactors: entry.formFactors,
    purpose: entry.purpose, audience: entry.audience, license: entry.license,
    deployment: entry.deployment, operations: entry.operations, strengths: entry.strengths,
    limitations: entry.limitations, facts: entry.facts, assessmentStatus: entry.assessmentStatus,
  };
}

export function createRepository(path = defaultPath(), seed = true): ObservatoryRepository & { close(): void } {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS catalog (id TEXT PRIMARY KEY, repository_key TEXT UNIQUE, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS catalog_history (entry_id TEXT NOT NULL REFERENCES catalog(id), revision INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(entry_id, revision));
    CREATE TABLE IF NOT EXISTS operator_stack (technology_id TEXT PRIMARY KEY REFERENCES catalog(id), payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS operator_decisions (technology_id TEXT PRIMARY KEY REFERENCES catalog(id), payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS stack_plans (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS repository_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  const all = <T>(table: string): T[] => (db.prepare(`SELECT payload FROM ${table} ORDER BY rowid`).all() as Array<{ payload: string }>).map(row => JSON.parse(row.payload) as T);
  const one = <T>(table: string, key: string, id: string): T | undefined => {
    const row = db.prepare(`SELECT payload FROM ${table} WHERE ${key} = ?`).get(id) as { payload: string } | undefined;
    return row ? JSON.parse(row.payload) as T : undefined;
  };
  const transaction = <T>(action: () => T): T => {
    db.exec("BEGIN IMMEDIATE");
    try { const result = action(); db.exec("COMMIT"); return result; }
    catch (error) { db.exec("ROLLBACK"); throw error; }
  };
  const repository: ObservatoryRepository & { close(): void } = {
    listEntries: () => all<CatalogEntry>("catalog"),
    getEntry: id => one<CatalogEntry>("catalog", "id", id),
    findByRepository: key => one<CatalogEntry>("catalog", "repository_key", key.toLowerCase()),
    saveEntry: input => transaction(() => {
      const key = input.repositoryKey?.toLowerCase() ?? null;
      const previous = (key ? repository.findByRepository(key) : undefined) ?? repository.getEntry(input.id);
      const entry = { ...input, id: previous?.id ?? input.id, repositoryKey: key, revision: previous?.revision ?? 0 };
      const before = previous ? significant(previous) : {};
      const changes = Object.entries(significant(entry)).filter(([field, value]) => JSON.stringify(before[field]) !== JSON.stringify(value)).map(([field]) => field);
      if (!previous || changes.length) entry.revision += 1;
      db.prepare("INSERT INTO catalog(id, repository_key, payload) VALUES(?, ?, ?) ON CONFLICT(id) DO UPDATE SET repository_key=excluded.repository_key, payload=excluded.payload").run(entry.id, key, JSON.stringify(entry));
      if (!previous || changes.length) {
        const revision: CatalogRevision = { entryId: entry.id, revision: entry.revision, checkedAt: entry.checkedAt, changes, entry };
        db.prepare("INSERT INTO catalog_history(entry_id, revision, payload) VALUES(?, ?, ?)").run(entry.id, entry.revision, JSON.stringify(revision));
      }
      return entry;
    }),
    getHistory: id => (db.prepare("SELECT payload FROM catalog_history WHERE entry_id = ? ORDER BY revision DESC").all(id) as Array<{ payload: string }>).map(row => JSON.parse(row.payload) as CatalogRevision),
    getStack: () => all<OperatorStackItem>("operator_stack"),
    saveStackItem: item => {
      if (!repository.getEntry(item.technologyId)) throw new ObservatoryError("not_found", "Unknown catalog entry", 404);
      db.prepare("INSERT INTO operator_stack(technology_id, payload) VALUES(?, ?) ON CONFLICT(technology_id) DO UPDATE SET payload=excluded.payload").run(item.technologyId, JSON.stringify(item));
      return item;
    },
    getDecisions: () => all<SavedDecision>("operator_decisions"),
    saveDecision: decision => {
      if (!repository.getEntry(decision.technologyId)) throw new ObservatoryError("not_found", "Unknown catalog entry", 404);
      db.prepare("INSERT INTO operator_decisions(technology_id, payload) VALUES(?, ?) ON CONFLICT(technology_id) DO UPDATE SET payload=excluded.payload").run(decision.technologyId, JSON.stringify(decision));
      return decision;
    },
    savePlan: plan => {
      db.prepare("INSERT INTO stack_plans(id, payload) VALUES(?, ?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload").run(plan.id, JSON.stringify(plan));
      return plan;
    },
    getPlans: () => all<StackPlan>("stack_plans"),
    close: () => db.close(),
  };
  if (seed) transaction(() => {
    if (db.prepare("SELECT value FROM repository_meta WHERE key='operator-overlay-v1'").get()) return;
    for (const tech of CATALOG) {
      const entry: CatalogEntry = {
        id: tech.id, repositoryKey: tech.github?.match(/^https:\/\/github\.com\/([^/]+\/[^/#?]+)/i)?.[1]?.replace(/\.git$/, "").toLowerCase() ?? null,
        github: tech.github ?? null, name: tech.name, description: tech.description,
        primaryCategory: tech.categories[0] ?? null, secondaryCapabilities: tech.categories.slice(1), formFactors: [],
        purpose: { value: tech.description, kind: "inference", sourceIds: [], explanation: "Imported operator catalog; primary documentation has not yet been checked" },
        audience: unknownFact(), license: unknownFact(), deployment: unknownFact(), operations: unknownFact(),
        strengths: [], limitations: [], facts: {}, sources: [], checkedAt: null,
        assessmentStatus: "legacy-unverified", revision: 0,
      };
      db.prepare("INSERT OR IGNORE INTO catalog(id, repository_key, payload) VALUES(?, ?, ?)").run(entry.id, entry.repositoryKey, JSON.stringify(entry));
    }
    for (const item of STACK) {
      if (!repository.getEntry(item.technologyId)) continue;
      const stored: OperatorStackItem = { ...item, usage: ["Active", "Testing"].includes(item.status) ? "current" : ["Replaced", "Retired", "Cancelled"].includes(item.status) ? "previous" : "considering", preference: "", updatedAt: item.decided ?? "" };
      repository.saveStackItem(stored);
    }
    db.prepare("INSERT INTO repository_meta(key, value) VALUES('operator-overlay-v1', '1')").run();
  });
  if (seed) transaction(() => {
    if (db.prepare("SELECT value FROM repository_meta WHERE key='wp747-explicit-preference'").get()) return;
    const existing = repository.listEntries().find(entry => entry.name.toLowerCase() === "cmux");
    const id = existing?.id ?? "cmux";
    if (!existing) {
      const entry: CatalogEntry = {
        id, repositoryKey: null, github: null, name: "cmux",
        description: "Operator-reported tool; primary repository documentation has not yet been checked.",
        primaryCategory: null, secondaryCapabilities: [], formFactors: [],
        purpose: unknownFact(), audience: unknownFact(), license: unknownFact(),
        deployment: unknownFact(), operations: unknownFact(), strengths: [], limitations: [], facts: {},
        sources: [], checkedAt: null, assessmentStatus: "legacy-unverified", revision: 0,
      };
      db.prepare("INSERT INTO catalog(id, repository_key, payload) VALUES(?, NULL, ?)").run(id, JSON.stringify(entry));
    }
    if (!repository.getStack().some(item => item.technologyId === id)) {
      repository.saveStackItem({
        technologyId: id, status: "Active", usage: "current", lane: "toolchain",
        monthlyCostUsd: null, notes: "Howard uses cmux, formerly Ribari, and prefers cmux. This is personal preference, not a universal ranking. Cost has not been verified.",
        preference: "Howard prefers cmux", decision: "Keep current preferred tool; assess alternatives against the actual job and workflow.",
        source: "Howard, WP747 build request: https://openproject.tail21f530.ts.net/work_packages/747",
        updatedAt: "2026-09-08",
      });
    }
    db.prepare("INSERT INTO repository_meta(key, value) VALUES('wp747-explicit-preference', '1')").run();
  });
  return repository;
}

let shared: ObservatoryRepository | undefined;
export function getRepository(): ObservatoryRepository {
  return shared ??= createRepository();
}
