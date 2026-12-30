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
