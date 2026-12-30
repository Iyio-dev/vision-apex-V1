import { VisionGrid } from "./VisionGrid";
import { Commitments } from "./Commitments";
import { reconcile } from "./schedule";
import { Pillars } from "./Pillars";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Flower2,
  Heart,
  Mountain,
  Palette,
  Sprout,
  Sun,
  Users,
  Globe2,
  LockKeyhole,
  Check,
  Trash2,
  Pencil,
  Grid3X3,
  CalendarCheck,
  Compass,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource/dm-serif-display/400.css";
import "@fontsource/dm-serif-display/400-italic.css";
import "./style.css";
import { key, blank, prompts, edit, restore, validVision } from "./draft";

const example = [
  [BookOpen, "Learning"],
  [Sprout, "Growth"],
  [Heart, "Health"],
  [Users, "Family"],
  [Sun, "My 2027"],
  [Palette, "Creativity"],
  [Globe2, "Travel"],
  [Flower2, "Balance"],
  [Mountain, "Career"],
];
function Board() {
  return (
    <figure>
      <div className="board">
        {example.map(([Icon, title]) => (
          <div key={title}>
            <Icon aria-hidden="true" strokeWidth={1.55} />
            {title}
          </div>
        ))}
      </div>
      <figcaption>
        Example vision grid · Your pillars are yours to choose
      </figcaption>
    </figure>
  );
}
function Home({ start, has, confirmed }) {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">
            <span>✦</span> 2027 ANNUAL PLANNER
          </p>
          <h1>
            Design your year.
            <br />
            <em>Live your vision.</em>
          </h1>
          <p className="lead">
            Start with one vision for 2027. Build it around eight parts of your
            life and 64 habits that bring it to life.
          </p>
          <button className="primary" onClick={start}>
            {confirmed
              ? "View my vision"
              : has
                ? "Resume my vision"
                : "Start my vision"}{" "}
            <ArrowRight />
          </button>
          <small>
            <LockKeyhole size={15} /> No account needed · Optional AI assistance
          </small>
        </div>
        <Board />
      </section>
      <section id="guide">
        <h2>How it works</h2>
        <div className="steps">
          {[
            [
              Compass,
              "Name your vision",
              "Write what matters most this year and save it in your own words.",
            ],
            [
              Grid3X3,
              "Choose eight pillars",
              "Name, organise and confirm the areas that support your vision.",
            ],
            [
              CalendarCheck,
              "Follow your plan",
              "Use daily, weekly, monthly and yearly checklists to track your commitments.",
            ],
          ].map(([Icon, title, copy], i) => (
            <article key={title}>
              <Icon />
              <h3>{title}</h3>
              <p>{copy}</p>
              {i > 1 && <span>Coming soon</span>}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
function App() {
  const [initial] = useState(restore);
  const [draft, setDraft] = useState(initial.draft);
  const [blocked, setBlocked] = useState(initial.blocked);
  const [warning, setWarning] = useState("");
  const [planning, setPlanning] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  const dialog = useRef(null);
  const input = useRef(null);
  const { answers, step, confirmed } = draft;
  const has = answers.some(Boolean),
    review = step === prompts.length;
  const home = () => {
    setPlanning(false);
    setOpen(false);
    setError(false);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    if (open) {
      document.querySelector("h1")?.focus();
      window.scrollTo(0, 0);
    }
  }, [open, step, confirmed, planning]);
  function save(next) {
    if (next.pillars !== draft.pillars || next.answers !== draft.answers)
      next = reconcile(draft, next);
    persist(next);
  }
  function persist(next) {
    setDraft(next);
    setError(false);
    if (blocked) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setWarning("");
    } catch {
      setWarning(
        "Changes are in memory only. Copy your answers before leaving.",
      );
    }
  }
  function remove() {
    dialog.current.close();
    try {
      localStorage.removeItem(key);
    } catch {
      setWarning("Browser storage is unavailable. Could not verify deletion.");
      return;
    }
    setDraft(blank());
    setBlocked(false);
    setWarning("");
    home();
  }
  function advance(e) {
    e.preventDefault();
    if (!validVision(answers[0])) {
      setError(true);
      input.current.focus();
      return;
    }
    save({ ...draft, step: step + 1 });
  }
  const reset = (
    <button className="text" onClick={() => dialog.current.showModal()}>
      <Trash2 size={16} /> Delete draft
    </button>
  );
  return (
    <>
      <header>
        <nav>
          <button className="brand" onClick={home} aria-label="Vision64 home">
            <span className="logo">
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            Vision64
          </button>
          {open ? (
            <button className="text" onClick={home}>
              Back to home
            </button>
          ) : (
            <a href="#guide">How it works</a>
          )}
        </nav>
      </header>
      <main>
        {(blocked || warning) && (
          <aside role="alert">
            {warning ||
              "Unable to read your local draft. Saving is paused to protect existing data. Copy new answers before leaving."}{" "}
            {blocked && reset}
          </aside>
        )}
        {!open ? (
          <Home start={() => setOpen(true)} has={has} confirmed={confirmed} />
        ) : (
          <section
            className={planning === "grid" ? "editor grid-editor" : "editor"}
          >
            {planning === "grid" ? (
              <VisionGrid
                draft={draft}
                save={save}
                restoreSnapshot={persist}
                back={() => setPlanning("schedule")}
              />
            ) : planning === "schedule" ? (
              <Commitments
                grid={() => setPlanning("grid")}
                draft={draft}
                save={save}
                back={() => setPlanning(true)}
              />
            ) : planning ? (
              <Pillars
                draft={draft}
                save={save}
                back={() => setPlanning(false)}
                startSchedule={() => setPlanning("schedule")}
              />
            ) : (
              <>
                {" "}
                <p className="eyebrow">2027 / YOUR VISION</p>
                {!review ? (
                  <form onSubmit={advance}>
                    <div className="track">
                      {prompts.map((_, i) => (
                        <i key={i} className={step >= i ? "active" : ""} />
                      ))}
                    </div>
                    <p className="meta">
                      Question {step + 1} of 4 ·{" "}
                      {step ? "Optional" : "Required"}
                    </p>
                    <h1 tabIndex={-1} id="question">
                      {prompts[step][0]}
                    </h1>
                    <p id="hint">{prompts[step][1]}</p>
                    <textarea
                      ref={input}
                      aria-labelledby="question"
                      aria-describedby={error ? "hint error" : "hint"}
                      aria-required={!step}
                      aria-invalid={error}
                      rows="4"
                      maxLength={400}
                      value={answers[step]}
                      placeholder="Write in your own words…"
                      onChange={(e) => save(edit(draft, step, e.target.value))}
                    />
                    {error && (
                      <p id="error" role="alert">
                        Enter your main vision to continue.
                      </p>
                    )}
                    <p className="count">{answers[step].length}/400</p>
                    <div className="actions">
                      <button
                        type="button"
                        className="text"
                        onClick={() =>
                          step ? save({ ...draft, step: step - 1 }) : home()
                        }
                      >
                        <ArrowLeft /> Back
                      </button>
                      <button className="primary">
                        {step && !answers[step].trim()
                          ? "Skip"
                          : step === 3
                            ? "Review"
                            : "Continue"}{" "}
                        <ArrowRight />
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <h1 tabIndex={-1}>
                      {confirmed ? "Your 2027 vision" : "Review your vision"}
                    </h1>
                    {confirmed && (
                      <p className="success">
                        <Check /> Vision confirmed.
                      </p>
                    )}
                    {prompts.map(([title], i) => (
                      <div className="answer" key={title}>
                        <div className="flex items-center justify-between gap-2">
                          <h3>{title}</h3>
                          <button
                            className="text"
                            aria-label={"Edit " + title}
                            onClick={() =>
                              save({ ...draft, step: i, confirmed: false })
                            }
                          >
                            <Pencil size={15} /> Edit
                          </button>
                        </div>
                        <p>{answers[i].trim() || "Skipped"}</p>
                      </div>
                    ))}
                    <div className="actions">
                      {confirmed ? (
                        <button
                          className="primary"
                          onClick={() => setPlanning(true)}
                        >
                          {draft.pillars.finished
                            ? "View pillars"
                            : draft.pillars.items.some(
                                  (p) => p.title || p.detail,
                                )
                              ? "Resume pillars"
                              : "Choose my pillars"}{" "}
                          <ArrowRight />
                        </button>
                      ) : (
                        <>
                          <button
                            className="text"
                            onClick={() => save({ ...draft, step: 3 })}
                          >
                            <ArrowLeft /> Back
                          </button>
                          <button
                            className="primary"
                            onClick={() => save({ ...draft, confirmed: true })}
                          >
                            Confirm vision <Check />
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
            {confirmed && draft.pillars.finished && !planning && (
              <button className="text" onClick={() => setPlanning("grid")}>
                Open vision grid <ArrowRight />
              </button>
            )}
            <footer>
              <p>
                {warning || blocked
                  ? "Saving unavailable"
                  : has
                    ? "Saved in this browser only. Clearing site data erases your vision."
                    : "Your answers stay in this browser. Clearing site data erases them."}
              </p>
              {!blocked && has && reset}
            </footer>
          </section>
        )}
      </main>
      <dialog ref={dialog} aria-labelledby="delete-title">
        <h2 id="delete-title">Delete this vision?</h2>
        <p>This permanently removes your answers from this browser.</p>
        <div className="actions">
          <button className="text" onClick={() => dialog.current.close()}>
            Cancel
          </button>
          <button className="primary" onClick={remove}>
            Delete permanently
          </button>
        </div>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
