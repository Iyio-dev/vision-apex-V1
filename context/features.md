# Existing features

Phase 1 includes the 2027 landing page, fictional example grid, guest interview with one required vision and three optional reflections, review, editing, confirmation, local resume and confirmed deletion. Storage failures show warnings. Express serves the build and GET /api/health. Guest planning requires no account.

Phase 2 adds eight initially blank pillars after vision confirmation. Guests can name, annotate, reorder, clear and confirm them. Optional follow-ups use local English keyword rules with a free-text fallback. Partial drafts resume in the same browser. Phase 1 answers are preserved. Completion requires eight distinct approvals.

Phase 3 adds 64 slots, individual approvals, completion criteria, optional cues, daily/weekly/monthly/yearly scheduling and weekly workload review. Optional server-side AI suggests one empty slot with explicit consent. Provider order is Cloudflare Workers AI, Cohere, then OpenRouter (Meta Llama only). Manual entry works without provider credentials. See Phase 6 for checklists.

Phase 4 adds an editable 9×9 grid, 3×3 overview, individual pillar grids and mobile list. All views use the same pillar IDs and commitment slots. Includes zoom, three saved theme choices and 20-step session undo. See Phase 8 for downloads.

Phase 5 adds JSON backup, validated preview and restore, optional username accounts, one-time recovery codes, explicit upload and pull, revision checks and separate local, cloud and account deletion. See [continuity](../docs/continuity.md).

Phase 5B.1 adds 18 local pillar suggestions alongside custom names. Selecting a suggestion confirms that name. No defaults or provider calls. Existing choices open for editing, and the count tracks distinct approvals. [Guided planning](../docs/guided-planning.md) describes later increments.

Phase 5B.2 adds optional local follow-ups for every preset and custom titles. Select priorities and time, edit notes, skip or revisit any pillar. Saved changes preserve commitment text and require reapproval only for the changed pillar. See [interview behaviour](../docs/user-experience.md#phase-5b2-acceptance).

Phase 5B.3 adds local hints and an optional [AI plan review](../docs/ai-intelligence.md#phase-5b3-plan-review) on the pillar and commitment overviews. Preview, edit or keep the original. Moving an action requires an explicit destination with room for a draft.

Phase 5B.4 adds [one-action grid generation](../docs/ai-intelligence.md#phase-5b4-grid-generation) in Plan commitments. Each completed pillar adds only missing AI drafts, with progress, stop, retry and a provisional workload preview. No automatic approvals. Existing manual entry and single suggestions remain available.

Phase 5B.5 adds [bulk approval and regeneration](../docs/ai-intelligence.md#phase-5b5-review-and-replacement) from the commitment overview and individual pillar lists. Review one pillar or the full grid before approval. Replacements require selection, preview and explicit save. The final workload check still applies.

Phase 5B.6 adds partial grid recovery after reload, cross-tab protection in commitment planning, streamed provider response limits and clearer throttling feedback.

Phase 8 adds a 3000 × 3600 PNG, A4 grid PDF, nine-page annual plan and printable checklists under **Export plan**. Generated locally from the current grid. Only approved items appear on checklists. Digital history is described below.

Phase 6 adds [digital checklists](../docs/execution.md) on the home and vision screens for approved commitments. Track by local date, skip, correct, undo and review missed work. Local history survives schedule revisions, JSON restore and explicit cloud sync.

Phase 7 adds progress by period and pillar, separates confirmed outcomes from scheduled actions, stores review notes and previews prospective changes. See [execution rules](../docs/execution.md).
