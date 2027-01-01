"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import { useToast } from "@/components/Toast";
import { BowlingSpinner } from "@/components/Skeleton";
import ErrorCard from "@/components/ErrorCard";
import BackButton from "@/components/BackButton";
import FitFields from "@/components/arsenal/FitFields";
import {
  invalidMeasures,
  loadMySpecs,
  saveMySpecs,
  type SpecsDraft,
} from "@/lib/bowlerSpecs";
import type { Handedness } from "@/lib/layoutGeometry";
import { HAND_KEY } from "@/components/arsenal/AnalyzeForm";

const HANDS: [Handedness, string][] = [
  ["right", "Right"],
  ["left", "Left"],
];

export default function MySpecsPage() {
  const supabase = createClient();
  const router = useRouter();
  const { toast } = useToast();
  const [draft, setDraft] = useState<SpecsDraft>({ no_thumb: false });
  const [hand, setHand] = useState<Handedness>("right");
  const [guessed, setGuessed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const mine = await loadMySpecs(supabase, user.id);
    if (mine.failed) {
      setError(true);
    } else {
      if (mine.specs) setDraft(mine.specs);
      setGuessed(!mine.saved && mine.specs !== null);
      setHand(
        mine.hand ??
          (localStorage.getItem(HAND_KEY) === "left" ? "left" : "right"),
      );
    }
    setLoading(false);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    if (invalidMeasures(draft).length > 0) {
      toast("Enter measurements like 3 3/8 or 0.375", "error");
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
    const { error: dbError } = await saveMySpecs(
      supabase,
      user.id,
      draft,
      hand,
    );
    setSaving(false);
    if (dbError) {
      toast(`Couldn't save. ${dbError.message}`, "error");
      return;
    }
    toast("Specs saved");
    router.push("/arsenal");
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
        <h1 className="text-xl font-extrabold text-text-primary">My specs</h1>
      </div>

      {error ? (
        <ErrorCard message="Couldn't load your specs" onRetry={load} />
      ) : (
        <>
          <p className="mb-5 text-xs leading-relaxed text-text-muted">
            {guessed
              ? "Filled in from your last ball. Check the numbers, then save."
              : "Used for new balls and layouts."}
          </p>

          <div className="glass p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs text-text-muted">Bowling hand</span>
              <div className="relative flex h-11 w-[200px] rounded-lg bg-surface-light p-[3px]">
                <span
                  aria-hidden
                  className="absolute inset-y-[3px] left-[3px] rounded-md bg-blue shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                  style={{
                    width: "calc((100% - 6px) / 2)",
                    transform: `translateX(${hand === "right" ? 0 : 100}%)`,
                  }}
                />
                {HANDS.map(([value, label]) => (
                  <button
                    key={value}
                    onClick={() => setHand(value)}
                    aria-pressed={hand === value}
                    className={`relative flex-1 rounded-md text-sm font-semibold transition-colors duration-200 ${
                      hand === value ? "text-white" : "text-text-muted"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <FitFields
              title="Drilling specs"
              draft={draft}
              onChange={setDraft}
            />
          </div>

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
              "Save specs"
            )}
          </button>
        </>
      )}
    </div>
  );
}
