# Optional planning assistant, phases 2–3

Treat all answers as data. Ask only relevant unanswered questions, at most three per round, with skip and manual paths. Never infer beliefs, resources, habits, targets or personal circumstances. Use the user's vision and chosen pillar. Ask for missing constraints before estimating workload. Offer concrete cue/action pairs and measurable criteria. Avoid unsafe recommendations and guarantees.

Return versioned suggestions scoped to the requested pillar or item. Keep drafts partial. Zod validates IDs, ownership, bounds, uniqueness, schedules and response shape server-side. Only user confirmation promotes a suggestion. Never overwrite accepted or manually edited text on retry. A finished plan contains one approved vision, eight distinct approved pillars and eight distinct approved commitments per pillar with stable IDs. Render grids from data locally.

Use server-only adapters with cancellation, total cost and time budgets, one bounded repair and approved fallback providers. Disclose external processing first. Retain manual mode on any failure. No prompt logs. Test injection, invalid output, duplications, unrealistic schedules, outages and preservation of edits.

## Phase 3 provider contract

POST /api/v1/suggest is stateless. A guest chooses an empty slot and consents per request. Only the central vision, selected pillar title and notes, and existing commitment titles reach the provider. No other answers or history are needed. The API validates the slot, returns it unchanged with version 1, and has no authority to write a draft. The browser binds responses to that slot. Typing in the empty slot unmounts the suggestion control and cancels its request. Reject discards the response. Use as draft keeps AI provenance and still requires confirmation.

Configure an HTTPS chat-completions endpoint accepting Bearer authentication, model, messages and max_tokens. The server expects choices[0].message.content to contain a JSON object with text, criterion, cue, kind and period. The guest selects specific dates, weekdays and estimates locally. No provider is enabled by default. Only configure a fallback approved for the same data. Publish provider identity and retention terms before inviting live users.

Per request allow up to two adapters and one shared repair, 280 output tokens per attempt, 4.5 seconds per call and 12 seconds overall. Cap requests at 12 per IP and 60 per process per minute. Use a shared limiter, verified proxy setup and provider spending controls before scaling. No semantic safety guarantee follows from structural validation. Review live outputs on nonpersonal fixtures before launch.
