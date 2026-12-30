import React, { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { questions, timeOptions, hasLine, toggleLine } from "./interview";
import { slots } from "./schedule";

export function PillarInterview({ draft, index, go, save }) {
  const pillar = draft.pillars.items[index];
  const [notes, setNotes] = useState(pillar.detail);
  const [error, setError] = useState("");
  const { prompt, choices, detailPrompt, askTime } = questions(
    pillar,
    draft.answers,
  );
  const changed = notes !== pillar.detail;
  const linked = slots(pillar.id).some(
    (key) => draft.schedule?.items[key]?.approved,
  );
  const last = index === 7;
  function update(value) {
    if (value.length > 400) {
      setError(
        "This choice would exceed 400 characters. Shorten your notes first.",
      );
      return;
    }
    setError("");
    setNotes(value);
  }
  function pick(option, timing) {
    let next = notes;
    if (timing && !hasLine(notes, option)) {
      for (const t of timeOptions)
        if (hasLine(next, t)) next = toggleLine(next, t);
    }
    update(toggleLine(next, option));
  }
  function options(label, values, timing = false) {
    return (
      <fieldset>
        <legend>{label}</legend>
        <div className="pillar-options">
          {values.map((value) => {
            const selected = hasLine(notes, value);
            return (
              <button
                type="button"
                key={value}
                aria-pressed={selected}
                onClick={() => pick(value, timing)}
              >
                {selected && <Check size={15} aria-hidden="true" />}
                {value}
              </button>
            );
          })}
        </div>
      </fieldset>
    );
  }
  return (
    <div className="pillars interview">
      <p className="eyebrow">OPTIONAL · PILLAR {index + 1} OF 8</p>
      <h1 tabIndex={-1}>{pillar.title}</h1>
      <p>
        Pick what fits or write your own answer. Choose Review pillars to skip
        the remaining questions.
      </p>
      {choices.length > 0 && options(prompt, choices)}
      {askTime &&
        options(
          "How much time could you give this each week?",
          timeOptions,
          true,
        )}
      <label htmlFor="answer">{detailPrompt}</label>
      <textarea
        id="answer"
        rows={4}
        maxLength={400}
        value={notes}
        onChange={(e) => update(e.target.value)}
        aria-describedby="answer-help"
        placeholder="Add your own words or change the choices above…"
      />
      <p id="answer-help" className="meta">
        {changed ? "Unsaved · Save before leaving" : "Optional notes"} ·{" "}
        {notes.length}/400
      </p>
      {error && <p role="alert">{error}</p>}
      {linked && (
        <p className="review-warning">
          Saving changes keeps this pillar’s commitments as drafts for you to
          review.
        </p>
      )}
      <div className="actions">
        <button className="text" onClick={() => go(null)}>
          {changed ? "Discard changes and exit" : "Review pillars"}
        </button>
        <button
          className="primary"
          onClick={() => {
            if (changed) save(pillar.id, notes);
            go(last ? null : index + 1);
          }}
        >
          {changed
            ? last
              ? "Save and review"
              : "Save and continue"
            : last
              ? "Finish review"
              : "Skip pillar"}{" "}
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}
