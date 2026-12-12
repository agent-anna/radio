const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { filterPlayableEntries, resolveLegacyUrl } = require("../../radio-safety.js");

const song = { id: "STRAYD-ID-001", title: "Approved Song" };
const official = {
  songId: song.id,
  youtubeVideoId: "video-approved",
  source: "official-artist-channel-releases",
  approvalStatus: "official-release",
  approved: true,
  contentVerified: true,
  enabled: true,
  trackType: "official-release",
  durationSeconds: 180
};
const control = {
  enabled: true,
  hidden: false,
  hold: false,
  isDemo: false,
  trackType: "official-release"
};
function playable(entry = {}, track = {}, extra = {}) {
  return filterPlayableEntries({
    songs: [song],
    entries: [{ ...official, ...entry }],
    controls: {
      allowDemos: false,
      tracks: { [song.id]: { ...control, ...track } },
      ...extra
    },
    liveVideoIds: []
  });
}

test("approved, verified official YouTube release is playable", () => {
  assert.equal(playable().length, 1);
});

test("demo classification in radio controls blocks even a mismatched official allowlist entry", () => {
  assert.equal(playable({}, { trackType: "demo" }).length, 0);
  assert.equal(playable({}, { isDemo: true }).length, 0);
  const masterDemo = filterPlayableEntries({
    songs: [{ ...song, sourceType: "demo" }],
    entries: [official],
    controls: { allowDemos: false, tracks: { [song.id]: control } }
  });
  assert.equal(masterDemo.length, 0);
});

test("demo classification in the allowlist blocks playback", () => {
  assert.equal(playable({ trackType: "demo" }).length, 0);
  assert.equal(playable({ approvalStatus: "demo" }).length, 0);
});

test("held or hidden recordings cannot play even when their ON switch is true", () => {
  assert.equal(playable({}, { hold: true }).length, 0);
  assert.equal(playable({}, { hidden: true }).length, 0);
  assert.equal(playable({ hold: true }).length, 0);
});

test("unverified or unapproved YouTube sources cannot play", () => {
  assert.equal(playable({ contentVerified: false }).length, 0);
  assert.equal(playable({ approved: false }).length, 0);
  assert.equal(playable({ enabled: false }).length, 0);
});

test("YouTube video ID is mandatory; audioUrl/mediaUrl cannot bypass the rule", () => {
  assert.equal(playable({ youtubeVideoId: "" }, { mediaUrl: "https://example.test/audio.mp3", audioUrl: "https://example.test/audio.mp3" }).length, 0);
});

test("live and upcoming videos are excluded", () => {
  assert.equal(playable({ isLive: true }).length, 0);
  assert.equal(playable({ liveStatus: "is_upcoming" }).length, 0);
  const result = filterPlayableEntries({
    songs: [song],
    entries: [official],
    controls: { allowDemos: false, tracks: { [song.id]: control } },
    liveVideoIds: ["video-approved"]
  });
  assert.equal(result.length, 0);
});

test("artist-confirmed channel uploads require verification and an approved source", () => {
  const selected = {
    ...official,
    source: "artist-confirmed-channel-upload",
    approvalStatus: "artist-selected",
    trackType: "artist-confirmed-channel-upload"
  };
  assert.equal(playable(selected).length, 1);
  assert.equal(playable({ ...selected, contentVerified: false }).length, 0);
});

test("demos remain blocked when allowDemos is absent or false", () => {
  const demo = { ...official, trackType: "demo" };
  assert.equal(playable(demo, { trackType: "demo" }).length, 0);
  const withoutSetting = filterPlayableEntries({
    songs: [song],
    entries: [official],
    controls: { tracks: { [song.id]: control } }
  });
  assert.equal(withoutSetting.length, 1);
});

test("duplicate sources for the same song produce one playlist entry", () => {
  const second = { ...official, youtubeVideoId: "video-second" };
  const result = filterPlayableEntries({
    songs: [song],
    entries: [official, second],
    controls: { allowDemos: false, tracks: { [song.id]: control } }
  });
  assert.equal(result.length, 1);
});

test("legacy catalogue artwork and portal links resolve through the shared Links and Rights Bible", () => {
  const links = [
    "- Legacy artist portal prefix: https://martinstrayd.github.io/artist/",
    "- Canonical artist portal base: https://strayd.com/",
    "- Legacy artwork prefix: https://martinstrayd.github.io/artist/store-art/",
    "- Canonical artwork base: https://raw.githubusercontent.com/martinstrayd/artist/main/store-art/"
  ].join("\n");
  assert.equal(
    resolveLegacyUrl("https://martinstrayd.github.io/artist/store-art/cover.jpg", links),
    "https://raw.githubusercontent.com/martinstrayd/artist/main/store-art/cover.jpg"
  );
  assert.equal(
    resolveLegacyUrl("https://martinstrayd.github.io/artist/song.html", links),
    "https://strayd.com/song.html"
  );
  assert.equal(resolveLegacyUrl("https://example.test/cover.jpg", links), "https://example.test/cover.jpg");
  const html = fs.readFileSync("index.html", "utf8");
  assert.ok(html.includes("bible/references/STRAYD-LINKS-AND-RIGHTS.md"));
  assert.ok(html.includes("resolveLegacyUrl(value,linksAndRights)"));
});

test("public player loads the safety filter and has no direct audio/video fallback", () => {
  const html = fs.readFileSync("index.html", "utf8");
  assert.ok(html.includes('<script src="./radio-safety.js"></script>'));
  assert.ok(html.includes("DVSRadioSafety.filterPlayableEntries"));
  assert.ok(!html.includes("if(song.mediaUrl)"));
  assert.ok(!html.includes("media.src=song.mediaUrl"));
  assert.ok(!html.includes("c.mediaUrl||c.audioUrl"));
});

test("operations UI marks demos, holds and hidden tracks blocked", () => {
  const admin = fs.readFileSync("radio-admin-advanced.html", "utf8");
  assert.ok(admin.includes("DEMO - BLOCKED"));
  assert.ok(admin.includes("ON HOLD - BLOCKED"));
  assert.ok(admin.includes("HIDDEN - BLOCKED"));
  assert.ok(admin.includes("controls.allowDemos!==true"));
});
