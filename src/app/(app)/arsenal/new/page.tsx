"use client";

import { useEffect, useState } from "react";
import { parseMeasure } from "@/lib/flightAnalysis";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import { useToast } from "@/components/Toast";
import BackButton from "@/components/BackButton";
import DrillingSpecsForm, {
  type BallDraft,
} from "@/components/arsenal/DrillingSpecsForm";
import { loadMySpecs } from "@/lib/bowlerSpecs";
import { BowlingSpinner } from "@/components/Skeleton";

const EMPTY_DRAFT: BallDraft = { no_thumb: false };

function toNumber(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const n = parseMeasure(value);
  return Number.isFinite(n) ? n : null;
}

function toText(value: string | undefined): string | null {
  const t = value?.trim();
  return t ? t : null;
}

export default function NewBallPage() {
  const supabase = createClient();
  const router = useRouter();
  const { toast } = useToast();
  const [draft, setDraft] = useState<BallDraft>(EMPTY_DRAFT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function prefill() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      const { specs } = await loadMySpecs(supabase, user.id);
      if (specs) setDraft(specs);
      setLoading(false);
    }
    prefill();
  }, [supabase, router]);

  async function save() {
    if (!draft.name?.trim()) {
      toast("Ball name is required", "error");
      return;
    }
    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: ball, error } = await supabase
      .from("balls")
      .insert({
        user_id: user.id,
        name: draft.name.trim().slice(0, 60),
        brand: toText(draft.brand),
        weight_lbs: toNumber(draft.weight_lbs),
        rg: toNumber(draft.rg),
        differential: toNumber(draft.differential),
        coverstock: toText(draft.coverstock),
        core_type: toText(draft.core_type),
        drilling_angle: toNumber(draft.drilling_angle),
        pin_to_pap: toNumber(draft.pin_to_pap),
        val_angle: toNumber(draft.val_angle),
        pin_buffer: toNumber(draft.pin_buffer),
        psa_to_pap: toNumber(draft.psa_to_pap),
        pap_over: toNumber(draft.pap_over),
        pap_up: toNumber(draft.pap_up),
        span: draft.no_thumb ? null : toNumber(draft.span),
        thumb_pitch_forward: draft.no_thumb
          ? null
          : toNumber(draft.thumb_pitch_forward),
        thumb_pitch_lateral: draft.no_thumb
          ? null
          : toNumber(draft.thumb_pitch_lateral),
        finger_pitch_forward: toNumber(draft.finger_pitch_forward),
        finger_pitch_lateral: toNumber(draft.finger_pitch_lateral),
        finger_pitch_forward_2: toNumber(draft.finger_pitch_forward_2),
        finger_pitch_lateral_2: toNumber(draft.finger_pitch_lateral_2),
        thumb_size: draft.no_thumb ? null : toText(draft.thumb_size),
        finger_size: toText(draft.finger_size),
        finger_size_2: toText(draft.finger_size_2),
        date_drilled: toText(draft.date_drilled),
        catalog_id: toText(draft.catalog_id),
        image_url: toText(draft.image_url),
        intermediate_diff: toNumber(draft.intermediate_diff),
        no_thumb: draft.no_thumb,
        notes: toText(draft.notes),
      })
      .select("id")
      .single();
    setSaving(false);
    if (error || !ball) {
      toast(
        `Couldn't save. ${error?.message ?? "Check the values and try again."}`,
        "error",
      );
      return;
    }
    toast("Ball added to your arsenal");
    router.push(`/arsenal/${ball.id}`);
  }

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <BowlingSpinner />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex items-center gap-3">
        <BackButton />
        <h1 className="text-xl font-extrabold text-text-primary">Add a ball</h1>
      </div>

      <DrillingSpecsForm draft={draft} onChange={setDraft} />

      <button
        onClick={save}
        disabled={saving}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue py-4 text-base font-semibold text-white inset-shadow-2xs inset-shadow-white/20 transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-60"
      >
        {saving ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            Saving
          </>
        ) : (
          "Add ball"
        )}
      </button>
    </div>
  );
}
