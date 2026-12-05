import { describe, expect, it } from "vitest";

import { rankTrainers, type MatchableTrainer } from "./matching";

const strength: MatchableTrainer = {
  trainer_id: "a",
  display_name: "Alex",
  specialties: ["build-muscle", "get-stronger", "advanced"],
  member_count: 10,
};
const wellness: MatchableTrainer = {
  trainer_id: "b",
  display_name: "Blair",
  specialties: ["lose-fat", "mobility", "beginners", "injury-recovery"],
  member_count: 10,
};

describe("rankTrainers", () => {
  it("prefers the trainer who shares the member's goals", () => {
    const [best] = rankTrainers(
      { goals: ["build-muscle", "get-stronger"], experience: "intermediate", hasInjuries: false },
      [wellness, strength],
    );
    expect(best.trainer.trainer_id).toBe("a");
    expect(best.score).toBe(6);
    expect(best.reasons).toEqual(["Specializes in building muscle and strength"]);
  });

  it("weighs experience level and injuries", () => {
    const ranked = rankTrainers(
      { goals: ["build-muscle"], experience: "beginner", hasInjuries: true },
      [strength, wellness],
    );
    // Alex: 3 (goal). Blair: 2 (beginners) + 2 (injury) = 4.
    expect(ranked.map((m) => [m.trainer.trainer_id, m.score])).toEqual([
      ["b", 4],
      ["a", 3],
    ]);
    expect(ranked[0].reasons).toEqual([
      "Works with beginners",
      "Experienced with training around injuries",
    ]);
  });

  it("breaks ties by fewer members, then by name", () => {
    const busy = { ...wellness, trainer_id: "c", display_name: "Casey", specialties: [], member_count: 20 };
    const quiet = { ...wellness, trainer_id: "d", display_name: "Drew", specialties: [], member_count: 2 };
    const same = { ...quiet, trainer_id: "e", display_name: "Avery" };
    const ranked = rankTrainers({ goals: ["endurance"], experience: "intermediate", hasInjuries: false }, [
      busy,
      quiet,
      same,
    ]);
    expect(ranked.map((m) => m.trainer.trainer_id)).toEqual(["e", "d", "c"]);
  });

  it("returns an empty list when no trainers are available", () => {
    expect(rankTrainers({ goals: ["lose-fat"], experience: "beginner", hasInjuries: false }, [])).toEqual([]);
  });

  it("ignores specialty case", () => {
    const [best] = rankTrainers(
      { goals: ["mobility"], experience: "intermediate", hasInjuries: false },
      [{ ...strength, specialties: ["MOBILITY"] }],
    );
    expect(best.score).toBe(3);
  });
});
