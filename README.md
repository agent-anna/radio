# DVS Radio — 2/10

This repository hosts the DVS Radio runtime only. The Social Campaign Studio (1/10), master catalogue, dispatch data, radio controls, allowlist, schedule, YouTube intake and shared voice catalogue remain canonical in [agent-anna/home](https://github.com/agent-anna/home).

## Staging

GitHub Pages staging URL: https://agent-anna.github.io/radio/

The custom domain radio.strayd.com is **not** connected yet. Do not add a CNAME or change DNS until the complete handshake passes and Martin explicitly approves cutover.

## Social Maker route\n\n`social/` redirects to the single canonical Social Campaign Studio in `agent-anna/home/social/`. It does not contain a second app or a second set of press/social rules.\n\n## Pages

- `index.html` — public DVS Radio player
- `radio-review.html` — review YouTube intake
- `radio-schedule-admin.html` — schedule editor
- `radio-admin-advanced.html` — advanced radio controls
- `radio-admin.html` — radio admin entry

## Shared data

All JSON is read from the canonical raw URLs in `agent-anna/home/main/strayd/`; the shared neural voice catalogue remains at `home/main/social/voice-data/`. No JSON data is duplicated in this repository. Admin downloads must continue to be uploaded to the original `agent-anna/home/strayd/` paths.

## Artwork

The four sponsor artworks remain in `agent-anna/home/strayd/ads/` and are loaded directly from their canonical raw GitHub URLs. This avoids duplicating artwork and keeps the original files intact.

## Safety

The original Radio files remain in `agent-anna/home` as rollback copies. Do not delete or modify Social 1/10, workflows, broadcast sequence, approvals or schedule as part of this extraction. Domain cutover is a separate, explicitly approved final step.
