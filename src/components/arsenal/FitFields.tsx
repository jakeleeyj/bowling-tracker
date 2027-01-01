import type { SpecField, SpecsDraft } from "@/lib/bowlerSpecs";

export function Field({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  inputMode?: "decimal";
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-text-muted">{label}</span>
      <input
        type="text"
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "e.g. 3 3/8"}
        autoComplete="off"
        autoCorrect="off"
        className="h-11 w-full rounded-lg border border-border bg-surface-light px-3 text-base text-text-primary outline-none placeholder:text-text-muted focus:border-blue"
      />
    </label>
  );
}

export default function FitFields({
  title,
  draft,
  onChange,
}: {
  title: string;
  draft: SpecsDraft;
  onChange: (draft: SpecsDraft) => void;
}) {
  const set = (key: SpecField) => (v: string) =>
    onChange({ ...draft, [key]: v });

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        <label className="-my-2 flex min-h-10 items-center gap-2 text-xs text-text-muted">
          <input
            type="checkbox"
            checked={draft.no_thumb}
            onChange={(e) =>
              onChange({ ...draft, no_thumb: e.target.checked })
            }
            className="h-4 w-4 accent-[var(--color-blue)]"
          />
          No thumb / two-handed
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label={'PAP over "'}
          value={draft.pap_over ?? ""}
          onChange={set("pap_over")}
          placeholder="e.g. 4 1/2"
        />
        <Field
          label={'PAP up " (− = down)'}
          value={draft.pap_up ?? ""}
          onChange={set("pap_up")}
          placeholder="e.g. 1/2"
        />
        {!draft.no_thumb && (
          <Field
            label={'Span "'}
            value={draft.span ?? ""}
            onChange={set("span")}
            placeholder="e.g. 4 1/4"
          />
        )}
        <Field
          label="Finger size (left)"
          value={draft.finger_size ?? ""}
          onChange={set("finger_size")}
          placeholder={'e.g. 43/64"'}
        />
        <Field
          label="Finger size (right)"
          value={draft.finger_size_2 ?? ""}
          onChange={set("finger_size_2")}
          placeholder="same as left"
        />
        <Field
          label={'L finger pitch fwd "'}
          value={draft.finger_pitch_forward ?? ""}
          onChange={set("finger_pitch_forward")}
          placeholder="e.g. 3/8"
        />
        <Field
          label={'L finger pitch lat "'}
          value={draft.finger_pitch_lateral ?? ""}
          onChange={set("finger_pitch_lateral")}
          placeholder="e.g. 1/4"
        />
        <Field
          label={'R finger pitch fwd "'}
          value={draft.finger_pitch_forward_2 ?? ""}
          onChange={set("finger_pitch_forward_2")}
          placeholder="same as left"
        />
        <Field
          label={'R finger pitch lat "'}
          value={draft.finger_pitch_lateral_2 ?? ""}
          onChange={set("finger_pitch_lateral_2")}
          placeholder="same as left"
        />
        {!draft.no_thumb && (
          <>
            <Field
              label="Thumb size"
              value={draft.thumb_size ?? ""}
              onChange={set("thumb_size")}
              placeholder={'e.g. 51/64"'}
            />
            <Field
              label={'Thumb pitch fwd " (− = reverse)'}
              value={draft.thumb_pitch_forward ?? ""}
              onChange={set("thumb_pitch_forward")}
              placeholder="e.g. -1/8"
            />
            <Field
              label={'Thumb pitch lat "'}
              value={draft.thumb_pitch_lateral ?? ""}
              onChange={set("thumb_pitch_lateral")}
              placeholder="e.g. 1/16"
            />
          </>
        )}
      </div>
    </>
  );
}
