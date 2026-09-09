import { describeRelationship } from "./comparisons.js";
import { getRepository } from "./repository.js";
import { ObservatoryError, type StackAdvice, type WatchlistEntry } from "./catalog-types.js";
import type { Recommendation } from "./types.js";

export async function getStackAdvice(id: string): Promise<StackAdvice> {
  const repository = getRepository();
  const entry = repository.getEntry(id);
  if (!entry) throw new ObservatoryError("not_found", `Unknown catalog entry: ${id}`, 404);
  const stack = repository.getStack();
  const item = stack.find(candidate => candidate.technologyId === id);
  const saved = repository.getDecisions().find(decision => decision.technologyId === id);
  const relationships = stack.filter(candidate => candidate.usage === "current" && candidate.technologyId !== id)
    .flatMap(candidate => {
      const other = repository.getEntry(candidate.technologyId);
      if (!other) return [];
      const forward = describeRelationship(entry, other);
      const reverse = describeRelationship(other, entry);
      const relationship = reverse.kind === "dependency" && forward.kind !== "dependency" ? reverse : forward;
      return relationship.rationale.kind === "unknown" ? [] : [relationship];
    });
  const unknowns: string[] = [];
  for (const [label, fact] of [["purpose", entry.purpose], ["audience", entry.audience], ["license", entry.license], ["deployment", entry.deployment], ["operations", entry.operations]] as const) {
    if (fact.kind === "unknown" || fact.value === null) unknowns.push(`${label}: ${fact.explanation ?? "not established by checked sources"}`);
  }
  if (entry.assessmentStatus !== "assessed") unknowns.push(`Primary-document assessment is ${entry.assessmentStatus}.`);
  if (entry.assessmentError) unknowns.push(entry.assessmentError);
  if (!item) unknowns.push("No operator usage or preference is recorded for this entry; it is not assumed installed.");
  if (item?.monthlyCostUsd === null) unknowns.push("The operator's monthly cost is unknown, not zero.");

  let recommendation: Recommendation;
  const reasons: string[] = [];
  const revisitWhen = [
    "The repository's documented capabilities, license, compatibility or operational requirements change.",
    "Your goal, constraints, usage or recorded preferences change.",
  ];
  if (saved) {
    recommendation = saved.recommendation;
    reasons.push(`Saved operator decision: ${saved.rationale}`);
    revisitWhen.unshift(...saved.revisitWhen);
    if (saved.basedOnRevision !== entry.revision) {
      reasons.push(`This decision was made against revision ${saved.basedOnRevision}; the catalog is now revision ${entry.revision}. Reevaluate it rather than treating it as a fresh assessment.`);
      revisitWhen.unshift("Review the meaningful catalog changes since the saved decision revision.");
    }
  } else if (item) {
    if (item.usage === "previous") {
      recommendation = item.status === "Replaced" ? "REPLACE" : item.status === "Retired" ? "RETIRE" : "IGNORE";
      reasons.push(`${entry.name} is recorded as previously used (${item.status}), not currently installed. This preserves the operator's history; it is not a general quality judgment.`);
    } else if (item.usage === "current") {
      recommendation = item.status === "Testing" ? "EVALUATE" : "USE";
      reasons.push(`${entry.name} is recorded as currently used (${item.status}). ${recommendation === "USE" ? "Continue the recorded use unless the evidence or your requirements change." : "Complete the current evaluation before making an adoption decision."}`);
    } else {
      recommendation = item.status === "Rejected" ? "IGNORE" : item.status === "Watching" ? "WATCH" : "EVALUATE";
      reasons.push(`${entry.name} is recorded as considering (${item.status}), not currently installed. ${recommendation === "WATCH" ? "Retain it on the watchlist until its revisit conditions are met." : "Preserve that operator disposition until new evidence or requirements justify a change."}`);
    }
  } else {
    recommendation = entry.assessmentStatus === "assessed" ? "EVALUATE" : "WATCH";
    const substitutes = relationships.filter(relationship => relationship.kind === "substitute");
    reasons.push(substitutes.length
      ? `Potential same-job overlap with current tools: ${substitutes.map(relationship => relationship.toId).join(", ")}. Evaluate a concrete unmet need and migration compatibility before adding or replacing anything.`
      : entry.assessmentStatus === "assessed"
        ? "There is no recorded operator decision. Evaluate the documented job against an explicit need; absence from My Stack is not an instruction to install it."
        : "Wait for a primary-document assessment before an adoption decision. Missing evidence is not proof of missing support.");
  }
  if (item?.decision) reasons.push(`Operator notes: ${item.decision}`);
  if (item?.notes) reasons.push(item.notes);
  if (item?.preference) reasons.push(`Personal preference, not a universal ranking: ${item.preference}`);
  if (item?.replacedBy) {
    const replacement = repository.getEntry(item.replacedBy);
    reasons.push(`Recorded replacement: ${replacement?.name ?? item.replacedBy}.`);
  }
  if (unknowns.length) revisitWhen.push("Resolve the listed unknowns that would affect the decision before adopting or migrating.");
  return {
    technologyId: id, recommendation, rationale: reasons.join(" "),
    revisitWhen: [...new Set(revisitWhen)], relationships, unknowns,
    basedOnRevision: entry.revision, generatedAt: new Date().toISOString(),
  };
}

export function getWatchlist(): WatchlistEntry[] {
  const repository = getRepository();
  const stack = repository.getStack();
  const decisions = new Map(repository.getDecisions().map(decision => [decision.technologyId, decision]));
  const ids = new Set([
    ...stack.filter(item => ["Watching", "Evaluating"].includes(item.status)).map(item => item.technologyId),
    ...[...decisions.values()].filter(decision => ["WATCH", "EVALUATE"].includes(decision.recommendation)).map(decision => decision.technologyId),
  ]);
  return [...ids].flatMap(technologyId => {
    const savedDecision = decisions.get(technologyId) ?? null;
    if (savedDecision && !["WATCH", "EVALUATE"].includes(savedDecision.recommendation)) return [];
    const entry = repository.getEntry(technologyId);
    if (!entry) return [];
    return [{
      technologyId, entry, stackItem: stack.find(item => item.technologyId === technologyId) ?? null,
      savedDecision, currentRevision: entry.revision,
      needsReevaluation: savedDecision !== null && savedDecision.basedOnRevision !== entry.revision,
      changesSinceDecision: savedDecision ? repository.getHistory(technologyId).filter(revision => revision.revision > savedDecision.basedOnRevision) : [],
    }];
  });
}
