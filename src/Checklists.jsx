import { Progress } from "./Progress";
import React, { useEffect, useState } from "react";
import { periods, today, timing } from "./schedule";
import { bounds, clamp, first, last, record, rowsFor, shift } from "./tracking";
import "./checklists.css";

const display = (d) =>
  new Date(d).toLocaleDateString("en-GB", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
export function Checklists({ draft, save, back }) {
  const [showProgress, show] = useState(false);
  const { zone } = draft.schedule;
  const [now, setNow] = useState(() => today(zone));
  const [selected, select] = useState("");
  const [view, pick] = useState("Daily");
  const date = selected || clamp(now);
  useEffect(() => {
    const refresh = () => setNow(today(zone));
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [zone]);
  const rows = rowsFor(draft.tracking, view, date, now);
  const due = rows.filter(
    (r) => r.status !== "Upcoming" && (!r.remaining || r.status === "Missed"),
  );
  const remaining = rows.reduce(
    (n, r) => n + (r.status !== "Missed" ? r.remaining || 0 : 0),
    0,
  );
  const outcomes = due.filter((r) => r.item.kind === "Outcome");
  const total = due.reduce((n, r) => n + (r.remaining || 1), 0);
  const count = (status) =>
    due
      .filter((r) => r.status === status)
      .reduce((n, r) => n + (r.remaining || 1), 0);
  const [from, to] = bounds(date);
  const title =
    view === "Weekly"
      ? display(from) + " – " + display(to)
      : view === "Monthly"
        ? new Date(date).toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })
        : view === "Yearly"
          ? "2027"
          : display(date);
  function mark(row, value) {
    const current = today(zone);
    setNow(current);
    save({ ...draft, tracking: record(draft.tracking, row, value, current) });
  }
  return (
    <div className="checks">
      <p className="eyebrow">2027 / {zone}</p>
      <h1 tabIndex={-1}>{showProgress ? "My progress" : "My checklists"}</h1>
      <button onClick={() => show(!showProgress)}>
        {showProgress ? "Back to checklists" : "View progress"}
      </button>
      <div className="periods">
        {periods.map((p) => (
          <button key={p} aria-pressed={view === p} onClick={() => pick(p)}>
            {p}
          </button>
        ))}
      </div>
      <div className="check-date">
        <button
          aria-label="Previous day"
          disabled={date === first}
          onClick={() => select(shift(date, -1))}
        >
          ‹
        </button>
        <input
          aria-label="Checklist date"
          type="date"
          min={first}
          max={last}
          value={date}
          onChange={(e) => {
            if (e.target.validity.valid && e.target.value)
              select(e.target.value);
          }}
        />
        <button
          aria-label="Next day"
          disabled={date === last}
          onClick={() => select(shift(date, 1))}
        >
          ›
        </button>
        <button onClick={() => select("")}>Today</button>
      </div>
      {now < first && (
        <p>
          Preview only. Tracking opens on 1 January 2027 in your plan time zone.
        </p>
      )}
      {now > last && <p>2027 has ended. Review or correct past dates below.</p>}
      {showProgress ? (
        <Progress {...{ draft, save, now, date, view, title }} />
      ) : (
        <>
          <section className="check-summary" aria-live="polite">
            <h2>{title}</h2>
            <strong>
              {total
                ? count("Done") + " of " + total + " due completed"
                : "Nothing due yet"}
            </strong>
            {outcomes.length > 0 && (
              <span>
                Outcomes confirmed ·{" "}
                {outcomes.filter((r) => r.status === "Done").length} of{" "}
                {outcomes.reduce((sum, r) => sum + (r.remaining || 1), 0)} due
              </span>
            )}
            {total > 0 && (
              <progress
                aria-label="Completion"
                max={total}
                value={count("Done")}
              />
            )}
            {remaining > 0 && <span>{remaining} flexible slots remaining</span>}
            <span>
              {count("Skipped")} skipped · {count("Missed")} missed
            </span>
          </section>
          {view === "Weekly" && (
            <p>
              Flexible targets allow one entry per day. Choose the date you
              worked. Remaining slots count as missed after the week ends.
            </p>
          )}
          {view === "Daily" && (
            <p>Scheduled for this date. See Weekly for flexible targets.</p>
          )}
          {!rows.length && (
            <p>No confirmed commitments scheduled for this view.</p>
          )}
          {rows.map((r) => {
            const checked = r.status === "Done" || r.status === "Skipped";
            const x = r.item;
            return (
              <article
                key={[
                  r.id,
                  r.version,
                  r.day,
                  r.remaining ? "open" : "fixed",
                ].join("/")}
                className="check-row"
                data-state={r.status}
              >
                <div className="check-label">
                  {display(r.day)} ·{" "}
                  {r.remaining
                    ? r.remaining +
                      (r.status === "Missed" ? " missed · " : " remaining · ") +
                      timing(x)
                    : r.status}{" "}
                  {x.kind === "Outcome" ? " · Outcome" : ""}
                </div>
                <h3>{x.text}</h3>
                <p>{x.criterion}</p>
                {x.cue && <small>{x.cue}</small>}
                {r.locked ? (
                  <p>
                    Already recorded on this date. Select another day this week.
                  </p>
                ) : checked ? (
                  <button onClick={() => mark(r, ".")}>Undo</button>
                ) : (
                  r.day <= now && (
                    <div className="check-buttons">
                      <button onClick={() => mark(r, "D")}>
                        {x.kind === "Outcome" ? "Confirm outcome" : "Mark done"}
                      </button>
                      <button onClick={() => mark(r, "S")}>Skip</button>
                    </div>
                  )
                )}
              </article>
            );
          })}
        </>
      )}
      <button className="text" onClick={back}>
        Back to vision
      </button>
    </div>
  );
}
