import { InputHint, PlanReview } from "./PlanReview";
import React, { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronUp,
  ChevronDown,
  Check,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  emptyPillar,
  followUp,
  problem,
  ready,
  move,
  pillarChoices,
  matchingPillar,
  firstEmpty,
} from "./pillars";

import { PillarInterview } from "./PillarInterview";

export function Pillars({ draft, save, back, startSchedule }) {
  const plan = draft.pillars;
  const { items, active, finished } = plan;
  const current = items.find((p) => p.id === active);
  const count = items.filter((p) => p.approved).length;
  const chosen = items.filter((p) => p.title || p.detail);
  const free = firstEmpty(items);
  const [startId, setStartId] = useState(null);
  const [round, setRound] = useState(null);
  const [error, setError] = useState("");
  const [remove, setRemove] = useState(false);
  const [hasNotes, setHasNotes] = useState(false);
  const name = useRef(null);
  const change = (patch) => save({ ...draft, pillars: { ...plan, ...patch } });
  const replace = (value, close = false) => {
    setError("");
    setRemove(false);
    change({
      items: items.map((p) => (p.id === active ? value : p)),
      active: close ? null : active,
      finished: false,
    });
  };
  useEffect(() => {
    document.querySelector("h1")?.focus();
    window.scrollTo(0, 0);
    setHasNotes(Boolean(current?.detail));
    setError("");
    setRemove(false);
  }, [active, finished, round]);
  function approve(e) {
    e.preventDefault();
    const issue = problem(items, current);
    if (issue) {
      setError(issue);
      name.current.focus();
      return;
    }
    replace({ ...current, title: current.title.trim(), approved: true }, true);
  }
  if (finished && round !== null)
    return (
      <PillarInterview
        key={items[round].id}
        draft={draft}
        index={round}
        go={setRound}
        save={(id, detail) =>
          change({
            items: items.map((p) => (p.id === id ? { ...p, detail } : p)),
          })
        }
      />
    );
  if (current)
    return (
      <form className="pillars" onSubmit={approve}>
        <p className="eyebrow">2027 / PILLAR DETAILS</p>
        <h1 tabIndex={-1}>Name this pillar</h1>
        <p>Choose one part of your life that supports your vision.</p>
        <blockquote>{draft.answers[0]}</blockquote>
        <label htmlFor="pillar">Pillar name</label>
        <input
          id="pillar"
          ref={name}
          maxLength={80}
          placeholder="Your own words"
          value={current.title}
          aria-invalid={!!error}
          aria-describedby={error ? "error" : undefined}
          onChange={(e) =>
            replace({ ...current, title: e.target.value, approved: false })
          }
        />
        <InputHint value={current.title} />
        {error && (
          <p role="alert" id="error">
            {error}
          </p>
        )}
        {(current.title.trim() || current.detail) && (
          <>
            <label htmlFor="detail">
              {hasNotes
                ? "Your notes"
                : followUp(current.title, draft.answers.join(" "))}{" "}
              <span>(optional)</span>
            </label>
            <textarea
              id="detail"
              rows={3}
              maxLength={400}
              value={current.detail}
              onChange={(e) =>
                replace({ ...current, detail: e.target.value, approved: false })
              }
            />
          </>
        )}
        <div className="actions">
          <button
            type="button"
            className="text"
            onClick={() => change({ active: null })}
          >
            <ArrowLeft />
            Back to pillars
          </button>
          <button className="primary">
            Confirm pillar <Check />
          </button>
        </div>
        {(current.title || current.detail) &&
          (!remove ? (
            <button
              type="button"
              className="text"
              onClick={() => setRemove(true)}
            >
              <Trash2 size={16} />
              Clear pillar
            </button>
          ) : (
            <div className="actions">
              <p>
                Remove this pillar and its notes? Any commitments stay in this
                slot as drafts.
              </p>
              <button type="button" onClick={() => setRemove(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="text"
                onClick={() => replace(emptyPillar(active), true)}
              >
                Remove pillar
              </button>
            </div>
          ))}
      </form>
    );
  return (
    <div className="pillars">
      <p className="eyebrow">2027 / YOUR PILLARS</p>
      <h1 tabIndex={-1}>
        {finished ? "Your eight pillars" : "What supports your vision?"}
      </h1>
      <blockquote>{draft.answers[0]}</blockquote>
      {!finished && (
        <p>
          Choose eight areas that matter to you. Tap a name to add it, or a
          selected name to edit or remove it.
        </p>
      )}
      <div className="pillar-progress">
        <p className="meta" role="status">
          {count} of 8 confirmed
          {!finished &&
            !free &&
            (count === 8 ? " · Ready to finish" : " · Review your drafts")}
        </p>
        <div className="track" aria-hidden="true">
          {items.map((p, i) => (
            <i key={p.id} className={i < count ? "active" : ""} />
          ))}
        </div>
      </div>
      {!finished && (
        <>
          <button
            className="custom-pillar"
            disabled={!free}
            onClick={() => change({ active: free.id })}
          >
            <Plus size={17} aria-hidden="true" /> Create your own pillar
          </button>
          <div
            className="pillar-options"
            role="group"
            aria-label="Suggested pillars"
          >
            {pillarChoices.map((title) => {
              const existing = matchingPillar(items, title);
              return (
                <button
                  key={title}
                  type="button"
                  aria-pressed={Boolean(existing)}
                  disabled={!existing && !free}
                  onClick={() => {
                    if (existing) return change({ active: existing.id });
                    if (free)
                      change({
                        items: items.map((p) =>
                          p.id === free.id
                            ? { ...p, title, approved: true }
                            : p,
                        ),
                      });
                  }}
                >
                  {existing ? (
                    <Check aria-hidden="true" size={16} />
                  ) : (
                    <Plus aria-hidden="true" size={16} />
                  )}
                  {title}
                </button>
              );
            })}
          </div>
        </>
      )}
      {finished && <PlanReview draft={draft} save={save} />}
      {finished && (
        <div className="interview-intro">
          <label htmlFor="start-pillar">Start with</label>
          <select
            id="start-pillar"
            value={startId ?? items[0].id}
            onChange={(e) => setStartId(Number(e.target.value))}
          >
            {items.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <button
            className="text"
            onClick={() =>
              setRound(
                Math.max(
                  0,
                  items.findIndex((p) => p.id === startId),
                ),
              )
            }
          >
            Personalise my pillars <ArrowRight size={17} />
          </button>
          <p className="meta">
            Optional questions about your priorities and time. You can also go
            straight to commitments.
          </p>
        </div>
      )}
      {chosen.length > 0 && !finished && (
        <h3 className="chosen-title">Your choices</h3>
      )}
      <ol>
        {chosen.map((p, i) => (
          <li key={p.id}>
            <button
              className="slot"
              aria-label={
                "Pillar " + (i + 1) + ": " + (p.title.trim() || "Unnamed draft")
              }
              onClick={() => change({ active: p.id })}
            >
              <b>{i + 1}</b>
              <span>
                {p.title.trim() || "Unnamed draft"}
                <small>{p.approved ? "Confirmed" : "Draft"}</small>
                {finished && p.detail && (
                  <span className="pillar-answer">{p.detail}</span>
                )}
              </span>
              {p.title ? <Pencil size={16} /> : <Plus size={18} />}
            </button>
            <div className="flex">
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  aria-label={"Move " + p.title + (n < 0 ? " up" : " down")}
                  disabled={!chosen[i + n]}
                  onClick={() => {
                    const from = items.indexOf(p);
                    const to = items.indexOf(chosen[i + n]);
                    change({
                      items: move(items, from, to - from),
                      finished: false,
                    });
                  }}
                >
                  {n < 0 ? <ChevronUp /> : <ChevronDown />}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      {finished && (
        <p className="success">
          <Check /> All eight pillars confirmed.
        </p>
      )}
      <div className="actions">
        <button className="text" onClick={back}>
          <ArrowLeft />
          View vision
        </button>
        {finished ? (
          <button className="primary" onClick={startSchedule}>
            Plan commitments <ArrowRight />
          </button>
        ) : (
          <button
            className="primary"
            disabled={!ready(items)}
            onClick={() => {
              change({ finished: true });
              if (!draft.schedule && items.some((p) => !p.detail.trim()))
                setRound(items.findIndex((p) => !p.detail.trim()));
            }}
          >
            Finish pillars <ArrowRight />
          </button>
        )}
      </div>
    </div>
  );
}
