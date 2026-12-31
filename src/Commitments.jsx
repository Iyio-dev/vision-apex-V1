import { key as draftKey } from "./draft";
import { BulkReview } from "./BulkReview";
import { GridGenerator } from "./GridGenerator";
import { InputHint, PlanReview } from "./PlanReview";
import React, { useState, useRef, useEffect } from "react";
import { ArrowLeft, ArrowRight, Check, Plus, Pencil } from "lucide-react";
import {
  emptySchedule,
  emptyItem,
  slots,
  periods,
  kinds,
  weekdays,
  zones,
  today,
  issue,
  workload,
  weekLabel,
  timing,
} from "./schedule.js";

function Ideas({ draft, pillar, plan, apply }) {
  const controller = useRef();
  const [busy, setBusy] = useState(false);
  const [idea, setIdea] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => () => controller.current?.abort(), []);
  async function ask() {
    const c = new AbortController();
    controller.current = c;
    setBusy(true);
    setIdea(null);
    setError("");
    try {
      const response = await fetch("/api/v1/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([c.signal, AbortSignal.timeout(21000)]),
        body: JSON.stringify({
          consent: true,
          slot: plan.slot,
          vision: draft.answers[0],
          pillar: pillar.title,
          notes: pillar.detail,
          existing: Object.values(plan.items)
            .map((x) => x.text.trim())
            .filter(Boolean),
        }),
      });
      if (!response.ok) throw Error();
      const result = await response.json();
      if (result.slot !== plan.slot || result.version !== 1 || !result.item)
        throw Error();
      if (!c.signal.aborted) setIdea(result.item);
    } catch {
      if (!c.signal.aborted)
        setError(
          "Suggestions unavailable. Enter your own commitment or try again later.",
        );
    } finally {
      if (controller.current === c) setBusy(false);
    }
  }
  return (
    <details>
      <summary>Get an optional AI suggestion</summary>
      <p>
        Requesting an idea sends your vision, this pillar and its notes, and
        existing commitment titles to Cloudflare Workers AI, then Cohere and
        OpenRouter if needed. Unconfigured services are skipped. Avoid sensitive
        details.
      </p>
      {busy ? (
        <button
          type="button"
          onClick={() => {
            controller.current.abort();
            setBusy(false);
          }}
        >
          Cancel request
        </button>
      ) : (
        <button className="text" type="button" onClick={ask}>
          Share these details and suggest
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {idea && (
        <blockquote>
          <strong>
            AI suggestion · {idea.kind} · {idea.period}
          </strong>
          <p>{idea.text}</p>
          <p>{idea.criterion}</p>
          <p>{idea.cue}</p>
          <button
            className="text"
            type="button"
            onClick={() =>
              apply({ ...emptyItem(), ...idea, source: "AI", approved: false })
            }
          >
            Use as draft
          </button>
          <button type="button" onClick={() => setIdea(null)}>
            Reject
          </button>
        </blockquote>
      )}
    </details>
  );
}
function NumberField({ label, value, max, onChange }) {
  return (
    <label>
      {label}
      <input
        type="text"
        inputMode="numeric"
        maxLength={String(max).length}
        value={value}
        onChange={(e) => {
          if (/^\d*$/.test(e.target.value)) onChange(e.target.value);
        }}
      />
    </label>
  );
}
export function Editor({
  draft,
  pillar,
  plan,
  change,
  start,
  modal = false,
  allowRemoval = true,
}) {
  const key = plan.slot;
  const x = plan.items[key] || emptyItem();
  const [error, setError] = useState("");
  const [clearing, setClearing] = useState(false);
  function update(patch, close = false) {
    setError("");
    setClearing(false);
    change({
      items: { ...plan.items, [key]: { ...x, approved: false, ...patch } },
      finished: false,
      slot: close ? null : key,
    });
  }
  const submit = (e) => {
    e.preventDefault();
    const message = issue(plan.items, key, x, start);
    if (message) {
      setError(message);
      return;
    }
    update({ approved: true, start, text: x.text.trim() }, true);
  };
  return (
    <form onSubmit={submit}>
      <p className="eyebrow">COMMITMENT {key.at(-1)} OF 8</p>
      <h1 tabIndex={-1}>{pillar.title}</h1>
      {pillar.detail && <blockquote>{pillar.detail}</blockquote>}
      {!plan.items[key] && (
        <Ideas {...{ draft, pillar, plan }} apply={update} />
      )}
      {x.source === "AI" && (
        <p>Based on an AI suggestion. Review before confirming.</p>
      )}
      <label>
        Commitment
        <input
          maxLength={120}
          value={x.text}
          onChange={(e) => update({ text: e.target.value })}
        />
      </label>
      <InputHint value={x.text} />
      <label>
        What counts as done?
        <input
          maxLength={160}
          value={x.criterion}
          onChange={(e) => update({ criterion: e.target.value })}
        />
      </label>
      <label>
        Time or cue (optional)
        <input
          placeholder="After breakfast"
          maxLength={100}
          value={x.cue}
          onChange={(e) => update({ cue: e.target.value })}
        />
      </label>
      <div className="pair">
        {[
          ["kind", "Type", kinds],
          ["period", "Frequency", periods],
        ].map(([field, label, options]) => (
          <label key={field}>
            {label}
            <select
              value={x[field]}
              onChange={(e) => update({ [field]: e.target.value })}
            >
              {options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {x.period === "Weekly" && (
        <fieldset>
          <legend>Choose weekdays or set a flexible target</legend>
          <div className="days">
            {weekdays.map((day, i) => (
              <button
                type="button"
                key={day}
                aria-pressed={x.days.includes(i)}
                onClick={() =>
                  update({
                    quota: "",
                    days: x.days.includes(i)
                      ? x.days.filter((d) => d !== i)
                      : [...x.days, i].sort(),
                  })
                }
              >
                {day}
              </button>
            ))}
          </div>
          {!x.days.length && (
            <NumberField
              label="Times per week (1–7)"
              max={7}
              value={x.quota}
              onChange={(quota) => update({ quota })}
            />
          )}
        </fieldset>
      )}
      {x.period === "Monthly" && (
        <>
          <NumberField
            label="Day of month (1–31)"
            max={31}
            value={x.monthDay}
            onChange={(monthDay) => update({ monthDay })}
          />
          <p>Shorter months use their last day.</p>
        </>
      )}
      {x.period === "Yearly" && (
        <label>
          Deadline
          <input
            type="date"
            min={start}
            max="2027-12-31"
            value={x.due}
            onChange={(e) => update({ due: e.target.value })}
          />
        </label>
      )}
      <NumberField
        label="Minutes each time (optional)"
        max={1440}
        value={x.minutes}
        onChange={(minutes) => update({ minutes })}
      />
      {error && (
        <p role="alert" id="error">
          {error}
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          className="text"
          onClick={() => change({ slot: null })}
        >
          {modal ? "Cancel" : "Back to list"}
        </button>
        <button className="primary">Confirm commitment</button>
      </div>
      {allowRemoval &&
        plan.items[key] &&
        (clearing ? (
          <div className="actions">
            <button type="button" onClick={() => setClearing(false)}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const items = { ...plan.items };
                delete items[key];
                change({ items, slot: null, finished: false });
              }}
            >
              Remove commitment
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="text"
            onClick={() => setClearing(true)}
          >
            Clear commitment
          </button>
        ))}
    </form>
  );
}
export function Commitments({ draft, save, back, grid }) {
  const plan = draft.schedule || emptySchedule();
  const { items, slot, finished } = plan;
  const pillar = draft.pillars.items.find((p) => p.id === plan.pillar);
  const start = [today(plan.zone), "2027-01-01"].sort().at(-1);
  const change = (patch) => save({ ...draft, schedule: { ...plan, ...patch } });
  const [week, setWeek] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [stale, setStale] = useState(false);
  useEffect(() => {
    function changed(event) {
      if (
        event.storageArea === localStorage &&
        (event.key === draftKey || event.key === null)
      )
        setStale(true);
    }
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  const [generating, setGenerating] = useState(false);
  const [ack, setAck] = useState(false);
  useEffect(() => {
    document.querySelector("h1")?.focus();
    window.scrollTo(0, 0);
    setAck(false);
  }, [slot, plan.pillar, finished, reviewing]);
  if (stale)
    return (
      <section role="alert">
        <h1>Draft changed in another tab</h1>
        <p>
          Planning is paused to protect the newer copy. Use Backups to download
          this version before reloading if you need it.
        </p>
        <button className="primary" onClick={() => window.location.reload()}>
          Reload saved draft
        </button>
      </section>
    );
  const { weeks, count, unknown, peak, impossible } = workload(items, start);
  const validBudget = Number(plan.budget) > 0 && Number(plan.budget) <= 10080;
  const conflicts = weeks.filter(
    (w) => validBudget && w.minutes > Number(plan.budget),
  ).length;
  const selected =
    week === "" ? weeks.findIndex((w) => w.minutes === peak) : Number(week);
  const settings = (patch) => {
    setAck(false);
    change({ ...patch, finished: false });
  };
  const summary = (id) => slots(id).filter((k) => items[k]?.approved).length;
  return (
    <div className="pillars schedule">
      {reviewing ? (
        <BulkReview
          {...{ draft, plan, start, change, Editor }}
          close={() => setReviewing(false)}
        />
      ) : slot ? (
        <Editor {...{ draft, pillar, plan, change, start }} />
      ) : pillar ? (
        <>
          <p className="eyebrow">{summary(pillar.id)} OF 8 CONFIRMED</p>
          <h1 tabIndex={-1}>{pillar.title}</h1>
          <p>
            Choose eight routines, tasks or outcomes. Set a schedule for each
            one.
          </p>
          <button className="text" onClick={() => setReviewing(true)}>
            Review this pillar
          </button>
          <ol>
            {slots(pillar.id).map((key, i) => {
              const x = items[key];
              return (
                <li key={key}>
                  <button
                    className="slot"
                    onClick={() => change({ slot: key })}
                  >
                    <b>{i + 1}</b>
                    <span>
                      {x?.text || "Add commitment"}
                      <small>
                        {x &&
                          (x.approved ? timing(x) + " · Confirmed" : "Draft")}
                      </small>
                    </span>
                    {x ? <Pencil size={16} /> : <Plus size={18} />}
                  </button>
                </li>
              );
            })}
          </ol>
          <button className="text" onClick={() => change({ pillar: null })}>
            <ArrowLeft />
            All commitments
          </button>
        </>
      ) : (
        <>
          <p className="eyebrow">2027 / {count} OF 64 CONFIRMED</p>
          <h1 tabIndex={-1}>
            {finished ? "Your plan is confirmed" : "Plan your commitments"}
          </h1>
          <p>
            Open a pillar to add commitments. Your schedule covers the remaining
            days of 2027.
          </p>
          {!generating && (
            <NumberField
              label="Available minutes per week (1–10,080)"
              max={10080}
              value={plan.budget}
              onChange={(budget) => settings({ budget })}
            />
          )}
          {!generating && Object.keys(items).length > 0 && (
            <button className="text" onClick={() => setReviewing(true)}>
              Review and approve commitments <ArrowRight size={18} />
            </button>
          )}
          <GridGenerator
            {...{ draft, plan, start, change, grid }}
            busy={generating}
            setBusy={setGenerating}
          />
          {!generating && (
            <>
              <PlanReview draft={draft} save={save} />
              <ol>
                {draft.pillars.items.map((p, i) => (
                  <li key={p.id}>
                    <button
                      className="slot"
                      onClick={() => change({ pillar: p.id })}
                    >
                      <b>{i + 1}</b>
                      <span>
                        {p.title}
                        <small>{summary(p.id)} / 8 confirmed</small>
                      </span>
                      <ArrowRight size={18} />
                    </button>
                  </li>
                ))}
              </ol>
              <button className="primary" onClick={grid}>
                Open vision grid <ArrowRight />
              </button>
              <h2>Review your week</h2>
              <label>
                Plan time zone
                <select
                  value={plan.zone}
                  onChange={(e) => settings({ zone: e.target.value })}
                >
                  {[...new Set([plan.zone, ...zones])].map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </label>
              <p>
                Confirmed commitments only · Highest weekly estimate: {peak}{" "}
                min. {unknown} without time estimates.
              </p>
              {impossible && (
                <p role="alert">
                  Fixed commitments exceed 24 hours on {impossible}. Change
                  their timing or duration.
                </p>
              )}
              {!!conflicts && (
                <p role="alert">
                  {conflicts} weeks exceed your available time. Edit the
                  commitments before finishing.
                </p>
              )}
              <label>
                Week (month-day)
                <select
                  value={selected}
                  onChange={(e) => setWeek(e.target.value)}
                >
                  {weeks.map((w, i) => (
                    <option key={i} value={i}>
                      {weekLabel(i)} · {w.minutes} min
                    </option>
                  ))}
                </select>
              </label>
              {weeks[selected].entries.map(({ x, n }) => (
                <p key={x.text}>
                  {x.text} · {timing(x)} · {n} ×{" "}
                  {x.minutes ? x.minutes + " min" : "unknown"}
                </p>
              ))}
              {!finished && (
                <label className="ack">
                  <input
                    type="checkbox"
                    checked={ack}
                    onChange={(e) => setAck(e.target.checked)}
                  />
                  I reviewed my time zone, weekly workload and any missing
                  estimates.
                </label>
              )}
              <div className="actions">
                <button className="text" onClick={back}>
                  <ArrowLeft />
                  Back to pillars
                </button>
                {finished ? (
                  <p className="success">
                    <Check />
                    64 commitments confirmed
                  </p>
                ) : (
                  <button
                    className="primary"
                    disabled={
                      count !== 64 ||
                      !ack ||
                      !validBudget ||
                      !!conflicts ||
                      !!impossible
                    }
                    onClick={() => change({ finished: true })}
                  >
                    Finish plan
                  </button>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
