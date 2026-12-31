import { ExportMenu } from "./ExportMenu";
import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Undo2,
  Minus,
  Plus,
  Pencil,
  Grid3X3,
  List,
  LayoutGrid,
  Target,
} from "lucide-react";
import { blocks, rename, themes } from "./grid";
import { Editor } from "./Commitments";
import { emptySchedule, timing, today } from "./schedule";
import "./grid.css";

function EditCell({ cell, draft, apply, close }) {
  const dialog = useRef(null);
  const action = cell.type === "action",
    vision = cell.type === "vision";
  const [value, setValue] = useState(cell.text);
  const [error, setError] = useState("");
  const [local, setLocal] = useState(() => ({
    ...(draft.schedule || emptySchedule()),
    pillar: cell.pillar?.id,
    slot: cell.id,
  }));
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  function confirm(e) {
    e.preventDefault();
    const result = rename(draft, cell, value);
    if (result.error) setError(result.error);
    else if (value.trim() === cell.text.trim()) close();
    else apply(result.next);
  }
  function change(patch) {
    if (patch.slot !== null) {
      setLocal({ ...local, ...patch });
      return;
    }
    if (!patch.items) {
      close();
      return;
    }
    if (
      cell.item?.approved &&
      patch.items[cell.id] &&
      local.items[cell.id] === cell.item
    ) {
      close();
      return;
    }
    apply({
      ...draft,
      schedule: { ...local, ...patch, pillar: null, slot: null },
    });
  }
  return (
    <dialog
      className="cell-dialog pillars schedule"
      ref={dialog}
      onCancel={close}
      aria-label={action ? "Edit commitment" : "Edit label"}
    >
      {action ? (
        <Editor
          draft={draft}
          pillar={cell.pillar}
          plan={local}
          change={change}
          start={[today(local.zone), "2027-01-01"].sort().at(-1)}
          modal
        />
      ) : (
        <form onSubmit={confirm}>
          <p className="eyebrow">VISION64 / 2027</p>
          <h2>{vision ? "Edit your vision" : "Rename pillar"}</h2>
          <label>
            {vision ? "Main vision" : "Pillar name"}
            <textarea
              autoFocus
              rows={3}
              maxLength={vision ? 400 : 80}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError("");
              }}
            />
          </label>
          <p>
            Changing this label keeps your schedules. You’ll need to review{" "}
            {vision ? "all commitments" : "the commitments under this pillar"}{" "}
            again.
          </p>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button type="button" className="text" onClick={close}>
              Cancel
            </button>
            <button className="primary">Confirm change</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
const views = [
  ["Full grid", Grid3X3],
  ["Overview", LayoutGrid],
  ["Pillar", Target],
  ["List", List],
];
export function VisionGrid({ draft, save, restoreSnapshot, back }) {
  const [view, setView] = useState(() =>
    window.innerWidth < 760 ? "Overview" : "Full grid",
  );
  const [selected, setSelected] = useState(0);
  const [editing, setEditing] = useState(null);
  const [zoom, setZoom] = useState(100);
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState("");
  const panel = useRef(null);
  const trigger = useRef(null);
  const groups = blocks(draft);
  const theme = themes.includes(draft.theme) ? draft.theme : themes[0];
  const count = Object.values(draft.schedule?.items || {}).filter(
    (x) => x.approved,
  ).length;
  const full = view === "Full grid",
    list = view === "List";
  const index = selected < 4 ? selected : selected + 1;
  const current = view === "Overview" ? 4 : index;
  const open = (cell, e) => {
    trigger.current = e.currentTarget;
    setEditing(cell);
  };
  function close() {
    setEditing(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  function apply(next) {
    setHistory((stack) => [...stack.slice(-19), draft]);
    save(next);
    setMessage("Change applied.");
    if (editing) close();
  }
  function undo() {
    restoreSnapshot(history.at(-1));
    setHistory(history.slice(0, -1));
    setMessage("Last change undone.");
  }
  function group(i) {
    return (
      <div
        key={i}
        className={"cluster tone" + i}
        role="group"
        aria-label={i === 4 ? "Central vision" : groups[i][4].text}
      >
        {groups[i].map((c) => {
          const action = c.type === "action";
          const label = action
            ? c.pillar.title +
              " · " +
              c.id.at(-1) +
              ": " +
              (c.text || "Add commitment") +
              (c.item && !c.item.approved ? " (draft)" : "")
            : c.text;
          return (
            <button
              key={c.id}
              data-kind={c.type}
              className={"tile " + c.type}
              aria-label={label}
              onClick={(e) => open(c, e)}
            >
              {c.text || (
                <>
                  <Plus size={16} /> Add
                </>
              )}
              {action && c.item && !c.item.approved && <small>Draft</small>}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="atlas" data-theme={theme}>
      <div className="atlas-head">
        <div>
          <p className="eyebrow">2027 / {count} OF 64 CONFIRMED</p>
          <h1 tabIndex={-1}>My vision grid</h1>
        </div>
        <div className="tools">
          <label>
            Theme{" "}
            <select
              value={theme}
              onChange={(e) => apply({ ...draft, theme: e.target.value })}
            >
              {themes.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <button disabled={!history.length} onClick={undo}>
            <Undo2 size={16} />
            Undo
          </button>
        </div>
      </div>
      <div className="atlas-head">
        <ExportMenu draft={draft} count={count} />
        <div role="group" aria-label="Grid view" className="modes">
          {views.map(([v, Icon]) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => {
                setView(v);
                setZoom(100);
                panel.current?.scrollTo(0, 0);
              }}
            >
              <Icon size={16} />
              {v}
            </button>
          ))}
        </div>
        {view === "Pillar" && (
          <select
            aria-label="Choose pillar"
            value={selected}
            onChange={(e) => setSelected(Number(e.target.value))}
          >
            {draft.pillars.items.map((p, i) => (
              <option key={p.id} value={i}>
                {i + 1}. {p.title}
              </option>
            ))}
          </select>
        )}
        {full && (
          <div className="tools">
            <button
              aria-label="Zoom out"
              disabled={zoom <= 75}
              onClick={() => setZoom(zoom - 25)}
            >
              <Minus size={16} />
            </button>
            <output>{zoom}%</output>
            <button
              aria-label="Zoom in"
              disabled={zoom >= 200}
              onClick={() => setZoom(zoom + 25)}
            >
              <Plus size={16} />
            </button>
          </div>
        )}
      </div>
      <p className="guide">
        Select a cell to edit it.{" "}
        {full
          ? "Scroll across or down to see the entire grid."
          : view === "Overview"
            ? "Open Pillar to explore its eight commitments."
            : ""}
      </p>
      <span role="status" className="sr-only">
        {message}
      </span>
      {list ? (
        <div className="reading">
          <button onClick={(e) => open(groups[4][4], e)}>
            {draft.answers[0]} <Pencil size={16} />
          </button>
          {groups.map(
            (g, i) =>
              i !== 4 && (
                <section key={i} className={"tone" + i}>
                  <h2>
                    <button onClick={(e) => open(g[4], e)}>
                      {g[4].text} <Pencil size={16} />
                    </button>
                  </h2>
                  <ol>
                    {g.map(
                      (c) =>
                        c.type === "action" && (
                          <li key={c.id}>
                            <button onClick={(e) => open(c, e)}>
                              <b>{c.id.at(-1)}</b>
                              <span>
                                {c.text || "Add commitment"}
                                {c.item && (
                                  <small>
                                    {c.item.approved ? timing(c.item) : "Draft"}{" "}
                                    · {c.item.criterion}
                                  </small>
                                )}
                              </span>
                            </button>
                          </li>
                        ),
                    )}
                  </ol>
                </section>
              ),
          )}
        </div>
      ) : (
        <div
          ref={panel}
          className={full ? "pan" : "detail"}
          tabIndex={full ? 0 : undefined}
          role="region"
          aria-label={view}
        >
          {full ? (
            <div className="matrix" style={{ "--scale": zoom / 100 }}>
              {groups.map((_, i) => group(i))}
            </div>
          ) : (
            group(current)
          )}
        </div>
      )}
      <button onClick={back} className="text">
        <ArrowLeft size={16} />
        Review schedule
      </button>
      {editing && (
        <EditCell cell={editing} draft={draft} close={close} apply={apply} />
      )}
    </div>
  );
}
