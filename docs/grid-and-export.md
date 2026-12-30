# Grid and export specification
Central 3×3 block: vision at center, eight pillar titles in fixed row-major surrounding positions. Each surrounding 3×3 block maps to the corresponding central pillar, repeats title at its center, and places eight actions in remaining cells. Single source of truth: editing a pillar updates both labels. 81 rendered cells, 64 unique actions. SVG with deterministic geometry, safe text escaping, wrapping, contrast and font sizing. On mobile use zoomable preview and accessible pillar editor. PNG target at least 3000×3000 pixels; PDF vector where feasible, A4/A3 landscape or square layout with safe margins. Preview export and handle long labels without silent clipping; warn and allow shortening if needed. Verify Unicode, fonts, theme parity, offline client-side export after generation, and printed readability. Never send goals to an external image rendering service by default.

Each action slot may represent a habit, task or outcome. Include a central 3×3 overview, eight 3×3 pillar views, the classic 9×9, and accessible lists. Export individual grids, printable daily, weekly, monthly and yearly checklists and a multi-page annual PDF.

## Phase 4 interactive grid

The interactive surface uses native buttons and CSS Grid for keyboard navigation, responsive text wrapping and browser zoom. The SVG export renderer belongs to Phase 8 and should consume the same blocks(draft) model. The full grid has nine blocks in row-major order. The fifth block is the overview. The other eight show the commitments for the corresponding pillar ID. Empty slots are editable after pillar confirmation.

On small screens start with Overview. Full grid supports scrolling and 75–200% zoom. List exposes completion criteria and timing. Iris, Grove and Midnight are local grid preferences. Saved content is independent of the chosen theme.

Modal edits are staged until confirmed. Cancel or Escape discards them. Renaming a pillar reopens its commitments for approval, while a changed central vision reopens all commitments. Text, schedules and slot IDs survive. Undo restores a complete prior snapshot including approvals and workload review status. Keep up to 20 snapshots in memory for the current grid session. Leaving the grid clears undo history.
