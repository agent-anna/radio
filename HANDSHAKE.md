# DVS Radio 2/10 — migration handshake and sign-off

**No domain cutover and no source deletion until every required check is complete.**

## A. Package integrity

- [ ] Target repository is `agent-anna/radio` (or the owner-approved equivalent).
- [ ] Target contains the Radio HTML pages, README, migration manifest, handshake and root CNAME. Sponsor artwork remains in `agent-anna/home` and is referenced remotely; no artwork is copied into this repository.
- [ ] Public player is at root as `index.html`.
- [ ] The four Radio management pages are present: `radio-admin.html`, `radio-admin-advanced.html`, `radio-schedule-admin.html` and `radio-review.html`.
- [ ] Every sponsor artwork URL used by the public player resolves from the canonical `agent-anna/home/main/strayd/ads/` folder. No local `assets/ads/` dependency is expected.
- [ ] No catalogue, campaign, Radio controls, allowlist, schedule, YouTube intake or shared voice JSON was copied into the new repository.
- [ ] Existing shared JSON files and workflows remain in `agent-anna/home`.
- [ ] No source files in `agent-anna/home` were deleted or moved.

## B. Startup and accessibility

- [ ] JavaScript syntax check passes on the target `index.html`.
- [ ] All five required startup data inputs load from their canonical `agent-anna/home` URLs.
- [ ] Optional YouTube intake loads when available and does not block startup when unavailable.
- [ ] The Single of the Day artwork and title load.
- [ ] Full Screen control works.
- [ ] TUNE IN control works.
- [ ] Country selector and rotary dial work with keyboard and touch.
- [ ] Pre-selection receiver static is audible and comfortably present.
- [ ] Country-selection tuning sound is clearly quieter than the receiver static and is not startling or advertisement-loud.
- [ ] Master music/presenter volume remains independent of the dial sound effects.

## C. TTS — real-device tests required

- [ ] Desktop Edge: presenter intro is audible.
- [ ] Android Chrome: presenter intro is audible after tapping TUNE IN.
- [ ] Android Edge: presenter intro is audible after tapping TUNE IN.
- [ ] iPhone Safari: presenter intro is audible after tapping TUNE IN.
- [ ] iPad Safari, if available: presenter intro is audible after tapping TUNE IN.
- [ ] A country with a supported local voice selects a suitable installed voice.
- [ ] If the device voice list is initially empty, the browser default voice still speaks.
- [ ] Voice completion returns to music without stalling or skipping the broadcast.

A syntax check is not a mobile playback test. Mark each device only after listening to the actual presenter intro.

## D. Broadcast sequence — preserve the agreed 2/10 plan

- [ ] Single of the Day presenter intro and artwork appear first.
- [ ] Supporting songs 1, 2 and 3 play.
- [ ] The middle break triggers only after the third supporting song (`supportCount === 3`).
- [ ] Middle break recaps the previous three songs, includes the TikTok spotlight, announces the next song and asks listeners to stay for the Single of the Day.
- [ ] Supporting songs 4, 5 and 6 play.
- [ ] One platform promo plays after the six supporting songs.
- [ ] TikTok is excluded from the end-of-cycle promo rotation because it already has the middle-break spotlight.
- [ ] Radio returns to the Single of the Day and repeats the agreed cycle.
- [ ] Empty supporting plan uses the existing shuffled, no-repeat fallback.
- [ ] Manual date selection and the Asia/Bangkok daily changeover remain intact.
- [ ] No campaign or schedule values were changed just to make the test pass.

## E. 1/10 ↔ 2/10 data handshake

- [ ] Radio reads the master catalogue from the existing `agent-anna/home` URL.
- [ ] Radio reads the current 1/10 dispatch directly from `agent-anna/social/campaign-output/manual-groq-preview.json` (draft feed during integration testing).
- [ ] Radio reads controls and allowlist from the existing `agent-anna/home` URLs.
- [ ] Radio reads the schedule from the existing `agent-anna/home` URL.
- [ ] Radio reads the shared voice catalogue directly from `agent-anna/social/voice-data/edge-tts-voices.json`.
- [ ] A fresh 1/10 dispatch update is visible to Radio without copying the dispatch file or maintaining a duplicate in Radio.
- [ ] The `dahl-dispatch.yml` workflow still reads and writes `strayd/radio-schedule.json` in `agent-anna/home`.
- [ ] The Radio admin controls page reads the canonical controls/catalogue/intake/allowlist files from `agent-anna/home`.
- [ ] The schedule manager reads the canonical schedule/catalogue/allowlist/controls files from `agent-anna/home`.
- [ ] The backstage review page reads the canonical catalogue and intake from `agent-anna/home`.
- [ ] Admin downloads are uploaded back to the original `agent-anna/home/strayd/` JSON paths.
- [ ] No duplicate JSON data store exists in `agent-anna/radio`.
- [ ] Missing optional YouTube intake does not prevent startup.

## F. Domain cutover — final gate

- [ ] All sections A–E are complete.
- [ ] New repository is serving correctly over HTTPS at its GitHub Pages URL.
- [ ] Target root `CNAME` contains `radio.strayd.com`; verify the GitHub Pages custom-domain setting and DNS separately before sign-off.
- [ ] Martin explicitly approves the cutover.
- [ ] Only then transfer `radio.strayd.com` by changing the CNAME/Pages assignment.
- [ ] Confirm `https://radio.strayd.com/` serves the new repository.
- [ ] Confirm all canonical JSON feeds still load from `agent-anna/home`.
- [ ] Keep the old `agent-anna/home/strayd/radio.html`, all shared JSON and workflows as rollback copies.

## Sign-off

**Technical preparation**

- Prepared by: ChatGPT
- Source repository: `agent-anna/home`
- Target repository: `agent-anna/radio`
- Manifest version: 1
- Preparation status: [ ] Ready for target repository creation

**Real-device and broadcast acceptance**

- Desktop playback verified: [ ] Yes  [ ] No
- Android TTS verified: [ ] Yes  [ ] No
- iOS TTS verified: [ ] Yes  [ ] No
- Broadcast sequence verified: [ ] Yes  [ ] No
- 1/10 ↔ 2/10 data handshake verified: [ ] Yes  [ ] No

**Owner approval**

- Martin's approval to cut over domain: [ ] Approved  [ ] Not approved
- Approved date/time:
- Notes:

**Final status:** [ ] NOT SIGNED OFF — keep the existing live radio in place.
