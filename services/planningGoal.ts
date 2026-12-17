import type { FitnessProfile } from './fitnessProfile';
import { FITNESS_GOALS, isPregnant, type FitnessGoal } from './nutritionModel';

/** Pendant une grossesse, pas d'objectif de perte de poids ni de prise de muscle : repas équilibrés. */
export function planningGoalsFor(profile: Pick<FitnessProfile, 'maternalStatus'>): FitnessGoal[] {
  return isPregnant(profile.maternalStatus) ? FITNESS_GOALS.filter(goal => goal !== 'lose_weight' && goal !== 'gain_muscle') : [...FITNESS_GOALS];
}

export function allowedPlanningGoal(profile: Pick<FitnessProfile, 'maternalStatus'>, goal: FitnessGoal): FitnessGoal {
  return planningGoalsFor(profile).includes(goal) ? goal : 'balanced';
}

/** A demo goal applies to this plan; it never rewrites the user's body profile. */
export function profileForPlanningGoal(profile: FitnessProfile, value?: unknown): FitnessProfile {
  const requested = FITNESS_GOALS.includes(value as FitnessGoal) ? value as FitnessGoal : profile.goal;
  const goal = allowedPlanningGoal(profile, requested);
  if (goal === profile.goal) return profile;
  const direction = goal === 'gain_muscle' ? 1 : goal === 'lose_weight' ? -1 : 0;
  const anchor = profile.nutritionWeightKg ?? profile.currentWeightKg;
  const compatibleTarget = direction !== 0 && profile.targetWeightKg !== undefined
    && (profile.targetWeightKg - anchor) * direction > 0;
  return {
    ...profile, goal,
    // Do not reuse an opposing weight target or invent a new target/deadline.
    targetWeightKg: compatibleTarget ? profile.targetWeightKg : undefined,
    targetChangeKg: 0, durationWeeks: 0, dailyCalorieAdjustment: 0,
  };
}
