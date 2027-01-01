import { describe, expect, it } from "vitest";
import {
  describePap,
  invalidMeasures,
  papFromSpecs,
  pickFitBall,
  specsFromRow,
  specsToColumns,
} from "./bowlerSpecs";

const twoHanded = {
  no_thumb: true,
  pap_over: "6",
  pap_up: "-3/8",
  finger_size: "3/4",
  finger_size_2: "45/64",
  finger_pitch_forward: "-3/4",
};

describe("bowler specs", () => {
  it("round-trips typed fractions through the saved columns", () => {
    expect(specsFromRow(specsToColumns(twoHanded))).toEqual(twoHanded);
  });

  it("drops span and thumb values for no-thumb bowlers", () => {
    const row = specsToColumns({
      ...twoHanded,
      span: "4 1/4",
      thumb_size: "51/64",
      thumb_pitch_forward: "1/8",
    });
    expect(row.span).toBeNull();
    expect(row.thumb_size).toBeNull();
    expect(row.thumb_pitch_forward).toBeNull();
  });

  it("keeps a zero pitch", () => {
    const row = specsToColumns({ no_thumb: false, thumb_pitch_lateral: "0" });
    expect(row.thumb_pitch_lateral).toBe(0);
    expect(specsFromRow(row).thumb_pitch_lateral).toBe("0");
  });

  it("flags text that isn't a measurement", () => {
    expect(invalidMeasures({ no_thumb: false, pap_over: "six" })).toEqual([
      "pap_over",
    ]);
    expect(invalidMeasures({ no_thumb: true, span: "x" })).toEqual([]);
    expect(invalidMeasures(twoHanded)).toEqual([]);
  });

  it("reads the PAP, with a blank up meaning zero", () => {
    expect(papFromSpecs(twoHanded)).toEqual({ over: 6, up: -0.375 });
    expect(papFromSpecs({ pap_over: "5" })).toEqual({ over: 5, up: 0 });
    expect(papFromSpecs({ pap_up: "1/2" })).toBeUndefined();
  });

  it("picks a real fit over a newer ball with a default PAP", () => {
    const fromLayout = { pap_over: 4.5, pap_up: 0, finger_size: null };
    const papOnly = { pap_over: 5.25, pap_up: 0.5, finger_size: null };
    const drilled = { pap_over: 4.5, pap_up: 0, finger_size: "3/4" };
    expect(pickFitBall([fromLayout, papOnly, drilled])).toBe(drilled);
    expect(pickFitBall([fromLayout, papOnly])).toBe(papOnly);
    expect(pickFitBall([fromLayout])).toBeUndefined();
  });

  it("describes the PAP in words", () => {
    expect(describePap({ over: 6, up: -0.375 })).toBe('6" over, 3/8" down');
    expect(describePap({ over: 4.5, up: 0.5 })).toBe('4 1/2" over, 1/2" up');
    expect(describePap({ over: 5, up: 0 })).toBe('5" over');
  });
});
