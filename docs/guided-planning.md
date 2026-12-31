# Phase 5B · Guided planning for 2027

After Phase 5 and before checklists, reduce the work of turning a vision into an approved plan. The user chooses what matters. AI can offer drafts and explain concerns. The user makes the decisions. This implementation covers 5B.1, [5B.2](user-experience.md#phase-5b2-acceptance), [5B.3](ai-intelligence.md#phase-5b3-plan-review), [5B.4](ai-intelligence.md#phase-5b4-grid-generation), [5B.5](ai-intelligence.md#phase-5b5-review-and-replacement) and 5B.6 recovery. Physical phone and pilot checks remain open.

## 5B.1 · Choose eight pillars

After vision confirmation, show the vision, a live count, optional preset buttons and an equally accessible custom path. Start with zero choices. A tap confirms one name. Opening a chosen name lets the user add notes, rename or explicitly clear it. Preserve drafts, including notes without a name. Reorder without changing IDs. At eight, disable new additions while keeping editing available. Finish only with eight distinct approvals.

Pass when preset, custom and mixed selections work with keyboard and touch layouts from 320px, duplicate names are blocked after Unicode, case and whitespace normalisation, reload preserves progress, and the picker sends no provider requests. Existing plans, backups and sync retain their format. Clearing a pillar keeps linked commitments as drafts for review.

## 5B.2 · Ask what each pillar means

Offer brief, skippable follow-ups using local options and free text. Use prior answers to skip known details. Ask up to three relevant questions per round, including available time where needed. Show editable answers before review.

- Academics might mean exam preparation, study consistency, difficult subjects or time management.
- Spiritual Life might mean reflection, prayer, study, community or something else. Only tailor suggestions to a particular tradition when the user supplies that context.
- Always offer a custom answer. Preserve the person's wording and never preselect an intention.

## 5B.3 · Review inputs together

Block blank names and exact duplicates locally. Ask for clarification on obvious noise. After disclosure and consent, batch semantic review of vision, pillars and relevant notes. Flag likely overlap (Finance and Financial Growth), vague input, or an action entered as a category. For “Buy a laptop”, offer to move the action under a user-chosen pillar. Review misplaced commitments against their pillar too.

Show the affected text, a short reason and a concrete alternative. Allow use suggestion, edit or keep original for subjective feedback. Never silently rewrite, merge or discard input. Recheck corrections, retain unaffected choices and let users continue manually on failure.

### 5B.3 acceptance checks

Check obvious noise, likely overlaps and actions locally. Make the batch review available from the pillar summary and commitment overview. Never send a request on typing or loading. Require explicit sharing, reject malformed and unknown targets, and preserve manual planning on failure. A visible preview must precede saving a correction. Revalidate names and destinations, preserve IDs and untouched approvals, and never replace an occupied slot. A moved action always starts as a draft. Verify cancellation, keyboard operation, narrow screens and mocked provider failures.

## 5B.4 · Generate my 2027 Vision Grid

One opt-in action starts up to eight independently validated batches, one per pillar, with up to eight suggestions per batch. Fill only vacancies. Show progress and partial results under their pillars, allow cancellation and retry only failed batches. The existing single-slot endpoint remains available. Do not loop over 64 single-slot calls.

Each proposed routine, task or outcome needs an actionable title, measurable completion criterion, appropriate frequency, optional cue and realistic effort. Use stated availability, confirm scheduling details locally and preview the busiest week. Spread work across daily, weekly, monthly and yearly periods where appropriate. Do not impose a fixed distribution or treat 64 slots as daily duties.

### 5B.4 acceptance checks

One consented action fills empty slots in up to eight pillar requests. Verify 64 unapproved suggestions, all four periods, budget warnings, protected partial drafts and approvals, per-pillar validation, bounded concurrency, cancellation, reload and retry without re-requesting successful batches. Provider output must never choose a destination or grant approval.

## 5B.5 · Review the grid

Offer edit, reject, replace, add manually and regenerate for a single item or pillar. Show changes before replacing existing work. Preserve confirmed and manually edited items unless explicitly selected for replacement. Review one pillar or the whole grid before explicit bulk approval. Surface duplicates, missing fields and workload conflicts before finalisation. All views share the same stable IDs. Publishing requires eight approved commitments per pillar.

### 5B.5 acceptance checks

Review the whole plan or a pillar. Validate every targeted slot before any approval. Show missing entries, duplicate titles, invalid dates, peak minutes and budget conflicts. Keep approval separate from the final workload acknowledgement. Allow manual editing, confirmed rejection and explicit regeneration selection. Preview old and new entries before applying. Cancellation, failed batches and unchecked entries preserve the originals. Replacements are drafts. Verify touch, keyboard, reload, backup compatibility and provider failure.

## 5B.6 · Reliability and pilot checks

- Use dedicated server credentials and the [provider order](ai-intelligence.md). Disclose recipients and shared fields before each generation or review action. Exclude unrelated answers and history. Never log personal content.
- Define a versioned batch contract with bounded concurrency, response size, cost, timeouts and cancellation. Validate IDs, uniqueness, field lengths, timing and safety. Handle malformed output, rate limits and outages with bounded retries and provider fallback. Explain failures and keep manual entry available.
- Store reviewed results in the user's draft. Reopening, editing or reordering costs no AI call. Ignore stale responses after edits. Never reuse private results across users. Test reload, interrupted batches, backup compatibility and sync conflicts.
- Test keyboard, slow connections, narrow screens and physical phones. Verify real Vercel-to-Render routing and provider fallback with fictional inputs. Distinguish mocked checks from live results.
- Pilot target: under five minutes from starting a vision to approving a meaningful grid. Measure completion time, drop-off, revisions and whether users recognise their priorities. Report observed results separately from the target. Do not rush review to hit the target.

Phase 6 consumes approved schedules only. Keep checklist history compatible with backups and sync.

### 5B.6 acceptance checks

Interrupt generation after at least one pillar. Reload, verify saved drafts and resume only vacant slots with explicit consent. Another tab changing the draft must stop active commitment work without overwriting the newer copy. Reject oversized provider streams before parsing, cancel unused responses, and fall back within the existing request budget. Check provider throttling and manual recovery.

On reload the interface derives remaining work from occupied slots. It never automatically restarts requests or stores a separate AI cache. Unsaved replacement previews are discarded. Each provider envelope is limited to 64 KiB during streaming. If the chain fails after throttling, the server returns 429.

For the pilot, ask participants to plan without coaching on their own phones. Record elapsed time to approval, exit step if incomplete, revision count and whether the plan reflects their priorities. Keep goal text out of notes. Report the completion fraction alongside median time for finishers. No participant results yet.
