// A generation grants one reveal. Opening an existing plan never grants another.
// Regenerating keeps the plan id, so its version tells the new week from the old one.
const pending = new Map<string, string | undefined>();
export function markPlanningReveal(planId: string, updatedAt?: string) {
  if (planId) pending.set(planId, updatedAt);
}
/** True while the copy on screen predates the week that was just generated. */
export function isReplacedPlanning(planId: string, updatedAt?: string): boolean {
  const generated = Date.parse(pending.get(planId) || '');
  return Date.parse(updatedAt || '') < generated;
}
export function consumePlanningReveal(planId: string, updatedAt?: string): boolean {
  return !isReplacedPlanning(planId, updatedAt) && pending.delete(planId);
}
