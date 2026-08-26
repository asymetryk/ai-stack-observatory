export const RECOMMENDATIONS = [
  "USE",
  "EVALUATE",
  "WATCH",
  "IGNORE",
  "REPLACE",
  "RETIRE",
] as const;

export type Recommendation = (typeof RECOMMENDATIONS)[number];

export const STACK_STATUSES = [
  "Active",
  "Testing",
  "Evaluating",
  "Watching",
  "Rejected",
  "Replaced",
  "Retired",
  "Cancelled",
] as const;

export type StackStatus = (typeof STACK_STATUSES)[number];

export const RELATIONSHIP_TYPES = [
  "uses",
  "depends_on",
  "integrates_with",
  "competes_with",
  "replaces",
  "extends",
  "supports",
  "exposes",
  "requires",
  "routes_to",
  "stores_memory_in",
  "provides_model_for",
] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export type CategoryId =
  | "model"
  | "model-access"
  | "coding-harness"
  | "agent-harness"
  | "memory"
  | "context-optimization"
  | "protocol"
  | "mcp-server"
  | "skill"
  | "cli"
  | "observability"
  | "communication"
  | "sandbox"
  | "security"
  | "orchestration"
  | "tracker"
  | "secrets"
  | "host"
  | "knowledge"
  | "voice";

export type CapabilityId =
  | "coding-agent"
  | "mcp"
  | "local-models"
  | "background-agents"
  | "cli"
  | "ide"
  | "multi-model"
  | "memory"
  | "a2a"
  | "api";

export type CapabilitySupport = "yes" | "no" | "partial";

export interface Technology {
  id: string;
  name: string;
  vendor: string;
  description: string;
  website?: string;
  github?: string;
  license?: string;
  categories: CategoryId[];
  capabilities: Partial<Record<CapabilityId, CapabilitySupport>>;
  openSource: boolean;
  deployment: "local" | "cloud" | "hybrid";
  stars?: number;
  lastUpdated?: string;
  monthlyCostUsd?: number;
  health: {
    momentum: "low" | "medium" | "high";
    maturity: "nascent" | "early-growth" | "mature";
    switchingCost: "low" | "medium" | "high";
    adoption: "rising" | "stable" | "falling";
  };
}

export interface Relationship {
  sourceId: string;
  type: RelationshipType;
  targetId: string;
  confidence: number;
  source: string;
}

export type StackLane =
  | "models"
  | "access"
  | "coding"
  | "agents"
  | "memory"
  | "collab"
  | "ops"
  | "platform"
  | "toolchain";

export interface StackItem {
  technologyId: string;
  status: StackStatus;
  monthlyCostUsd: number;
  notes?: string;
  decision: string;
  lane: StackLane;
  replacedBy?: string;
  decided?: string;
  source?: string;
}

export interface Subscription {
  id: string;
  technologyId: string;
  priceUsd: number;
  cadence: "monthly" | "annual";
  renewal?: string;
  seats?: number;
}

export interface ScoreWeights {
  capabilityDelta: number;
  projectHealth: number;
  stackCompatibility: number;
  costBenefit: number;
  adoptionMaturity: number;
  switchingCost: number;
  redundancy: number;
}

export const DEFAULT_WEIGHTS: ScoreWeights = {
  capabilityDelta: 0.3,
  projectHealth: 0.2,
  stackCompatibility: 0.2,
  costBenefit: 0.1,
  adoptionMaturity: 0.1,
  switchingCost: 0.1,
  redundancy: 0.2,
};

export type AnalysisSource = "fixture" | "catalog" | "llm" | "github";
export type AnalysisRelationship =
  | "substitute"
  | "related"
  | "unrelated"
  | "already-have"
  | "unknown";

export interface RecommendationCard {
  technologyId: string;
  recommendation: Recommendation;
  overlapPct: number;
  closestStackTechnologyId: string | null;
  relatedStackTechnologyId: string | null;
  relationship: AnalysisRelationship;
  uniqueCapabilities: string[];
  advantages: string[];
  disadvantages: string[];
  switchingCost: "low" | "medium" | "high";
  momentum: "low" | "medium" | "high";
  why: string[];
  reevaluateIf: string[];
  confidence: number;
  opportunityScore: number;
  rationale: string;
  summary: string;
  jobToBeDone: string;
  analysisSource: AnalysisSource;
}

export interface AnalysisRecord {
  id: string;
  url: string;
  technologyId: string;
  status: "complete" | "running" | "failed";
  recommendation: Recommendation;
  createdAt: string;
}

export interface CopilotMessage {
  role: "user" | "assistant";
  content: string;
}

export const MCP_TOOLS = [
  "search_technology",
  "get_stack",
  "compare_tools",
  "analyze_repository",
  "find_alternatives",
  "get_recommendation",
  "get_subscription_cost",
  "get_watchlist",
] as const;

export type McpToolName = (typeof MCP_TOOLS)[number];

export const MCP_TOOL_SPECS: { name: McpToolName; description: string }[] = [
  { name: "search_technology", description: "Search the operator catalog by name, id, or category." },
  { name: "get_stack", description: "Return the operator stack overlay (status, lane, decision notes)." },
  { name: "compare_tools", description: "Compare catalog entries by id (comma-separated or array)." },
  { name: "analyze_repository", description: "Score a GitHub URL against the operator stack (USE/EVALUATE/WATCH/IGNORE/REPLACE/RETIRE)." },
  { name: "find_alternatives", description: "Find catalog alternatives in the same categories as a technology id." },
  { name: "get_recommendation", description: "Return the stored recommendation card for a technology id." },
  { name: "get_subscription_cost", description: "Return listed monthly subscription spend and line items." },
  { name: "get_watchlist", description: "Return stack items currently marked Watching." },
];
