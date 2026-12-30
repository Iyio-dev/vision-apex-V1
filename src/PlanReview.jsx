import React, { useEffect, useRef, useState } from "react";
import {
  reviewData,
  reviewFields,
  localFlags,
  parseReview,
  correct,
  clarify,
} from "./review";

export function InputHint({ value }) {
  const hint = clarify(value);
  return hint ? (
    <p className="review-warning" role="status">
      {hint}
    </p>
  ) : null;
}

function Finding({ draft, flag, field, apply, keep, busy }) {
  const { target, reason, suggestion } = flag;
  const [text, setText] = useState(null);
  const [destination, setDestination] = useState("");
  const [error, setError] = useState("");
  const pillar = target.startsWith("p");
  const commitment = target.includes("-");
  function submit() {
    const result = correct(draft, target, text, Number(destination));
    if (result.error) return setError(result.error);
    apply(result.next);
  }
  return (
    <article className="finding">
      <h3>
        {field.label} · {flag.fromAI ? "AI review" : "Local check"}
      </h3>
      <blockquote>{field.value}</blockquote>
      <p>{reason}</p>
      {suggestion && (
        <p>
          <strong>Suggested wording</strong> · {suggestion}
        </p>
      )}
      <fieldset disabled={busy}>
        {text === null ? (
          <div className="review-actions">
            {suggestion && (
              <button className="text" onClick={() => setText(suggestion)}>
                Use suggestion
              </button>
            )}
            <button className="text" onClick={() => setText(field.value)}>
              Edit
            </button>
            <button onClick={keep}>Keep original</button>
          </div>
        ) : (
          <>
            <label>
              Review wording
              <textarea
                rows={2}
                maxLength={field.max}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setError("");
                }}
              />
            </label>
            {(pillar || commitment) && (
              <label>
                {pillar
                  ? "Keep original as a draft commitment under"
                  : "Move this commitment to"}
                <select
                  value={destination}
                  onChange={(e) => {
                    setDestination(e.target.value);
                    setError("");
                  }}
                >
                  <option value="">
                    {pillar ? "Rename only" : "Keep current pillar"}
                  </option>
                  {draft.pillars.items
                    .filter(
                      (p) => !commitment || !target.startsWith(p.id + "-"),
                    )
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {pillar && target === "p" + p.id
                          ? text || p.title
                          : p.title}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <p className="meta">
              {commitment
                ? "This commitment will need confirmation."
                : target === "vision"
                  ? "Changing your vision returns all commitments to draft."
                  : "Changes return this pillar’s commitments to draft."}
            </p>
            {error && <p role="alert">{error}</p>}
            <div className="review-actions">
              <button
                className="primary"
                disabled={text === field.value && !destination}
                onClick={submit}
              >
                Save correction
              </button>
              <button
                onClick={() => {
                  setText(null);
                  setDestination("");
                  setError("");
                }}
              >
                Cancel edit
              </button>
            </div>
          </>
        )}
      </fieldset>
    </article>
  );
}

export function PlanReview({ draft, save }) {
  const data = reviewData(draft);
  const fields = reviewFields(data);
  const [ai, setAi] = useState([]);
  const [dismissed, setDismissed] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  const local = localFlags(data);
  const flags = [
    ...ai,
    ...local.filter((f) => !ai.some((a) => a.target === f.target)),
  ].filter((f) => !dismissed.includes(f.target));
  useEffect(() => () => request.current?.abort(), []);
  function cancel() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setMessage("Review cancelled. Your plan is unchanged.");
  }
  async function ask() {
    const c = new AbortController();
    request.current = c;
    setBusy(true);
    setMessage("Reviewing your plan…");
    try {
      const res = await fetch("/api/v1/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent: true, ...data }),
        signal: AbortSignal.any([c.signal, AbortSignal.timeout(29000)]),
      });
      if (!res.ok) throw Error(String(res.status));
      const results = parseReview(await res.json(), fields);
      if (c.signal.aborted) return;
      setAi(results.map((f) => ({ ...f, fromAI: true })));
      setDismissed([]);
      setMessage(
        results.length
          ? "AI review complete. Choose which suggestions to use."
          : "AI found no further issues. You can still edit your answers.",
      );
    } catch (err) {
      if (!c.signal.aborted)
        setMessage(
          err.message === "429"
            ? "Review limit reached. Try again in a minute or continue manually."
            : "AI review unavailable. You can keep editing or try again later.",
        );
    } finally {
      if (request.current === c) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  function apply(next) {
    save(next);
    const revised = reviewFields(reviewData(next));
    setAi(
      ai.filter(
        (f) => revised.get(f.target)?.value === fields.get(f.target)?.value,
      ),
    );
    setMessage(
      "Correction applied. Remaining AI suggestions refer to your previous plan. Review again for updated advice.",
    );
  }
  return (
    <section className="plan-review" aria-label="Plan review">
      <h3>Review your plan</h3>
      <p className="meta">
        {flags.length
          ? `${flags.length} to review · You decide what to change.`
          : "Optional · Check for overlap or misplaced commitments."}
      </p>
      {flags.map((flag) => (
        <Finding
          key={
            flag.target +
            ":" +
            flag.reason +
            ":" +
            fields.get(flag.target).value
          }
          flag={flag}
          field={fields.get(flag.target)}
          draft={draft}
          apply={apply}
          busy={busy}
          keep={() => setDismissed([...dismissed, flag.target])}
        />
      ))}
      <details>
        <summary>Optional AI review</summary>
        <p>
          Share your vision, eight pillar names, notes and commitment titles
          with configured providers in order (Cloudflare Workers AI, Cohere,
          then OpenRouter if needed). Avoid sensitive details. You can continue
          without sharing.
        </p>
        {busy ? (
          <button className="text" onClick={cancel}>
            Cancel review
          </button>
        ) : (
          <button className="text" onClick={ask}>
            Share and review my plan
          </button>
        )}
      </details>
      <p role="status">{message}</p>
    </section>
  );
}
