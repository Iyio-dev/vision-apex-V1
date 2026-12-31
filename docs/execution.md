# From one grid to four checklists

Store stable plan, pillar and commitment IDs. A commitment holds user-approved wording, kind (routine, task or outcome), success criterion, schedule, effective dates, optional cue and estimated minutes. Keep approval and suggestion provenance separate. Use plan-local calendar dates with a confirmed time zone. Default to the remaining days of 2027, never retroactive obligations.

| View | Example | Counting rule |
| --- | --- | --- |
| Daily | Read after breakfast | One occurrence per scheduled day or named slot. Show only today's due items and explicitly scheduled tasks. |
| Weekly | Practise twice this week | Count distinct completions toward the agreed Monday–Sunday quota, or generate selected weekdays. |
| Monthly | Review project growth | One per month on the agreed date. Clamp day 31 to the last valid day. |
| Yearly | Publish a portfolio by December | One deadline or outcome with explicit user confirmation. |

Use one history for all views. Key occurrences by commitment, local period and slot. Repeated saves are idempotent. Undo reverses one occurrence. Weekly summaries of daily routines never create another task. Flexible quotas appear as remaining work until scheduled or completed. Clip boundary weeks to the plan year. No automatic carryover or silent credit for missed items. Distinguish skipped, completed, upcoming and missed. Show completed over due occurrences, disclose skips and show no data for a zero denominator. Report outcome attainment separately.

Ask before moving dates or changing workload. Compare all scheduled minutes against user-provided availability and surface unknown estimates. Apply revisions prospectively, retain historical wording and prevent duplicate occurrences on sync. Test offline replay, time zone changes, month ends and December rollover.

## Phase 3 scheduling rules

The local draft keys each slot by stable pillar ID and position. Changing a pillar title or notes retains its text but reopens its commitments for review. Changing the main vision reopens all commitments. Reordering preserves approvals. A slot requires distinct wording and a completion criterion. The optional cue is descriptive, with no exact-time collision detection.

Use the confirmed time zone and effective date through December 31. Flexible targets reserve up to one occurrence per available day in partial weeks. Weekly totals include monthly and annual dates and exclude unknown estimates, which are counted separately. The busiest week opens first. Block finalisation if known minutes exceed the weekly budget or fixed dates exceed 24 hours. Acknowledge any missing estimates before finishing. This is a planning estimate. Completion history and checkboxes belong to Phase 6.

## Phase 6 acceptance

Show fixed obligations on their local date and in their own period view. Record flexible weekly work once per local day up to the target. Allow explicit corrections on past dates. Never mark future work. Preserve the old wording for elapsed dates and retain today's recorded result when a slot changes. Keep the same history on reload, JSON restore and manual sync. Test dates around midnight, partial weeks, month ends, skipped work, edits and year rollover.

### Storage and display

Opening checklists initialises history for approved items using their approval dates. Older entries without an effective date start on first opening, clipped to the plan year. Revising a tracked item closes the previous range yesterday or on its last recorded date, whichever is later. Each version stores wording, schedule, inclusive dates and a compact string indexed from 1 January. D means done, S means skipped and a dot means unrecorded. Only explicit marks are persisted. Missed and upcoming states are calculated in the current plan time zone.

Daily shows fixed dates across all frequencies. Weekly shows named weekdays and flexible targets. Monthly and Yearly show their respective commitments. Quotas count distinct local dates. Outstanding flexible slots enter missed totals after the week closes. A skip consumes one slot without earning completion credit. Outcome commitments use explicit confirmation. Phase 7 covers aggregate outcome reporting.

The same version 1 backup envelope permits optional tracking. Prior backups load without it. Manual cloud sync retains revision checks. Deploy the server validator first. The existing 256 KiB file limit applies to history too. Many revisions with long descriptions can reach the limit.

## Phase 7 acceptance

Report scheduled routines and tasks separately from confirmed outcomes by day, week, month, year and pillar. Count each due occurrence once, show skipped and missed counts, and leave zero denominators unscored. Review notes must survive reload and backup. Preview a revised schedule and its workload before explicit confirmation. Preserve today and previous dates. Test clipped weeks, a week spanning two months, edits, undo and long labels on small screens.

### Phase 7 progress and adjustments

Choose Open checklists → View progress. The period selector sets the reporting window across all frequencies. Each fixed obligation counts once on its due date. Flexible work counts on its marked date and unfilled slots on their closing date once expired. Confirmed outcomes have a separate denominator. Skips and misses remain in the denominator. Pillars use stable slot IDs and current pillar names.

Weekly, monthly and yearly reviews support an optional 300-character note keyed by period and its first date. Notes travel in the private draft, manual sync and file backups. They are excluded from AI requests and printable exports. Deploy the updated server validator before the frontend.

Open a pillar and choose Adjust. The existing commitment editor stages a change locally. Confirm commitment opens a workload preview. Apply schedule change is required to save. Revisions start tomorrow in the plan zone, or January 1 before the plan year. After a monthly occurrence falls due, a revision starts next month. Past annual deadlines cannot be reassigned here. Earlier dates retain their prior wording and status. The revised plan requires a fresh workload acknowledgement before finalisation.
