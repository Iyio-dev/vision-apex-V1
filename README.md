# Vision64 by APEX

A guest-first annual planner for 2027. Guests can confirm a vision, choose eight personal pillars and schedule 64 commitments. Checklists, sync and exports are [planned](context/proposed-features.md).

Use Node 24 and npm. Run `npm ci`, then `npm run dev` for the frontend. Run `npm run build` and `npm start` to serve the built site and GET /api/health on PORT (default 3000). Drafts stay in the current browser and origin. Clearing site storage removes them.

Run `npm test` for unit and endpoint checks. After building, run `npm run test:browser` with Chromium installed at /usr/bin/chromium or set CHROMIUM_PATH.

Contributors start with [AGENTS.md](AGENTS.md) and [context](context/). See the [roadmap](docs/roadmap.md).

## Phase 3

After finishing the pillars, select **Plan commitments**. Enter a weekly time budget, open a pillar, and choose one of its eight slots. Confirm each commitment, review the busiest weeks, then finish the plan. [Mobile example](docs/phase-3-mobile.png).

Manual planning requires no keys. The server tries Cloudflare Workers AI, Cohere and OpenRouter in order, skipping unconfigured services. For optional suggestions, supply dedicated Vision64 server variables from .env.example and start the built server with `node --env-file=.env server/index.js`. Vite forwards /api requests to port 3000 in development. See [AI setup and limits](docs/ai-intelligence.md). Never put provider keys in VITE variables.

## Phase 4

After confirming the eight pillars, select **Open vision grid** from your vision or commitment overview. Choose Full grid, Overview, Pillar or List. Tap a cell to edit it. Undo restores up to 20 changes while the grid remains open. Review the schedule before finalising edited plans.

[Full grid example](docs/phase-4-desktop.png) · [Phone overview](docs/phase-4-mobile.png)

Run `npm run test:grid` after the build using the same Chromium setup as the guest flow.
