import type { SupabaseClient } from "@supabase/supabase-js";
import type { Ball, BowlerSpecsRow, Database } from "@/lib/database.types";
import { formatMeasure, parseMeasure } from "./flightAnalysis";
import { TWO_HANDED_PAP } from "./layoutEngine";
import type { Handedness, PapPosition } from "@/lib/layoutGeometry";

const DEFAULT_PAPS: PapPosition[] = [{ over: 4.5, up: 0 }, TWO_HANDED_PAP];

const MEASURE_FIELDS = [
  "pap_over",
  "pap_up",
  "span",
  "finger_pitch_forward",
  "finger_pitch_lateral",
  "finger_pitch_forward_2",
  "finger_pitch_lateral_2",
  "thumb_pitch_forward",
  "thumb_pitch_lateral",
] as const;
const SIZE_FIELDS = ["finger_size", "finger_size_2", "thumb_size"] as const;
const THUMB_FIELDS = [
  "span",
  "thumb_size",
  "thumb_pitch_forward",
  "thumb_pitch_lateral",
] as const;

type MeasureField = (typeof MEASURE_FIELDS)[number];
type SizeField = (typeof SIZE_FIELDS)[number];
export type SpecField = MeasureField | SizeField;

// Values as typed in the form: "3 3/8", "45/64"
export type SpecsDraft = Partial<Record<SpecField, string>> & {
  no_thumb: boolean;
};

export interface MySpecs {
  specs: SpecsDraft | null;
  hand: Handedness | null;
  // false when the values were guessed from an earlier ball
  saved: boolean;
  // the saved specs couldn't be read, so they may exist
  failed: boolean;
}

export function specsFromRow(
  row: Pick<Ball, SpecField | "no_thumb">,
): SpecsDraft {
  const draft: SpecsDraft = { no_thumb: row.no_thumb };
  for (const key of MEASURE_FIELDS) {
    const value = row[key];
    if (value !== null) draft[key] = formatMeasure(Number(value));
  }
  for (const key of SIZE_FIELDS) {
    const value = row[key];
    if (value) draft[key] = value;
  }
  return draft;
}

export function specsToColumns(draft: SpecsDraft) {
  const skip = (key: SpecField) =>
    draft.no_thumb && (THUMB_FIELDS as readonly string[]).includes(key);
  const measures = Object.fromEntries(
    MEASURE_FIELDS.map((key) => {
      const value = parseMeasure(draft[key] ?? "");
      return [key, skip(key) || !Number.isFinite(value) ? null : value];
    }),
  ) as Record<MeasureField, number | null>;
  const sizes = Object.fromEntries(
    SIZE_FIELDS.map((key) => [
      key,
      skip(key) ? null : draft[key]?.trim() || null,
    ]),
  ) as Record<SizeField, string | null>;
  return { ...measures, ...sizes, no_thumb: draft.no_thumb };
}

// Fields with text that isn't a measurement, which would otherwise save blank.
export function invalidMeasures(draft: SpecsDraft): MeasureField[] {
  return MEASURE_FIELDS.filter((key) => {
    if (draft.no_thumb && (THUMB_FIELDS as readonly string[]).includes(key))
      return false;
    const text = draft[key]?.trim();
    return !!text && !Number.isFinite(parseMeasure(text));
  });
}

export function papFromSpecs(
  draft: Pick<SpecsDraft, "pap_over" | "pap_up">,
): PapPosition | undefined {
  const over = parseMeasure(draft.pap_over ?? "");
  const up = parseMeasure(draft.pap_up ?? "");
  if (!Number.isFinite(over)) return undefined;
  return { over, up: Number.isFinite(up) ? up : 0 };
}

export function describePap({ over, up }: PapPosition): string {
  const across = `${formatMeasure(over)}" over`;
  if (up === 0) return across;
  return `${across}, ${formatMeasure(Math.abs(up))}" ${up > 0 ? "up" : "down"}`;
}

// Balls saved from a layout can carry a default PAP the bowler never entered,
// so a ball with finger sizes is trusted first and default PAPs are skipped.
export function pickFitBall<
  T extends Pick<Ball, "pap_over" | "pap_up" | "finger_size">,
>(newestFirst: T[]): T | undefined {
  const withPap = newestFirst.filter((ball) => ball.pap_over !== null);
  return (
    withPap.find((ball) => ball.finger_size) ??
    withPap.find(
      (ball) =>
        !DEFAULT_PAPS.some(
          (pap) =>
            pap.over === Number(ball.pap_over) &&
            pap.up === Number(ball.pap_up),
        ),
    )
  );
}

export async function loadMySpecs(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<MySpecs> {
  const { data: row, error } = await supabase
    .from("bowler_specs")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (row)
    return {
      specs: specsFromRow(row),
      hand: row.hand === "left" ? "left" : "right",
      saved: true,
      failed: false,
    };

  const { data: balls } = await supabase
    .from("balls")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  const ball = pickFitBall(balls ?? []);
  return {
    specs: ball ? specsFromRow(ball) : null,
    hand: null,
    saved: false,
    failed: error !== null,
  };
}

export async function saveMySpecs(
  supabase: SupabaseClient<Database>,
  userId: string,
  specs: SpecsDraft,
  hand: Handedness,
) {
  const row: BowlerSpecsRow = {
    user_id: userId,
    hand,
    ...specsToColumns(specs),
    updated_at: new Date().toISOString(),
  };
  return supabase.from("bowler_specs").upsert(row);
}
