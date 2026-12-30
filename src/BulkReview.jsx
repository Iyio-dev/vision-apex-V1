import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, RefreshCw, Check } from "lucide-react";
import { slots, timing } from "./schedule";
import { approval, applyReplacements } from "./bulk";
import { generateGrid } from "./generation";
import "./bulk.css";

function Description({ item }) {
  if (!item) return <strong>Empty slot</strong>;
  const incomplete =
    (item.period === "Weekly" && !item.days.length && !item.quota) ||
    (item.period === "Monthly" && !item.monthDay) ||
    (item.period === "Yearly" && !item.due);
  return (
    <>
      <strong>{item.text || "Untitled commitment"}</strong>
      <span className="row-line">
        {item.criterion || "Missing completion criterion"}
      </span>
      <span className="meta row-line">
        {item.kind} · {incomplete ? "Timing missing" : timing(item)} ·{" "}
        {item.minutes ? item.minutes + " min" : "No time estimate"}
      </span>
      {item.cue && <span className="meta row-line">{item.cue}</span>}
    </>
  );
}

function Replacements({ draft, plan, start, keys, initial, close, commit }) {
  const [selected, setSelected] = useState(initial ? [initial] : []);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(0);
  const controller = useRef(null);
  const originals = useRef(plan.items).current;
  const available = preview
    ? Object.keys(preview)
    : initial
      ? [initial]
      : keys.filter((k) => plan.items[k]);
  const accepted = Object.fromEntries(selected.map((k) => [k, preview?.[k]]));
  const estimate = preview
    ? approval(
        { ...plan, items: { ...plan.items, ...accepted } },
        draft.pillars.items.map((p) => p.id),
        start,
      ).estimate
    : null;
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    document.querySelector("h1")?.focus();
    window.scrollTo(0, 0);
  }, [preview]);
  async function generate() {
    if (controller.current || !selected.length) return;
    const c = new AbortController();
    controller.current = c;
    setBusy(true);
    setError("");
    setCompleted(0);
    const results = {};
    const failed = [];
    try {
      await generateGrid({
        draft,
        plan,
        start,
        replaceKeys: selected,
        signal: c.signal,
        progress(id, state, items) {
          if (state === "failed" || state === "limited")
            failed.push(draft.pillars.items.find((p) => p.id === id).title);
          if (!items) return;
          for (const k of slots(id))
            if (selected.includes(k)) results[k] = items[k];
          setCompleted(Object.keys(results).length);
        },
      });
      if (c.signal.aborted) return;
      const ready = selected.filter((k) => results[k]);
      if (ready.length !== selected.length)
        setError(
          `Some replacements unavailable for ${failed.join(", ")}. These originals are unchanged. Try again later.`,
        );
      if (ready.length) {
        setPreview(results);
        setSelected(ready);
      }
    } finally {
      if (!c.signal.aborted) {
        controller.current = null;
        setBusy(false);
      }
    }
  }
  function apply() {
    try {
      commit(applyReplacements(plan, originals, preview, selected, start));
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <>
      <p className="eyebrow">2027 / REGENERATION</p>
      <h1 tabIndex={-1}>
        {preview ? "Compare replacements" : "Choose what to replace"}
      </h1>
      {busy ? (
        <>
          <p role="status">
            Preparing {selected.length} replacements · {completed} ready
          </p>
          <button
            className="text"
            onClick={() => {
              controller.current.abort();
              close();
            }}
          >
            Cancel generation
          </button>
        </>
      ) : (
        <>
          <p>
            {preview
              ? "Only checked replacements will be saved as unconfirmed drafts. Uncheck a row to keep your original."
              : "Select any existing commitments, including confirmed or manually edited entries. Generating a preview will not change your plan."}
          </p>
          {preview ? (
            <>
              <p>
                Estimated busiest week with valid drafts · {estimate.peak} min
              </p>
              {((Number(plan.budget) > 0 &&
                estimate.peak > Number(plan.budget)) ||
                estimate.impossible) && (
                <p role="alert">
                  This selection exceeds your available time. Adjust the drafts
                  before approval.
                </p>
              )}
            </>
          ) : (
            <p className="meta">
              Generating shares your vision, selected pillar names and notes,
              commitment titles, start date and time allowance with configured
              providers (Cloudflare Workers AI, Cohere, then OpenRouter if
              needed). Avoid sensitive details.
            </p>
          )}
          <div className="bulk-buttons">
            <button
              className="text"
              onClick={() =>
                setSelected(
                  selected.length === available.length ? [] : available,
                )
              }
            >
              {selected.length === available.length
                ? "Clear selection"
                : "Select all " + available.length}
            </button>
            <button onClick={close}>
              {preview ? "Discard preview" : "Cancel"}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {draft.pillars.items.map((p) => {
            const group = slots(p.id).filter((k) => available.includes(k));
            if (!group.length) return null;
            return (
              <section key={p.id}>
                <h3>{p.title}</h3>
                {group.map((k) => (
                  <label className="replace-row" key={k}>
                    <input
                      type="checkbox"
                      checked={selected.includes(k)}
                      aria-label={"Replace " + p.title + " " + k.at(-1)}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...selected, k]
                            : selected.filter((v) => v !== k),
                        )
                      }
                    />
                    <span>
                      <span className="bulk-tag">
                        {originals[k].approved ? "Confirmed" : "Draft"} ·{" "}
                        {originals[k].source}
                      </span>
                      <Description item={originals[k]} />
                      {preview && (
                        <span className="replacement">
                          <span className="bulk-tag">Proposed draft</span>
                          <Description item={preview[k]} />
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </section>
            );
          })}
          <div className="bulk-footer">
            <button
              className="primary"
              disabled={!selected.length}
              onClick={preview ? apply : generate}
            >
              {preview ? "Save replacements" : "Generate preview"} (
              {selected.length})
            </button>
          </div>
        </>
      )}
    </>
  );
}

export function BulkReview({ draft, plan, start, change, close, Editor }) {
  const [scope, setScope] = useState(plan.pillar || 0);
  const [editing, setEditing] = useState(null);
  const [replace, setReplace] = useState(null);
  const [removing, setRemoving] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const pillars = draft.pillars.items.filter((p) => !scope || scope === p.id);
  const ids = pillars.map((p) => p.id);
  const keys = ids.flatMap(slots);
  const { next, estimate, over, problems, count } = approval(plan, ids, start);
  const errors = Object.keys(problems).length;
  const drafts = keys.filter(
    (k) => plan.items[k] && !plan.items[k].approved,
  ).length;
  useEffect(() => {
    document.querySelector("h1")?.focus();
    window.scrollTo(0, 0);
  }, [scope, !!editing, replace, confirm]);
  function commit(items, notice) {
    change({ items, finished: false });
    setMessage(notice);
    setReplace(null);
    setEditing(null);
    setConfirm(false);
    setRemoving("");
  }
  if (editing)
    return (
      <Editor
        draft={draft}
        plan={editing}
        pillar={pillars.find((p) => p.id === editing.pillar)}
        start={start}
        modal
        change={(patch) => {
          if (patch.slot !== null) {
            setEditing({ ...editing, ...patch });
            return;
          }
          if (
            !patch.items ||
            (editing.items[editing.slot] === plan.items[editing.slot] &&
              plan.items[editing.slot]?.approved &&
              patch.items[editing.slot])
          )
            return setEditing(null);
          commit(patch.items, "Commitment updated.");
        }}
      />
    );
  return (
    <div className="bulk">
      {replace !== null ? (
        <Replacements
          {...{ draft, plan, start, keys }}
          initial={replace}
          close={() => setReplace(null)}
          commit={(items) => commit(items, "Replacements saved as drafts.")}
        />
      ) : (
        <>
          <p className="eyebrow">2027 / REVIEW</p>
          <h1 tabIndex={-1}>
            {confirm ? "Confirm approval" : "Review commitments"}
          </h1>
          {!confirm && (
            <>
              <button className="text" onClick={close}>
                <ArrowLeft size={16} />
                Back to commitments
              </button>
              <label>
                Review scope
                <select
                  value={scope}
                  onChange={(e) => {
                    setScope(Number(e.target.value));
                    setMessage("");
                    setRemoving("");
                  }}
                >
                  <option value={0}>Entire grid</option>
                  {draft.pillars.items.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {message && (
            <p role="status" className="success">
              {message}
            </p>
          )}
          <div className="bulk-summary">
            <strong>
              {keys.length} slots · {drafts} drafts
            </strong>
            <p>
              Estimated busiest week with valid drafts in this selection ·{" "}
              {estimate.peak} min
            </p>
            {estimate.unknown > 0 && (
              <p>{estimate.unknown} without time estimates</p>
            )}
            {errors > 0 && (
              <p role="alert">
                Resolve {errors} missing or invalid{" "}
                {errors === 1 ? "entry" : "entries"} before approval.
              </p>
            )}
            {over > 0 && (
              <p role="alert">
                Over your weekly budget by {over} minutes. Edit commitments or
                adjust the budget on the overview.
              </p>
            )}
            {estimate.impossible && (
              <p role="alert">
                More than 24 hours scheduled on {estimate.impossible}.
              </p>
            )}
          </div>
          {confirm ? (
            <>
              <p>
                Approve {count} {count === 1 ? "draft" : "drafts"} in{" "}
                {scope ? pillars[0].title : "the entire grid"}? Confirmed
                entries stay unchanged. You’ll still review the weekly schedule
                before finishing.
              </p>
              <div className="bulk-buttons">
                <button onClick={() => setConfirm(false)}>Go back</button>
                <button
                  className="primary"
                  disabled={!next}
                  onClick={() =>
                    commit(
                      next,
                      count +
                        (count === 1
                          ? " draft approved."
                          : " drafts approved."),
                    )
                  }
                >
                  <Check size={16} />
                  Confirm approval
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="bulk-buttons">
                <button
                  className="primary"
                  disabled={!next}
                  onClick={() => setConfirm(true)}
                >
                  Approve {scope ? "pillar" : "grid"}
                </button>
                <button
                  className="text"
                  disabled={!keys.some((k) => plan.items[k])}
                  onClick={() => setReplace("")}
                >
                  <RefreshCw size={16} />
                  Regenerate {scope ? "pillar" : "grid"}
                </button>
              </div>
              {pillars.map((p) => (
                <details key={p.id} open={!!scope}>
                  <summary>
                    {p.title} ·{" "}
                    {slots(p.id).filter((k) => plan.items[k]?.approved).length}
                    /8 confirmed{" "}
                    {slots(p.id).some((k) => problems[k])
                      ? "· Needs attention"
                      : ""}
                  </summary>
                  {slots(p.id).map((k, i) => {
                    const x = plan.items[k];
                    return (
                      <div className="bulk-row" key={k}>
                        <span className="bulk-tag">
                          {i + 1} ·{" "}
                          {x
                            ? x.approved
                              ? "Confirmed"
                              : x.source + " draft"
                            : "Missing"}
                        </span>
                        <Description item={x} />
                        {problems[k] && <p role="alert">{problems[k]}</p>}
                        <div className="bulk-buttons">
                          <button
                            className="text"
                            aria-label={
                              (x ? "Edit " : "Add ") + p.title + " " + (i + 1)
                            }
                            onClick={() => {
                              setRemoving("");
                              setEditing({ ...plan, pillar: p.id, slot: k });
                            }}
                          >
                            {x ? "Edit" : "Add manually"}
                          </button>
                          {x && (
                            <button
                              className="text"
                              aria-label={
                                "Regenerate " + p.title + " " + (i + 1)
                              }
                              onClick={() => {
                                setRemoving("");
                                setReplace(k);
                              }}
                            >
                              Regenerate
                            </button>
                          )}
                          {x && !x.approved && (
                            <button
                              aria-label={"Reject " + p.title + " " + (i + 1)}
                              onClick={() => setRemoving(k)}
                            >
                              Reject
                            </button>
                          )}
                        </div>
                        {removing === k && (
                          <div className="bulk-buttons">
                            <button onClick={() => setRemoving("")}>
                              Cancel
                            </button>
                            <button
                              onClick={() => {
                                const items = { ...plan.items };
                                delete items[k];
                                commit(items, "Draft removed.");
                              }}
                            >
                              Remove draft
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </details>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
