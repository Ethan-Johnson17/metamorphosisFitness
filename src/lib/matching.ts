import { GOALS, labelFor, type Experience, type Goal } from "./intake";

export type MatchableTrainer = {
  trainer_id: string;
  display_name: string;
  specialties: string[];
  member_count: number;
};

export type MatchProfile = {
  goals: readonly Goal[];
  experience: Experience;
  hasInjuries: boolean;
};

export type TrainerMatch<T extends MatchableTrainer = MatchableTrainer> = {
  trainer: T;
  score: number;
  /** Short, member-facing reasons, e.g. "Specializes in building muscle". */
  reasons: string[];
};

const POINTS = { goal: 3, experience: 2, injury: 2 } as const;

const GOAL_PHRASES: Record<Goal, string> = {
  "build-muscle": "building muscle",
  "lose-fat": "fat loss",
  "get-stronger": "strength",
  mobility: "mobility",
  endurance: "endurance",
};

function joinPhrases(parts: string[]) {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/**
 * Ranks trainers for a member's intake, best match first.
 *
 * Score: +3 per shared goal, +2 when the trainer works with the member's
 * experience level (beginners or advanced), +2 for injury recovery when the
 * member reports an injury. Ties go to the trainer with fewer members, then
 * alphabetically, so the result is stable.
 */
export function rankTrainers<T extends MatchableTrainer>(
  profile: MatchProfile,
  trainers: readonly T[],
): TrainerMatch<T>[] {
  return trainers
    .map((trainer) => {
      const specialties = new Set(trainer.specialties.map((s) => s.toLowerCase()));
      let score = 0;
      const reasons: string[] = [];

      const sharedGoals = profile.goals.filter((g) => specialties.has(g));
      score += sharedGoals.length * POINTS.goal;
      if (sharedGoals.length > 0) {
        reasons.push(`Specializes in ${joinPhrases(sharedGoals.map((g) => GOAL_PHRASES[g] ?? labelFor(GOALS, g)))}`);
      }

      if (profile.experience === "beginner" && specialties.has("beginners")) {
        score += POINTS.experience;
        reasons.push("Works with beginners");
      } else if (profile.experience === "advanced" && specialties.has("advanced")) {
        score += POINTS.experience;
        reasons.push("Coaches advanced lifters");
      }

      if (profile.hasInjuries && specialties.has("injury-recovery")) {
        score += POINTS.injury;
        reasons.push("Experienced with training around injuries");
      }

      return { trainer, score, reasons };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.trainer.member_count - b.trainer.member_count ||
        a.trainer.display_name.localeCompare(b.trainer.display_name),
    );
}
