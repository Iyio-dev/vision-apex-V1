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
import { emptyPillar, followUp, problem, ready, move } from "./pillars";

export function Pillars({ draft, save, back, startSchedule }) {
  const plan = draft.pillars;
  const { items, active, finished } = plan;
  const index = items.findIndex((p) => p.id === active);
  const current = items[index];
  const count = items.filter((p) => p.approved).length;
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
  }, [active, finished]);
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
  if (current)
    return (
      <form className="pillars" onSubmit={approve}>
        <p className="eyebrow">2027 / PILLAR {index + 1} OF 8</p>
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
        <>
          <p>
            Name eight areas of your life that matter to this vision. Start with
            the ones you know and come back anytime.
          </p>
          <details>
            <summary>Need inspiration?</summary>
            <p>
              Think about who you want to spend time with, what you want to
              learn or where you want to make a difference. Examples include
              family, creativity and community.
            </p>
          </details>
        </>
      )}
      <p className="meta" role="status">
        {count} of 8 confirmed
      </p>
      <div className="track">
        {items.map((p) => (
          <i key={p.id} className={p.approved ? "active" : ""} />
        ))}
      </div>
      <ol>
        {items.map((p, i) => (
          <li key={p.id}>
            <button
              className="slot"
              aria-label={
                "Pillar " + (i + 1) + ": " + (p.title || "Add pillar")
              }
              onClick={() => change({ active: p.id })}
            >
              <b>{i + 1}</b>
              <span>
                {p.title || "Add pillar"}
                {(p.title || p.detail) && (
                  <small>{p.approved ? "Confirmed" : "Draft"}</small>
                )}
              </span>
              {p.title ? <Pencil size={16} /> : <Plus size={18} />}
            </button>
            {(p.title || p.detail) && (
              <div className="flex">
                {[-1, 1].map((n) => (
                  <button
                    key={n}
                    aria-label={"Move " + p.title + (n < 0 ? " up" : " down")}
                    disabled={i + n < 0 || i + n >= items.length}
                    onClick={() =>
                      change({ items: move(items, i, n), finished: false })
                    }
                  >
                    {n < 0 ? <ChevronUp /> : <ChevronDown />}
                  </button>
                ))}
              </div>
            )}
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
            onClick={() => change({ finished: true })}
          >
            Finish pillars <ArrowRight />
          </button>
        )}
      </div>
    </div>
  );
}
