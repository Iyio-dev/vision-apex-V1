import { timing } from "./schedule.js";
import React, { useRef, useState } from "react";
import { Archive, Download, Upload, Cloud, X } from "lucide-react";
import { backup, unpack, download, limit } from "./backup";
import "./continuity.css";

async function api(path, method = "GET", body) {
  const response = await fetch("/api/v1/cloud/" + path, {
    method,
    headers: { "X-Vision64": "1", "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  if (!response.ok) throw Object.assign(Error(), { status: response.status });
  return response.status === 204 ? null : response.json();
}
function Preview({ title, plan }) {
  return (
    <article>
      <h3>{title}</h3>
      {plan ? (
        <>
          <p>{plan.answers[0] || "Untitled draft"}</p>
          <small>
            {plan.pillars.items.filter((p) => p.title).length} pillars ·{" "}
            {Object.keys(plan.schedule?.items || {}).length} commitments
          </small>
          <details>
            <summary>Review contents</summary>
            <p>
              {plan.theme || "Iris"} · {plan.schedule?.zone || "No schedule"}
              {plan.schedule?.budget &&
                " · " + plan.schedule.budget + " min/week"}
            </p>
            {plan.answers
              .slice(1)
              .filter(Boolean)
              .map((a, i) => (
                <p key={i}>{a}</p>
              ))}
            {plan.pillars.items.map((p) => (
              <section key={p.id}>
                <strong>{p.title}</strong>
                <p>{p.detail}</p>
                {Object.entries(plan.schedule?.items || {})
                  .filter(([k]) => k.startsWith(p.id + "-"))
                  .map(([k, x]) => (
                    <p key={k}>
                      {x.text} · {x.approved ? timing(x) : x.period + " draft"}{" "}
                      · {x.criterion} {x.cue}{" "}
                      {x.minutes && " · " + x.minutes + " min"}
                    </p>
                  ))}
              </section>
            ))}
          </details>
        </>
      ) : (
        <p>Empty</p>
      )}
    </article>
  );
}
const options = {
  login: "Sign in",
  register: "Create account",
  recover: "Recover account",
};
export function Continuity({ draft, replace, blocked }) {
  const modal = useRef(null);
  const [mode, setMode] = useState("local");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [account, setAccount] = useState(null);
  const [code, setCode] = useState("");
  const [action, setAction] = useState("");
  const [file, setFile] = useState(null);
  const has =
    draft.answers.some(Boolean) ||
    draft.pillars.items.some((p) => p.title) ||
    !!draft.schedule;
  function reset() {
    setAccount(null);
    setMode("local");
    setNotice("");
    setCode("");
    setFile(null);
    setAction("");
  }
  function close() {
    if (!busy) {
      reset();
      modal.current.close();
    }
  }
  async function run(fn) {
    setBusy(true);
    setNotice("");
    try {
      await fn();
    } catch (e) {
      let msg =
        "Could not complete this request. Check your connection and refresh before retrying.";
      if (e.status === 403 && action === "forget")
        msg = "Password incorrect. Your account was kept.";
      if (e.status === 401) {
        setAccount(null);
        setCode("");
        setMode("login");
        msg = "Check your sign-in details or sign in again.";
      }
      if (e.status === 400) msg = "Check the form and try again.";
      if (e.status === 429)
        msg = "Too many requests. Wait a minute before trying again.";
      if (e.status === 503)
        msg = "Cloud storage is unavailable. You can still use a backup file.";
      if (e.status === 409) {
        if (account) {
          setAccount(null);
          setCode("");
          setMode("local");
          msg =
            "The cloud copy or account changed. Reopen cloud sync to compare the latest copies. Nothing was overwritten.";
        } else msg = "This username is unavailable.";
      }
      setAction("");
      setNotice(msg);
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    const data = await api("plan");
    setAccount({ ...data, plan: data.backup ? unpack(data.backup) : null });
    setAction("");
    setMode("sync");
  }
  function connect() {
    run(async () => {
      try {
        await refresh();
      } catch (e) {
        if (e.status !== 401) throw e;
        setMode("login");
      }
    });
  }
  function sign(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      const result = await api(mode, "POST", values);
      setCode(result.recovery || "");
      await refresh();
    });
  }
  function load(e) {
    const selected = e.target.files[0];
    e.target.value = "";
    if (!selected) return;
    setFile(null);
    setNotice("");
    setAction("");
    run(async () => {
      try {
        if (selected.size > limit) throw Error();
        setFile(unpack(JSON.parse(await selected.text())));
        setAction("restore");
      } catch {
        setNotice(
          "Choose a valid Vision64 2027 backup file up to 256 KB. Your draft is unchanged.",
        );
      }
    });
  }
  function transfer(e) {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password");
    run(async () => {
      const { owner, revision } = account || {};
      if (action === "restore" || action === "pull") {
        if (action === "pull") {
          const latest = await api("plan");
          if (latest.owner !== owner || latest.revision !== revision)
            throw { status: 409 };
        }
        const result = replace(action === "restore" ? file : account.plan);
        if (result) {
          setNotice(result);
          return;
        }
        setNotice(
          "Restored in this browser. Open your vision from the home page.",
        );
        setFile(null);
      } else if (action === "forget") {
        await api("account", "DELETE", { owner, revision, password });
        reset();
        setNotice(
          "Account and cloud copy deleted. Your browser draft is unchanged.",
        );
      } else {
        if (action === "push")
          await api("plan", "PUT", {
            owner,
            revision,
            consent: true,
            backup: backup(draft),
          });
        else await api("plan", "DELETE", { owner, revision });
        await refresh();
        setNotice(
          action === "push"
            ? "Cloud copy saved. Future edits stay local until you upload again."
            : "Cloud copy deleted.",
        );
      }
      setAction("");
    });
  }
  const prompts = {
    restore: "Replace this browser draft with the file?",
    pull: "Replace this browser draft with the cloud copy?",
    push: "Save this browser draft to your account and replace any cloud copy?",
    erase: "Permanently delete the cloud copy?",
    forget: "Permanently delete your account, cloud copy and all sessions?",
  };
  const confirms = {
    restore: "Restore file",
    pull: "Restore cloud copy",
    push: "Save to cloud",
    erase: "Delete cloud copy",
    forget: "Delete account",
  };
  return (
    <>
      <button
        className="backup-trigger"
        onClick={() => modal.current.showModal()}
      >
        <Archive size={18} />
        Backups
      </button>
      <dialog
        className="continuity"
        ref={modal}
        aria-labelledby="backup-heading"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <div className="backup-title">
          <h2 id="backup-heading">Backups & sync</h2>
          <button aria-label="Close backups" disabled={busy} onClick={close}>
            <X />
          </button>
        </div>
        <fieldset disabled={busy}>
          {mode === "local" && (
            <>
              <p>
                Keep a copy of your 2027 plan. The file includes your private
                answers in plain text. Store it somewhere safe.
              </p>
              <button
                className="primary"
                disabled={!has}
                onClick={() => download(draft)}
              >
                <Download size={18} />
                Download backup
              </button>
              <label className="pick">
                <Upload size={18} />
                Choose backup file
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={load}
                />
              </label>
              {!file && (
                <>
                  <hr />
                  <h3>Optional account</h3>
                  <p>
                    Move a plan between devices. Signing in never uploads your
                    draft.
                  </p>
                  <button className="text" onClick={connect}>
                    <Cloud size={18} />
                    Open cloud sync
                  </button>
                </>
              )}
            </>
          )}
          {Object.hasOwn(options, mode) && (
            <form key={mode} onSubmit={sign}>
              <h3>{options[mode]}</h3>
              <label>
                Username
                <input
                  name="username"
                  required
                  pattern={"[a-zA-Z0-9_\\-]{3,32}"}
                  minLength={3}
                  maxLength={32}
                  autoComplete="username"
                />
              </label>
              <p>Use 3–32 letters, numbers, underscores or hyphens.</p>
              {mode === "recover" && (
                <label>
                  Recovery code
                  <input
                    name="code"
                    required
                    minLength={64}
                    maxLength={64}
                    autoComplete="off"
                  />
                </label>
              )}
              <label>
                {mode === "recover" ? "New password" : "Password"}
                <input
                  name="password"
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                />
              </label>
              <p>
                Use at least 12 characters. Recovery requires your saved code.
              </p>
              <button className="primary">{options[mode]}</button>
              {Object.entries(options)
                .filter(([k]) => k !== mode)
                .map(([k, v]) => (
                  <button
                    type="button"
                    className="text"
                    key={k}
                    onClick={() => {
                      setNotice("");
                      setMode(k);
                    }}
                  >
                    {v}
                  </button>
                ))}
              <button type="button" onClick={reset}>
                Back to files
              </button>
            </form>
          )}
          {code && (
            <article>
              <h3>Save your recovery code now</h3>
              <p>
                Keep it private. It can reset your password once. This is the
                only time it appears.
              </p>
              <code>{code}</code>
            </article>
          )}
          {account && (
            <>
              <h3>Signed in as {account.username}</h3>
              <p>
                Sync only when you choose a direction. Signing out leaves the
                browser draft on this device.
              </p>
            </>
          )}
          {(file || account) && (
            <>
              <Preview title="This browser" plan={has ? draft : null} />
              <Preview
                title={
                  file
                    ? "Selected backup"
                    : "Cloud copy · revision " + account.revision
                }
                plan={file || account?.plan}
              />
              {account?.updated && (
                <small>
                  Last cloud change {new Date(account.updated).toLocaleString()}
                </small>
              )}
              {account && !action && (
                <>
                  <button
                    className="primary"
                    disabled={!has}
                    onClick={() => setAction("push")}
                  >
                    Upload browser draft
                  </button>
                  {account.plan && (
                    <>
                      <button
                        className="text"
                        onClick={() => setAction("pull")}
                      >
                        Use cloud copy
                      </button>
                      <button onClick={() => setAction("erase")}>
                        Remove cloud copy
                      </button>
                    </>
                  )}
                  <hr />
                  <button
                    onClick={() =>
                      run(async () => {
                        await api("logout", "POST", {});
                        reset();
                        setNotice("Signed out. Browser draft kept.");
                      })
                    }
                  >
                    Sign out
                  </button>
                  <button onClick={() => setAction("forget")}>
                    Remove account
                  </button>
                </>
              )}
              {action && (
                <form onSubmit={transfer}>
                  <h3>{prompts[action]}</h3>
                  {action === "forget" && (
                    <label>
                      Confirm password
                      <input
                        type="password"
                        name="password"
                        required
                        autoComplete="current-password"
                      />
                    </label>
                  )}
                  {["restore", "pull"].includes(action) && has && (
                    <button
                      type="button"
                      className="text"
                      onClick={() => download(draft)}
                    >
                      Download current draft first
                    </button>
                  )}
                  {blocked && ["restore", "pull"].includes(action) && (
                    <p>
                      Local saving is blocked. Resolve the storage warning
                      before restoring.
                    </p>
                  )}
                  <div className="actions">
                    <button
                      type="button"
                      onClick={() => {
                        setAction("");
                        setFile(null);
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      className="primary"
                      disabled={blocked && ["restore", "pull"].includes(action)}
                    >
                      {confirms[action]}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </fieldset>
        <p role="status">{busy ? "Working…" : notice}</p>
      </dialog>
    </>
  );
}
