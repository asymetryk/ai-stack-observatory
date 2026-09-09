import type { CategoryId, Recommendation, StackItem } from "./types.js";

export type EvidenceKind = "documented" | "measured" | "inference" | "unknown";
export interface EvidenceFact {
  value: string | null;
  kind: EvidenceKind;
  /** Local within an entry; cross-entry relationships use `${entryId}#${sourceId}`. */
  sourceIds: string[];
  explanation?: string;
}
export interface CatalogSource {
  id: string;
  url: string;
  title: string;
  checkedAt: string;
  excerpt: string;
  status: "available" | "unavailable";
  error?: string;
}
export interface CatalogEntry {
  id: string;
  repositoryKey: string | null;
  github: string | null;
  name: string;
  description: string;
  primaryCategory: CategoryId | null;
  secondaryCapabilities: string[];
  formFactors: string[];
  purpose: EvidenceFact;
  audience: EvidenceFact;
  license: EvidenceFact;
  deployment: EvidenceFact;
  operations: EvidenceFact;
  strengths: EvidenceFact[];
  limitations: EvidenceFact[];
  facts: Record<string, EvidenceFact>;
  sources: CatalogSource[];
  checkedAt: string | null;
  assessmentStatus: "assessed" | "metadata-only" | "legacy-unverified";
  assessmentError?: string;
  revision: number;
}
export interface CatalogRevision {
  entryId: string;
  revision: number;
  checkedAt: string | null;
  changes: string[];
  entry: CatalogEntry;
}
export type CatalogRelationshipKind = "substitute" | "complement" | "dependency" | "related";
export interface CatalogRelationship {
  fromId: string;
  toId: string;
  kind: CatalogRelationshipKind;
  rationale: EvidenceFact;
}
export interface OperatorStackItem extends Omit<StackItem, "monthlyCostUsd"> {
  monthlyCostUsd: number | null;
  usage: "current" | "previous" | "considering";
  preference: string;
  updatedAt: string;
}
export interface SavedDecision {
  technologyId: string;
  recommendation: Recommendation;
  rationale: string;
  revisitWhen: string[];
  basedOnRevision: number;
  updatedAt: string;
}
export interface WatchlistEntry {
  technologyId: string;
  entry: CatalogEntry;
  stackItem: OperatorStackItem | null;
  savedDecision: SavedDecision | null;
  currentRevision: number;
  needsReevaluation: boolean;
  changesSinceDecision: CatalogRevision[];
}
export interface StackAdvice {
  technologyId: string;
  recommendation: Recommendation;
  rationale: string;
  revisitWhen: string[];
  relationships: CatalogRelationship[];
  unknowns: string[];
  basedOnRevision: number;
  generatedAt: string;
}
export interface ComparisonResult {
  entries: CatalogEntry[];
  criteria: Array<{ key: string; label: string; values: Record<string, EvidenceFact> }>;
  relationships: CatalogRelationship[];
  caveats: string[];
}
export interface AlternativeResult {
  entry: CatalogEntry;
  relationship: CatalogRelationship;
}
export interface StackPlanRequest {
  goal: string;
  constraints: string[];
}
export interface StackPlan {
  id: string;
  goal: string;
  constraints: string[];
  components: Array<{ technologyId: string; required: boolean; role: string; reason: string; alternativeIds: string[] }>;
  connections: CatalogRelationship[];
  unresolvedChoices: string[];
  generatedAt: string;
}
export interface ObservatoryRepository {
  listEntries(): CatalogEntry[];
  getEntry(id: string): CatalogEntry | undefined;
  findByRepository(repositoryKey: string): CatalogEntry | undefined;
  saveEntry(entry: CatalogEntry): CatalogEntry;
  getHistory(id: string): CatalogRevision[];
  getStack(): OperatorStackItem[];
  saveStackItem(item: OperatorStackItem): OperatorStackItem;
  getDecisions(): SavedDecision[];
  saveDecision(decision: SavedDecision): SavedDecision;
  savePlan(plan: StackPlan): StackPlan;
  getPlans(): StackPlan[];
}
export class ObservatoryError extends Error {
  constructor(public readonly code: string, message: string, public readonly status: number = 400) {
    super(message);
    this.name = "ObservatoryError";
  }
}
export const unknownFact = (explanation = "Not established by checked sources"): EvidenceFact => ({
  value: null, kind: "unknown", sourceIds: [], explanation,
});
