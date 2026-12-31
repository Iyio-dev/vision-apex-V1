import React, { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { generateGrid, gridEstimate, vacancies } from "./generation";
import { slots, timing } from "./schedule";

function weekRange(index) {
  const format = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const day = index * 7 - 3;
  return format.formatRange(
    new Date(Date.UTC(2027, 0, Math.max(day, 1))),
    new Date(Date.UTC(2027, 0, Math.min(day + 6, 365))),
  );
}

export function GridGenerator({
  draft,
  plan,
  start,
  change,
  busy,
  setBusy,
  grid,
}) {
  const request = useRef(null);
  const [states, setStates] = useState({});
  const [stopped, setStopped] = useState(false);
  const pillars = draft.pillars.items;
  const remaining = pillars.filter((p) => vacancies(plan.items, p.id).length);
  const pending = remaining.reduce(
    (n, p) => n + vacancies(plan.items, p.id).length,
    0,
  );
  const generated = Object.values(plan.items).filter(
    (x) => x.source === "AI" && !x.approved,
  );
  const partial =
    pending > 0 && Object.values(plan.items).some((x) => x.source === "AI");
  const estimate = generated.length ? gridEstimate(plan.items, start) : null;
  const limit = Number(plan.budget);
  const invalid =
    plan.budget !== "" &&
    (!Number.isInteger(limit) || limit < 1 || limit > 10080);
  const failed = remaining.filter((p) =>
    ["failed", "limited"].includes(states[p.id]),
  );
  useEffect(() => () => request.current?.abort(), []);
  function stop() {
    request.current?.abort();
    request.current = null;
    setStopped(true);
    setBusy(false);
  }
  async function run() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setStopped(false);
    setStates({});
    setBusy(true);
    try {
      await generateGrid({
        draft,
        plan,
        start,
        signal: controller.signal,
        progress(id, state, items) {
          if (controller.signal.aborted) return;
          if (items) change({ items, finished: false });
          setStates((prev) => ({ ...prev, [id]: state }));
        },
      });
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  if (!pending && !generated.length) return null;
  return (
    <section className="generator" aria-label="Generate vision grid">
      <div className="generation-title">
        <Sparkles size={19} aria-hidden="true" />
        <h3>
          {busy
            ? "Drafting your grid"
            : pending
              ? "Generate draft commitments"
              : "Your drafts are ready"}
        </h3>
      </div>
      <progress
        value={64 - pending}
        max="64"
        aria-label="Occupied commitment slots"
      />
      <p role="status">
        {64 - pending} of 64 filled · {generated.length} AI{" "}
        {generated.length === 1 ? "draft" : "drafts"}
      </p>
      {busy ? (
        <>
          <p>
            Keep this page open. Each finished pillar is added to your draft as
            it arrives.
          </p>
          <button className="text" onClick={stop}>
            Stop generation
          </button>
        </>
      ) : (
        pending > 0 && (
          <>
            {partial && !stopped && !failed.length && (
              <p>
                You have a partial grid. Resume to fill only empty slots, or
                continue manually below.
              </p>
            )}
            {stopped && <p>Stopped. Completed drafts are still here.</p>}
            {failed.length > 0 && (
              <p role="alert">
                No drafts returned for {failed.map((p) => p.title).join(", ")}.{" "}
                {failed.some((p) => states[p.id] === "limited")
                  ? "Wait a minute before retrying."
                  : "Retry or add them manually."}
              </p>
            )}
            <p>
              Fill {pending} empty {pending === 1 ? "slot" : "slots"} across{" "}
              {remaining.length} {remaining.length === 1 ? "pillar" : "pillars"}
              . Your existing work stays in place. Review each draft before
              confirming.
            </p>
            <p className="meta">
              Generating shares your vision, each requested pillar and its
              notes, existing commitment titles, start date and time allowance
              with configured providers (Cloudflare Workers AI, then Cohere and
              OpenRouter if needed). Avoid sensitive details.
            </p>
            {invalid && (
              <p role="alert">
                Enter 1 to 10,080 minutes or leave the time budget blank.
              </p>
            )}
            {start > "2027-12-31" ? (
              <p>There are no remaining dates in 2027.</p>
            ) : (
              <button className="primary" disabled={invalid} onClick={run}>
                {failed.length && !stopped
                  ? "Retry missing pillars"
                  : stopped || partial
                    ? "Resume generation"
                    : "Generate my 2027 Vision Grid"}
              </button>
            )}
          </>
        )
      )}
      {estimate && (
        <>
          <p>
            <strong>Estimated busiest week</strong> ·{" "}
            {weekRange(
              estimate.weeks.findIndex((w) => w.minutes === estimate.peak),
            )}{" "}
            · {estimate.peak} min
          </p>
          <p className="meta">
            Includes confirmed commitments and schedulable AI drafts.
            {estimate.unknown > 0 &&
              " " + estimate.unknown + " without time estimates."}
          </p>
          {limit > 0 && estimate.peak > limit && (
            <p role="alert">
              This exceeds your weekly budget by {estimate.peak - limit}{" "}
              minutes. Adjust timing before confirming.
            </p>
          )}
          {estimate.impossible && (
            <p role="alert">
              Fixed actions exceed a day on {estimate.impossible}. Reduce the
              workload.
            </p>
          )}
          {!busy && (
            <button className="text" onClick={grid}>
              View draft grid
            </button>
          )}
        </>
      )}
      {(busy || generated.length > 0) &&
        pillars.map((p) => {
          const drafts = slots(p.id)
            .map((k) => plan.items[k])
            .filter((x) => x?.source === "AI" && !x.approved);
          const state = states[p.id];
          if (!busy && !drafts.length) return null;
          return (
            <details key={p.id}>
              <summary>
                {p.title} ·{" "}
                {busy && state === "working"
                  ? "Generating…"
                  : failed.includes(p)
                    ? "Retry needed"
                    : busy && remaining.includes(p)
                      ? "Waiting"
                      : drafts.length
                        ? drafts.length +
                          (drafts.length === 1 ? " draft" : " drafts")
                        : "Filled"}
              </summary>
              {drafts.map((x, i) => (
                <p key={i}>
                  <strong>{x.text}</strong>
                  <br />
                  {timing(x)} · {x.minutes || "—"} min
                </p>
              ))}
              {!busy && (
                <button
                  className="text"
                  onClick={() => change({ pillar: p.id })}
                >
                  Review {p.title}
                </button>
              )}
            </details>
          );
        })}
    </section>
  );
}
