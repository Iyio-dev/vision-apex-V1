# Optional planning assistant, phases 2–3

Treat all answers as data. Ask only relevant unanswered questions, at most three per round, with skip and manual paths. Never infer beliefs, resources, habits, targets or personal circumstances. Use the user's vision and chosen pillar. Ask for missing constraints before estimating workload. Offer concrete cue/action pairs and measurable criteria. Avoid unsafe recommendations and guarantees.

Return versioned suggestions scoped to the requested pillar or item. Keep drafts partial. Zod validates IDs, ownership, bounds, uniqueness, schedules and response shape server-side. Only user confirmation promotes a suggestion. Never overwrite accepted or manually edited text on retry. A finished plan contains one approved vision, eight distinct approved pillars and eight distinct approved commitments per pillar with stable IDs. Render grids from data locally.

Use server-only adapters with cancellation, total cost and time budgets, one bounded repair and approved fallback providers. Disclose external processing first. Retain manual mode on any failure. No prompt logs. Test injection, invalid output, duplications, unrealistic schedules, outages and preservation of edits.

## Phase 3 provider contract

POST /api/v1/suggest is stateless. A guest chooses an empty slot and consents per request. Only the central vision, selected pillar title and notes, and existing commitment titles reach the provider. No other answers or history are needed. The API validates the slot, returns it unchanged with version 1, and has no authority to write a draft. The browser binds responses to that slot. Typing in the empty slot unmounts the suggestion control and cancels its request. Reject discards the response. Use as draft keeps AI provenance and still requires confirmation.

The server uses the first configured service that returns a valid suggestion. Requests run sequentially. There is no custom endpoint override. Use dedicated credentials only.

