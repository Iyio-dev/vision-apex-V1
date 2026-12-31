import React, { useState, useMemo } from "react";
import { Editor } from "./Commitments";
import { slots, timing, today } from "./schedule";
import { last } from "./tracking";
import { effectiveDate, previewChange, report } from "./progress";

function Score({ stats }) {
  const { actions: a, outcomes: o } = stats;
  const percent = a.due ? Math.round((a.done / a.due) * 100) : null;
  return (
    <div className="score">
      <strong>
        {percent === null
          ? "No scheduled work due"
          : percent + "% · " + a.done + " of " + a.due + " actions completed"}
      </strong>
      {a.due > 0 && (
        <progress
          aria-label="Scheduled actions completed"
          value={a.done}
          max={a.due}
        />
      )}
      <small>
        {a.skipped} skipped · {a.missed} missed ·{" "}
        {a.due - a.done - a.skipped - a.missed} due today
      </small>
      <p>
        {o.due
          ? o.done +
            " of " +
            o.due +
            " outcomes confirmed · " +
            o.skipped +
            " skipped · " +
            o.missed +
            " missed"
          : "No outcomes due"}
      </p>
    </div>
  );
}
function Adjustment({ draft, save, id, now, close }) {
  const original = draft.schedule.items[id];
  const [plan, setPlan] = useState({
    ...draft.schedule,
    slot: id,
    pillar: Number(id[0]),
  });
  const [proposal, setProposal] = useState(null);
  const pillar = draft.pillars.items.find((p) => p.id === Number(id[0]));
  const start = effectiveDate(draft, id, now);
  function change(patch) {
    if (patch.slot !== null) return setPlan({ ...plan, ...patch });
    if (!patch.items) return close();
    setProposal(previewChange(draft, id, patch.items[id], now));
  }
  if (start > last) return <button onClick={close}>Return to progress</button>;
  if (!proposal)
    return (
      <div className="pillars schedule">
        <p>
          Changes will start on {start}. Confirm the commitment to preview the
          new workload before saving.
        </p>
        <Editor
          draft={draft}
          pillar={pillar}
          plan={plan}
          change={change}
          start={start}
          modal
          allowRemoval={false}
        />
      </div>
    );
  const { estimate, next } = proposal;
  const updated = next.schedule.items[id];
  const over = +plan.budget > 0 && estimate.peak > +plan.budget;
  const outdated = proposal.start !== start;
  return (
    <section className="check-summary">
      <h2>Review schedule change</h2>
      <p>
        Current · {original.text} · {timing(original)}
      </p>
      <p>
        From {proposal.start} · {updated.text} · {timing(updated)}
      </p>
      <p>
        Estimated busiest week from this date · {estimate.peak} min
        {+plan.budget > 0 ? " of " + plan.budget + " min" : ""}.{" "}
        {estimate.unknown} without time estimates.
      </p>
      <p>
        Earlier results stay unchanged. Review the workload again in Plan
        commitments to finish your plan.
      </p>
      {(estimate.impossible || over) && (
        <p role="alert">
          Reduce the workload before saving. This exceeds{" "}
          {over ? "your weekly budget" : "24 hours in one day"}.
        </p>
      )}
      {outdated && (
        <p role="alert">The date changed. Review the adjustment again.</p>
      )}
      <button
        disabled={!!estimate.impossible || over || outdated}
        onClick={() => {
          if (today(plan.zone) !== now) return setProposal(null);
          save(next, proposal.start);
          close();
        }}
      >
        Apply schedule change
      </button>
      <button onClick={() => setProposal(null)}>Edit again</button>
      <button onClick={close}>Cancel</button>
    </section>
  );
}

export function Progress({ draft, save, date, view, now, title }) {
  const [editing, edit] = useState(null);
  const result = useMemo(
    () => report(draft.tracking, view, date, now),
    [draft.tracking, view, date, now],
  );
  const key = view + "/" + result.start;
  const note = draft.reviews?.[key] || "";
  if (editing)
    return (
      <Adjustment
        {...{ draft, save, now }}
        id={editing}
        close={() => edit(null)}
      />
    );
  return (
    <>
      <section className="check-summary" aria-live="polite">
        <h2>{title}</h2>
        <Score stats={result.overall} />
      </section>
      <p>
        Counts include all frequencies due in this period. Flexible targets
        count on the day recorded. Unfilled slots count when the week closes.
      </p>
      {view !== "Daily" && result.start <= now && (
        <label className="reflection">
          {view} review
          <textarea
            rows={3}
            maxLength={300}
            placeholder="What worked? What will you change next?"
            value={note}
            onChange={(e) => {
              const reviews = { ...draft.reviews };
              if (e.target.value.trim()) reviews[key] = e.target.value;
              else delete reviews[key];
              save({ ...draft, reviews });
            }}
          />
          <small>{note.length}/300 · Included in your draft and backups</small>
        </label>
      )}
      <h2>Progress by pillar</h2>
      {draft.pillars.items.map((p) => {
        const ids = slots(p.id).filter(
          (id) => draft.schedule.items[id]?.approved,
        );
        return (
          <details key={p.id} className="pillar-score">
            <summary>
              {p.title || "Pillar " + p.id}
              <small>
                {result.pillars[p.id]
                  ? result.pillars[p.id].actions.done +
                    " actions · " +
                    result.pillars[p.id].outcomes.done +
                    " outcomes"
                  : "Nothing due"}
              </small>
            </summary>
            {result.pillars[p.id] && <Score stats={result.pillars[p.id]} />}
            {now < last &&
              ids.map((id) => {
                const x = draft.schedule.items[id];
                if (
                  (x.period === "Yearly" && x.due <= now) ||
                  effectiveDate(draft, id, now) > last
                )
                  return null;
                return (
                  <div className="adjust-row" key={id}>
                    <span>
                      {x.text}
                      <small>{timing(x)}</small>
                    </span>
                    <button
                      aria-label={"Adjust " + x.text}
                      onClick={() => edit(id)}
                    >
                      Adjust
                    </button>
                  </div>
                );
              })}
          </details>
        );
      })}
    </>
  );
}
