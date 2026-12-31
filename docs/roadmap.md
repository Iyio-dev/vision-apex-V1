# 2027 release plan

Each phase gets a reviewable PR, tests and a short context recap. Phase numbers describe scope, not a release promise.

| Phase | Acceptance criteria |
| --- | --- |
| 0 · Product | The specifications agree on one year, one vision, eight pillars, 64 commitments and four checklist periods. |
| 1 · Foundation | A guest can inspect an example, enter a nonblank main vision, skip optional reflections, go back, review, confirm, resume after reload and delete. Editing invalidates confirmation. Warn when saving fails. No personal text leaves the browser. Test keyboard, 320px through desktop, production build and /api/health. |
| 2 · Pillars | Save incomplete sets. Ask only missing questions relevant to the named pillar. Allow rename, reorder and rejection. Require eight distinct confirmed pillars to finish. |
| 3 · Commitments | Preserve user text. Validate exactly eight approved items per pillar before publishing the full grid. Confirm timing and completion criteria. Review time conflicts. Test malformed responses, duplicates, cancellation, timeout and manual completion. |
| 4 · Presentation | One model drives 81 cells, 3×3 detail views and accessible lists. Edits update both labels. Verify undo, mobile zoom and contrast. |
| 5 · Continuity | Guests can export and restore versioned data without signing in. Optional accounts sync only after consent. Test isolation, conflict resolution, deletion and recovery. |
| 5B · [Guided planning](guided-planning.md) | Verify local pillar choices, tailored questions, explainable review, one-action generation, explicit approval and recovery in six increments before execution. |
| 6 · Execution | Verify all four periods, selected weekdays, weekly quotas, deadlines, undo, missed dates and year boundaries without duplicate credit. |
| 7 · Review | Separate scheduled adherence from confirmed outcomes. Display by pillar and period. Schedule changes preserve historical records. |
| 8 · Export | Check high-resolution PNG, PDF and printable checklists against edited plans, long text and actual page margins. |
| 9 · Pilot | Verify privacy, CI, production smoke tests, pilot findings and rollback before public launch. |

Use [product scope](product-vision.md), [interview](user-experience.md) and [schedule rules](execution.md) for decisions.

### Phase 8 · Export acceptance

Generate a full 9×9 PNG, A4 grid PDF, annual PDF with details by pillar and reusable checklists by period. Reflect current edits, order and theme. Distinguish drafts and blank slots. Include only approved commitments in checklists. Keep personal content in the browser. Verify long words, page margins, empty states and narrow screens. These paper checklists do not record completion history.
