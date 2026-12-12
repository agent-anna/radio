# DVS Radio — 2/10

This repository hosts the DVS Radio runtime only. The Social Campaign Studio (1/10), master catalogue, dispatch data, radio controls, allowlist, schedule, YouTube intake and shared voice catalogue remain canonical in [agent-anna/home](https://github.com/agent-anna/home).

## Staging

GitHub Pages staging URL: https://agent-anna.github.io/radio/

The custom domain radio.strayd.com is **not** connected yet. Do not add a CNAME or change DNS until the complete handshake passes and Martin explicitly approves cutover.

## Social Maker route

`social/` redirects to the single canonical Social Campaign Studio in `agent-anna/home/social/`. It does not contain a second app or a second set of press/social rules.

## Pages

- `index.html` — public DVS Radio player
- `radio-review.html` — review YouTube intake
- `radio-schedule-admin.html` — schedule editor
- `radio-admin-advanced.html` — advanced radio controls
- `radio-admin.html` — radio admin entry

## Shared data

All JSON is read from the canonical raw URLs in `agent-anna/home/main/strayd/`; the shared neural voice catalogue remains at `home/main/social/voice-data/`. No JSON data is duplicated in this repository. Admin downloads must continue to be uploaded to the original `agent-anna/home/strayd/` paths.

## Artwork

The four sponsor artworks remain in `agent-anna/home/strayd/ads/` and are loaded directly from their canonical raw GitHub URLs. This avoids duplicating artwork and keeps the original files intact.

## Playback safety

Public playback is YouTube-only. The player requires an approved, content-verified YouTube video, an enabled radio track, and no hold or hidden flag. Demo tracks are blocked while `allowDemos` is false (the default). There is no direct MP3/audio-file playback fallback. Regression tests cover these rules.

## Extraction and domain status

The original Radio files remain in `agent-anna/home` as rollback copies. The home copies should redirect to this runtime rather than remain independent players or admin tools. Domain cutover is separate: GitHub Pages staging remains canonical until DNS/HTTPS are verified and Martin explicitly approves the switch.
