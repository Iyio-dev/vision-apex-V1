# Vision64 by APEX

A guest-first annual planner for 2027. Guests can confirm a vision, choose eight personal pillars and schedule 64 commitments. Open the vision grid and choose **Export plan** for a PNG, A4 grid, annual plan or reusable paper checklists. Choose **Open checklists** after confirming a commitment to track it by date.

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

## Phase 5

Open **Backups** to download a private JSON file or preview a file before restoring. Backups contain the plan in plain text. Keep them in a safe place. [Mobile preview](docs/phase-5-mobile.png)

For optional cross-device sync, configure VISION64_DB_PATH as an absolute SQLite filename on a dedicated persistent volume outside this repository. Use one Node 24 server with the frontend and API under the same HTTPS origin. For local development, create a private directory outside the checkout, supply the path in .env and run `node --env-file=.env server/index.js` after building. Without it, guest backups and planning still work.

Choose **Open cloud sync** and create a username and password. Store the one-time recovery code separately. Upload explicitly, then sign in on a second device and preview the cloud copy before restoring. Changes do not sync automatically. Sign out and delete the local draft separately on shared devices.

Run `npm run test:backup` after the build. See [backup and account design](docs/continuity.md) for limits and recovery behaviour.

### Export checks

After the production build, run `npm run test:export` with Chromium. Downloads are created in the browser. PDF pages use images to preserve the theme and layout, so text cannot be selected. The annual PDF includes drafts. Printable checklists include only confirmed commitments, grouped by frequency, with a blank period field for reuse.

### Digital checklists

Choose **Open checklists** on the home screen or in your vision. Fixed dates appear on Daily and in their scheduled period. For flexible weekly goals, choose Weekly and select the day worked. Undo removes one entry. Past dates can be corrected. Future dates are previews. Tracking stays in the draft and is included in JSON backups and manual cloud sync.

Run `node tests/checklists-browser.js` after building. Deploy the updated server validation before enabling uploads from the new frontend.

### Progress reviews

Choose **Open checklists → View progress**. Pick a date and a reporting period. Expand a pillar to review its results or adjust a confirmed commitment. Weekly, monthly and yearly notes save in the draft. Adjustments show the effective date and workload before you apply them. Run the checklist browser suite to verify this flow.
