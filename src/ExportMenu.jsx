import React, { useState } from "react";
import { Download } from "lucide-react";
const options = [
  ["png", "Grid image · PNG"],
  ["grid", "Grid · PDF"],
  ["annual", "Annual plan · PDF"],
  ["checklists", "Checklists · PDF"],
];
export function ExportMenu({ draft, count }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function run(type, element) {
    if (busy) return;
    setBusy(true);
    setMessage("Preparing your download…");
    const style = getComputedStyle(element.closest(".atlas"));
    const colors = Object.fromEntries(
      ["base", "center", "ink-grid", ..."abcdefgh"].map((k) => [
        k,
        style.getPropertyValue("--" + k).trim(),
      ]),
    );
    try {
      const { saveExport } = await import("./exports");
      await saveExport(draft, colors, type);
      setMessage("Download requested. Check your browser’s downloads.");
    } catch {
      setMessage(
        "Export failed. Close other tabs to free memory and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="export-panel">
      <summary>
        <Download size={17} /> Export plan
      </summary>
      <p>
        Download the full grid in your current theme. The annual plan adds
        details for each pillar. Checklists group confirmed commitments by
        frequency.
      </p>
      <div className="tools">
        {options.map(([type, label]) => (
          <button
            type="button"
            key={type}
            disabled={busy || (type === "checklists" && !count)}
            onClick={(e) => run(type, e.currentTarget)}
          >
            {label}
          </button>
        ))}
      </div>
      {!count && <p>Confirm a commitment to unlock checklists.</p>}
      <p role="status">{message}</p>
    </details>
  );
}
