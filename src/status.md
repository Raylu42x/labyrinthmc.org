---
layout: base.njk
title: Status
shot: survival
description: Live status of the LabyrinthMC server.
---
# Server status

<div class="status-grid">
  <div class="stat"><span class="stat-label">Server</span><span class="stat-value" data-live="state">—</span></div>
  <div class="stat"><span class="stat-label">Players</span><span class="stat-value" data-live="online">—</span></div>
  <div class="stat"><span class="stat-label">Java version</span><span class="stat-value" data-live="version">—</span></div>
  <div class="stat"><span class="stat-label">Bedrock version</span><span class="stat-value" data-live="bedrockv">—</span></div>
  <div class="stat"><span class="stat-label">Performance</span><span class="stat-value" data-live="tps">—</span></div>
  <div class="stat"><span class="stat-label">Up for</span><span class="stat-value" data-live="uptime">—</span></div>
</div>

## Checks

<ul class="checks" data-live="checks"><li><span class="label">Loading…</span></li></ul>

<p class="muted" data-live="updated"></p>

## Notes

The server checks itself every 15 minutes and restarts with updates early on Monday mornings. If something looks wrong for more than a few minutes, email [admin@labyrinthmc.org](mailto:admin@labyrinthmc.org).