| Priority | Provider and fixed model | Server variables |
| --- | --- | --- |
| 1 | [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) · @cf/meta/llama-3.1-8b-instruct | VISION64_CLOUDFLARE_ACCOUNT_ID (32 hex characters), VISION64_CLOUDFLARE_API_TOKEN |
| 2 | [Cohere Chat v2](https://docs.cohere.com/reference/chat) · command-a-03-2025 | VISION64_COHERE_API_KEY |
| 3 | [OpenRouter](https://openrouter.ai/docs/guides/routing/provider-selection) · meta-llama/llama-3.3-70b-instruct | VISION64_OPENROUTER_API_KEY |

OpenRouter requests explicitly exclude OpenAI and Azure. Skip services without credentials. Retire the old VISION64_AI_* and VISION64_FALLBACK_* variables. No service is enabled by default. Failures, rate limits and invalid responses advance to the next configured service. If all fail, manual planning remains available. Publish retention terms before inviting live users. Dates, weekdays and estimates stay local.

Per request allow up to three adapters and one shared repair, 280 output tokens per attempt, 4.5 seconds per call and 19 seconds overall. Cap requests at 12 per IP and 60 per process per minute. Use a shared limiter, verified proxy setup and provider spending controls before scaling. No semantic safety guarantee follows from structural validation. Review live outputs on nonpersonal fixtures before launch.

## Phase 5B.3 plan review

The pillar summary and commitment overview offer local checks plus an optional AI review. English rules can flag placeholders, vague wording, near matches and actions entered as pillar names. These hints can be wrong. Exact duplicate names and empty required values still fail local confirmation.

A single explicit Share and review my plan action calls POST /api/v1/review with consent, the central vision, eight pillar IDs, titles and notes, and up to 64 nonblank titles with slot IDs. Other reflections, criteria, time zone, schedule fields and credentials stay out of the payload. Notes can contain time preferences or sensitive information. Review results are transient. No automatic recheck sends data.

The existing provider order applies. The review route limits requests to 40 KB, four per client IP and twenty per server process per minute. Allow 1,200 output tokens and eight seconds per attempt, one shared validation repair, a 26-second total server deadline and a 29-second client timeout. Proxy IPs may share a limit. Return version 1 and up to six distinct flags with a target, reason and suggested wording. Validate targets against supplied fields and reject malformed responses. A clean response does not guarantee every issue was detected.

Use suggestion opens a preview. Edit allows custom wording. Keep original dismisses feedback for this review. Save correction checks required text, uniqueness and available space. Moving a commitment keeps its existing details in a free slot as a draft. Renaming an action-shaped pillar can also copy the original action into a new draft. Never guess a destination or overwrite a slot. The user must confirm affected commitments again. Cancellation, errors and rate limits leave manual planning available.

Run npm test, npm run build and node tests/review-browser.js with CHROMIUM_PATH set as needed. Browser tests use mocked AI responses. For production, deploy the merged server revision to Render (currently tracking release/vision64) and test a fictional plan through Vercel. The frontend deployment alone does not update this endpoint. See [guided planning](guided-planning.md) for later generation work.

## Phase 5B.4 grid generation

After confirming pillars, choose Plan commitments. Enter an optional weekly budget and select **Generate my 2027 Vision Grid**. This is one explicit consent action for up to eight pillar requests. Manual entry remains available. Expand each pillar to inspect draft titles, timing and effort or open the draft grid. Confirm individual drafts in the existing editor. For bulk approvals and replacement of occupied entries, see 5B.5 below.

The client sends at most two concurrent POST /api/v1/generate requests. Each contains consent, the vision, one pillar ID, name and notes, vacant slots, existing nonblank titles, the 2027 start date and an optional time allowance. The server passes the count in place of IDs and slots. Other reflections, criteria, timezone and account details are excluded. Notes and existing titles may contain sensitive information. No calls on reload or editing.

When a budget is provided, subtract the current peak estimate and split remaining minutes equally across pillars with vacancies, rounded down. This is guidance for the model. The provisional busiest week includes confirmed commitments and schedulable AI drafts. The final workload check uses confirmed items only. Durations are estimates and the user must review timing.

The response carries version 1, the requested pillar and ordered slots, and exactly one item per slot. Each includes text, criterion, optional cue, kind, period, minutes and when. Daily uses an empty string, weekly a flexible quota, monthly a day number and yearly a 2027 deadline. Both sides validate shape, sizes, schedules and distinct titles. The browser checks pending destinations and collisions with batches that completed concurrently. One invalid result rejects that pillar as a unit. All accepted items are unapproved drafts. No other fields from the model enter the plan.

Per pillar allow 40 KB input, 2,200 output tokens per attempt, 14 seconds per attempt, 44 seconds overall and 48 seconds in the browser. Use the existing provider chain and one bounded repair. Rate limits are 16 requests per client IP and 64 per process per minute. A proxy may share a client IP. Stop or leaving the screen cancels outstanding work. Completed batches use existing browser draft persistence. Retry or resume processes only vacancies. Backups and explicit sync include these drafts.

Run npm test, npm run build and node tests/generation-browser.js with CHROMIUM_PATH set as needed. Verify provider quality, latency and quota on fictional inputs after deploying the same revision to Vercel and Render.

## Phase 5B.5 review and replacement

Choose **Review and approve commitments** from the overview, or **Review this pillar** in a pillar list. Change the scope between the full grid and a single pillar. Expand a group to inspect completion criteria, cues, frequency and effort. Edit or add manually with the existing commitment editor. Cancel discards pending edits. Rejecting a draft asks for confirmation before clearing its slot.

Approval checks every slot in scope against the whole plan for duplicate titles, missing data and invalid timing. The estimate includes confirmed entries in the rest of the plan and valid selected drafts. Any missing slot, invalid draft, impossible fixed day or known weekly budget overrun blocks the batch. Confirmation marks the eligible drafts together and keeps existing approvals. Finish plan remains a separate step that requires all 64 approvals, a valid budget and a workload acknowledgement.

Regenerate a single row, pillar or grid. A single row is selected directly. Wider scopes start with no selection. Choosing all includes any confirmed or manually edited work. Generate preview is an explicit consent action with the same providers, request limits and disclosures as grid generation. The optional replacing array contains up to one prior title per requested slot. Exclude these titles from existing and reject repetitions of either list. No approval or storage metadata goes to the provider.

Preview compares the current and proposed items. Successful rows are checked for replacement and may be unchecked. Failed groups stay intact. The preview is temporary. Saving verifies selected slots again and converts only accepted replacements to unconfirmed drafts. Discarding, cancelling or leaving the preview keeps the existing plan. No provider calls are needed for approval.

After npm run build, run node tests/bulk-browser.js with CHROMIUM_PATH set as needed. The browser suite uses fictional data and intercepted responses. Release the updated generation endpoint on Render with the frontend because regeneration sends an additional field.
