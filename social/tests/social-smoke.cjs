const { chromium } = require("playwright");
const fs = require("node:fs/promises");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0" });
  const page = await context.newPage();
  const errors = [];
  const failedRequests = [];
  page.on("requestfailed", request => failedRequests.push({url:request.url(),error:request.failure()?.errorText}));
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto("http://127.0.0.1:8000/social/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(7000);
    const bootDiagnostics = await page.evaluate(() => ({catalogue:document.querySelector("#catalogueCount")?.textContent,source:document.querySelector("#sourceStatus")?.textContent,voice:document.querySelector("#voiceStatus")?.textContent}));
    if (!/Catalogue:\s*124 songs/.test(bootDiagnostics.catalogue || "")) throw new Error("Catalogue loading failed: " + JSON.stringify({bootDiagnostics,errors,failedRequests}));
    const sourceDiagnostics = await page.evaluate(() => ({source:document.querySelector("#sourceStatus")?.textContent,video:document.querySelector("#videoCount")?.textContent,refs:document.querySelector("#referenceStatus")?.innerText}));
    const gallery = page.locator("#songGrid .record-card");
    const galleryCount = await gallery.count();
    if (galleryCount !== 124) throw new Error("Visual record gallery should show all 124 songs; found " + galleryCount);
    const initialSongId = await page.locator("#songSelect").inputValue();
    const firstCard = gallery.nth(0);
    const firstTitle = await firstCard.locator(".record-title").innerText();
    await firstCard.locator("img").click();
    if ((await page.locator("#songDetails h3").innerText()) !== firstTitle) throw new Error("Clicking record artwork did not select that song.");
    if ((await firstCard.getAttribute("aria-pressed")) !== "true") throw new Error("Selected artwork card did not announce its selected state.");
    const firstPressCopy = await page.locator("#pressEditor").inputValue();
    const firstDjCopy = await page.locator("#djIntro").inputValue();
    if (!firstPressCopy.includes(firstTitle) || !firstDjCopy.includes(firstTitle)) throw new Error("Selecting a new song did not rebuild the press release and DJ intro for that exact song.");
    const fallbackChecks = await page.evaluate(() => {
      const ids = ["tiktok","instagram","x","facebook","reels","shorts","youtube"];
      const limits = {tiktok:5,instagram:5,x:2,facebook:5,reels:5,shorts:5,youtube:5};
      const minimums = {tiktok:3,instagram:3,x:2,facebook:3,reels:3,shorts:3,youtube:3};
      const tags = Object.fromEntries(ids.map(id => {
        const text = document.querySelector("#asset_"+id)?.value || "";
        return [id, (text.match(/#[A-Za-z0-9_]+/g) || []).length];
      }));
      const press = document.querySelector("#pressEditor")?.value || "";
      const editorial = press.split("DISCOVER STRAYD")[0];
      const words = (editorial.match(/\b[\w’'-]+\b/g) || []).length;
      return {tags,limits,minimums,words,hasArtistHeading:press.includes("FOUR DECADES OF MUSIC. ONE INDEPENDENT ARTIST."),hasSingleHeading:press.includes("THE SINGLE OF THE DAY: A DAILY REASON TO LISTEN"),hasRadio:press.includes("more than 10 global radio stations"),hasPresenter:press.includes("Presented by Veg Anna, The Daily Very Show. See you tomorrow. Stay tuned."),hasDestinations:press.includes("DISCOVER STRAYD"),hasFooter:press.includes("© Martin Strayd - All music written and owned by the artist.")};
    });
    for (const id of Object.keys(fallbackChecks.limits)) {
      if (fallbackChecks.tags[id] < fallbackChecks.minimums[id] || fallbackChecks.tags[id] > fallbackChecks.limits[id]) throw new Error("Offline fallback hashtag count failed for "+id+": "+JSON.stringify(fallbackChecks));
    }
    if (fallbackChecks.words < 300 || fallbackChecks.words > 450 || !fallbackChecks.hasArtistHeading || !fallbackChecks.hasSingleHeading || !fallbackChecks.hasRadio || !fallbackChecks.hasPresenter || !fallbackChecks.hasDestinations || !fallbackChecks.hasFooter) throw new Error("Offline fallback press release is incomplete or not publication length: "+JSON.stringify(fallbackChecks));

    const secondCard = gallery.nth(1);
    const secondTitle = await secondCard.locator(".record-title").innerText();
    await secondCard.locator(".record-title").click();
    if ((await page.locator("#songDetails h3").innerText()) !== secondTitle) throw new Error("Clicking the song title did not select that song.");
    const secondPressCopy = await page.locator("#pressEditor").inputValue();
    const secondDjCopy = await page.locator("#djIntro").inputValue();
    if (!secondPressCopy.includes(secondTitle) || !secondDjCopy.includes(secondTitle) || (firstTitle !== secondTitle && secondPressCopy.includes(firstTitle))) throw new Error("Changing songs left stale press-release or DJ copy from the previous selection.");
    await page.locator("#songGrid .record-card[data-song-id='" + initialSongId + "']").click();
    if ((await page.locator("#songDetails h3").innerText()) !== (await page.locator("#songGrid .record-card[data-song-id='" + initialSongId + "'] .record-title").innerText())) throw new Error("Visual gallery could not restore the original selected song.");

    await page.locator('[data-tab-target="configure"]').click();
    const configureFocus = await page.evaluate(() => ({panel:document.activeElement?.closest('[data-tab-panel]')?.id,heading:document.activeElement?.tagName,visible:!document.querySelector("#tabConfigure")?.hidden,role:document.querySelector("#tabButtonConfigure")?.getAttribute("aria-selected")}));
    if (configureFocus.panel !== "tabConfigure" || configureFocus.heading !== "H2" || !configureFocus.visible || configureFocus.role !== "true") throw new Error("Configure tab did not move focus into its content: " + JSON.stringify(configureFocus));
    // The user requested a single TEST VOICE action with no redundant player or second playback button.
    const directVoice = await page.evaluate(() => ({direct:document.querySelector("script")?.textContent?.includes("async function synthesizeEdgeMp3"),previewUsesDirect:document.querySelector("script")?.textContent?.includes("synthesizeEdgeMp3(text,voice"),previewMentionsPat:document.querySelector("script")?.textContent?.includes("PAT REQUIRED: enter your GitHub PAT in the CONFIGURE tab before testing")}));
    if (!directVoice.direct || !directVoice.previewUsesDirect || directVoice.previewMentionsPat) throw new Error("Selected Neural voice audition is not using the direct no-PAT preview path: " + JSON.stringify(directVoice));
    await page.waitForFunction(() => document.querySelectorAll("#voiceSelect option").length > 0, null, { timeout: 20000 });
    const voiceDiagnostics = await page.evaluate(() => ({count:document.querySelectorAll("#voiceSelect option").length,status:document.querySelector("#voiceStatus")?.textContent,selected:document.querySelector("#voiceSelect")?.value}));
    if (voiceDiagnostics.count < 300 || !voiceDiagnostics.selected) throw new Error("Full international Neural voice catalogue did not load: " + JSON.stringify(voiceDiagnostics));
    const voiceUi = await page.evaluate(() => {
      const select=document.querySelector("#voiceSelect"),first=select?.options[0];
      const audio=document.querySelector("#audioPreview"),player=document.querySelector("#playPreview");
      return {label:document.querySelector("#testVoice")?.textContent.trim(),option:first?.textContent||"",genderFilter:!!document.querySelector("#voiceGender"),audioControls:audio?.hasAttribute("controls"),playButtonVisible:!!player&&!player.hidden&&getComputedStyle(player).display!=="none"};
    });
    if (voiceUi.label !== "TEST VOICE" || !voiceUi.genderFilter || !voiceUi.option || /Microsoft/i.test(voiceUi.option) || !/ · .* · (Female|Male)$/.test(voiceUi.option) || voiceUi.audioControls || voiceUi.playButtonVisible) throw new Error("Voice selector presentation is not the simplified name/country/gender layout: " + JSON.stringify(voiceUi));
    await page.locator("#voiceGender").selectOption("Female");
    const femaleVoice = await page.locator("#voiceSelect option").first().innerText();
    if (!/ · .* · Female$/.test(femaleVoice)) throw new Error("Female voice filter did not filter the catalogue.");
    await page.locator("#voiceGender").selectOption("Male");
    const maleVoice = await page.locator("#voiceSelect option").first().innerText();
    if (!/ · .* · Male$/.test(maleVoice)) throw new Error("Male voice filter did not filter the catalogue.");
    await page.locator("#voiceGender").selectOption("all");
    const preservedVoice = await page.locator("#voiceSelect").inputValue();
    await page.locator("#voiceSearch").fill("zz-no-matching-voice");
    if (await page.locator("#voiceSelect").inputValue() !== preservedVoice) throw new Error("Searching with no match silently changed the selected voice.");
    await page.locator("#voiceSearch").fill("");
    await page.locator("#voiceGender").selectOption(preservedVoice.includes("Neural") ? "all" : "all");
    if (await page.locator("#voiceSelect").inputValue() !== preservedVoice) throw new Error("Clearing voice search silently changed the selected voice.");
    const voiceImplementation = await page.evaluate(() => {
      const script = [...document.scripts].map(x => x.textContent || "").join("\n");
      return {
        browserSpeech: script.includes("speechSynthesis.") || script.includes("SpeechSynthesisUtterance"),
        readUsesNeural: script.includes('previewCampaignText(text,"READ",campaignVoice)'),
        campaignSongAndVoiceLocked: script.includes("return {song:campaignSong,voice:campaignVoice}"),
        dispatchUsesCampaignVoice: script.includes("voice:campaign.voice"),
        mp3UsesFrozenVoice: script.includes('synthesizeEdgeMp3(text,lock.voice,()=>false,deliverySettings(),\"ttsDownloadStatus\")'),
        directMp3Export: script.includes('async function saveCampaignMp3') && !script.slice(script.indexOf('async function saveCampaignMp3'),script.indexOf('function audioFileSlug')).includes('runTts('),
        realPdfGenerator: script.includes('function makePdfBlob(title,text)') && script.includes('new Blob(chunks,{type:"application/pdf"})'),
        directPdfDownload: !!document.getElementById("pdfStatus") && script.includes("link.download=filename") && script.includes("PDF CREATED:"),
        selectedAssetMp3: script.includes('id=$("singleMp3Asset").value') && !script.includes("const first=allAudioItems()[0]"),
        manualDownloadLink: !!document.getElementById("ttsDownloadLink") && script.includes('link.download=name')
      };
    });
    if (voiceImplementation.browserSpeech || !voiceImplementation.readUsesNeural || !voiceImplementation.campaignSongAndVoiceLocked || !voiceImplementation.dispatchUsesCampaignVoice || !voiceImplementation.mp3UsesFrozenVoice || !voiceImplementation.directMp3Export || !voiceImplementation.realPdfGenerator || !voiceImplementation.directPdfDownload || !voiceImplementation.selectedAssetMp3 || !voiceImplementation.manualDownloadLink) {
      throw new Error("Selected Neural voice is not consistently used by READ, campaign dispatch and MP3: " + JSON.stringify(voiceImplementation));
    }

    const lockedVoiceUi = await page.evaluate(() => ({exists:!!document.getElementById("campaignVoiceStatus"),initial:document.getElementById("campaignVoiceStatus")?.textContent}));
    if (!lockedVoiceUi.exists || lockedVoiceUi.initial !== "VOICE NOT LOCKED") throw new Error("Campaign voice lock indicator is missing or unclear.");
    const outputSelectors = await page.evaluate(ids => ids.filter(id => !document.getElementById(id)), ["outPress","outTiktok","outX","outYoutube","outInstagram","outFacebook","outReels","outShorts","outDj"]);
    if (outputSelectors.length) throw new Error("Missing output selectors: " + outputSelectors.join(", "));
    const selectedVoiceBeforeProduction = await page.locator("#voiceSelect").inputValue();
    await page.locator("#nextToProduction").click();
    await page.waitForFunction(() => !document.querySelector("#tabProduce")?.hidden, null, { timeout: 5000 });
    const lockedCampaignCheck = await page.evaluate(() => {
      const script = [...document.scripts].map(item => item.textContent || "").join("\\n");
      return {
        id: document.querySelector("#songSelect")?.value,
        title: document.querySelector("#songDetails h3")?.textContent,
        visiblePresenterName: document.querySelector("#voiceTestText")?.value.includes("Veg Anna"),
        hasSongLockGuard: script.includes("if(campaignSong.id!==selected.id)throw Error"),
        buildsRequestFromLockedSong: script.includes("const approvedVideo=verifiedVideos[lockedSong.id]")
      };
    });
    const appSource = await fs.readFile("social/index.html", "utf8");
    const speechMatch = appSource.match(/function speechText\(text\)\{([\s\S]*?)\n\}/);
    if (!speechMatch) throw new Error("Could not locate the spoken-only TTS name transformation.");
    const speechTextTest = new Function("text", speechMatch[1]);
    const spokenPresenterName = speechTextTest("Hello, I'm Veg Anna.");
    if (!lockedCampaignCheck.id || !lockedCampaignCheck.title ||
        !lockedCampaignCheck.visiblePresenterName ||
        !lockedCampaignCheck.hasSongLockGuard ||
        !lockedCampaignCheck.buildsRequestFromLockedSong ||
        spokenPresenterName !== "Hello, I'm Vegch Anna.") {
      throw new Error("Locked song identity or spoken-only Vegch Anna transformation failed: " + JSON.stringify({...lockedCampaignCheck,spokenPresenterName}));
    }
    const productionVoice = await page.locator("#campaignVoiceStatus").innerText();
    if (!productionVoice.startsWith("LOCKED VOICE ·")) throw new Error("Production did not display the exact locked presenter voice: " + productionVoice);
    if (await page.locator("#voiceSelect").inputValue() !== selectedVoiceBeforeProduction) throw new Error("Production transition changed the selected presenter voice.");
    const produceFocus = await page.evaluate(() => ({panel:document.activeElement?.closest('[data-tab-panel]')?.id,heading:document.activeElement?.tagName,visible:!document.querySelector("#tabProduce")?.hidden}));
    if (produceFocus.panel !== "tabProduce" || produceFocus.heading !== "H2" || !produceFocus.visible) throw new Error("Produce tab did not move focus into its content: " + JSON.stringify(produceFocus));
    if (!/104 verified videos/.test(sourceDiagnostics.video || "")) throw new Error("Verified video register not loaded: " + JSON.stringify(sourceDiagnostics));
    await page.waitForFunction(() => {
      const dj = document.querySelector("#djIntro")?.value || "";
      const press = document.querySelector("#pressEditor")?.value || "";
      return dj.includes("Veg Anna") && press.startsWith("FOR IMMEDIATE RELEASE\n") && press.includes("DISCOVER STRAYD");
    }, null, { timeout: 15000 });
    const assets = await page.locator("[data-asset]").count();
    if (await page.locator("[data-copy-open]").count() !== 7 || await page.locator("[data-read]").count() !== 7 || await page.locator("[data-txt]").count() !== 7 || await page.locator("[data-pdf]").count() !== 7 || await page.locator("[data-reset]").count() !== 7) throw new Error("A platform asset is missing one or more required actions.");
    if (assets !== 7) throw new Error("Expected 7 editable platform drafts; found " + assets);
    if (await page.locator("[data-platform-usecase]").count() !== 7) throw new Error("Each editable platform card must display its Bible-defined use case.");
    if (!(await page.locator("#singleMp3Asset").count()) || await page.locator("#tabProduce #ttsDownloadLink").count() !== 1 || await page.locator("#tabConfigure #ttsDownloadLink").count() !== 0 || !(await page.locator("#ttsDownloadStatus").count())) throw new Error("The explicit voiceover selector or visible production download/status area is missing.");
    const swScript = await page.evaluate(async () => await (await fetch("./sw.js?smoke-test=1", {cache:"no-store"})).text());
    if (!swScript.includes("strayd-stage1-shell-v5") || !swScript.includes("if(isAppShell)") || !swScript.includes("fetch(event.request)")) throw new Error("The app shell service worker is not refreshed with network-first behaviour.");
    await page.locator("#loadStarter").click();
    const useCases = await page.locator("[data-platform-usecase]").evaluateAll(nodes => nodes.map(node => node.innerText));
    if (useCases.some(value => !value.includes("PLATFORM USE CASE / WRITING LAW") || value.length < 100)) throw new Error("A platform's Bible use-case guidance is missing or too short.");
    const selectedTitleForAudio = await page.locator("#songDetails h3").innerText();
    const audioChoices = await page.locator("#singleMp3Asset option").evaluateAll(nodes => nodes.map(node => ({value:node.value,label:node.textContent})));
    if (audioChoices.length < 9 || audioChoices.slice(1).some(item => !item.label.includes(selectedTitleForAudio))) throw new Error("Voiceover choices are not tied to the selected song: " + JSON.stringify(audioChoices));
    await page.locator("#singleMp3Asset").selectOption("instagram");
    if (await page.locator("#singleMp3Asset").inputValue() !== "instagram") throw new Error("The voiceover asset selector did not preserve the chosen platform.");
    
    const exactSongTitle = await page.locator("#songDetails h3").innerText();
    const starterCopy = await page.locator("[data-asset]").evaluateAll(nodes => nodes.map(node => node.value).join("\\n"));
    const starterExtras = await page.locator("#djIntro, #pressEditor").evaluateAll(nodes => nodes.map(node => node.value).join("\\n"));
    const pressText = await page.evaluate(() => {
      document.querySelector("#angle").value = "";
      if (document.querySelector("#aiAngle")) document.querySelector("#aiAngle").value = "";
      const value = buildFallbackPressRelease({ ...selected, description: "" });
      document.querySelector("#pressEditor").value = value;
      return value;
    });
    const pressBlocks = pressText.split(/\n\s*\n/).filter(Boolean);
    if (!/^[A-Z][a-z]+ \d{2}, \d{4}$/.test(pressBlocks[1] || "")) throw new Error("Press release date does not match the approved format.");
    const bibleBase = "https://raw.githubusercontent.com/agent-anna/home/main/bible/";
    const [standardResponse, profileResponse, rightsResponse] = await Promise.all([
      context.request.get(bibleBase + "standards/PRESS-RELEASE-STANDARD.md"),
      context.request.get(bibleBase + "references/ARTIST-AND-RADIO-PROFILE.md"),
      context.request.get(bibleBase + "references/STRAYD-LINKS-AND-RIGHTS.md")
    ]);
    if (!standardResponse.ok() || !profileResponse.ok() || !rightsResponse.ok()) throw new Error("The offline release test could not read its canonical Bible sources.");
    const standard = await standardResponse.text();
    const profile = await profileResponse.text();
    const rights = await rightsResponse.text();
    function bibleSection(source, heading) {
      const lines = source.split("\n"), start = lines.findIndex(line => line.trim() === "## " + heading);
      if (start < 0) return "";
      const out = [];
      for (const line of lines.slice(start + 1)) { if (line.trim().startsWith("## ")) break; if (line.trim()) out.push(line.trim()); }
      return out.join(" ").trim();
    }
    function bibleAnchor(label) {
      const lines = standard.split("\n"), section = lines.findIndex(line => line.trim() === "## Approved daily copy anchors");
      if (section < 0) return "";
      const start = lines.findIndex((line, i) => i > section && line.trim() === "**" + label + "**");
      if (start < 0) return "";
      const value = lines.slice(start + 1).find(line => line.trim())?.trim() || "";
      return value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1).trim() : "";
    }
    const releaseMarker = bibleAnchor("Release marker");
    const songSubhead = bibleAnchor("Song subhead template").replace("[exact complete song title]", "“" + exactSongTitle + "”");
    const headline = bibleAnchor("Campaign headline");
    const standfirst = bibleAnchor("Approved standfirst");
    const opening = bibleAnchor("Opening question");
    const intro = bibleAnchor("STRAYD introduction");
    const dailyIntro = bibleAnchor("Daily feature intro").replace("[exact complete title]", "“" + exactSongTitle + "”");
    const campaignStatement = bibleAnchor("Campaign statement");
    const singleDayFraming = bibleAnchor("Single of the Day framing");
    const titleInterpretation = bibleAnchor("Title-led interpretation");
    const listeningInvitation = bibleAnchor("Listening invitation");
    const fallbackStoryOne = bibleAnchor("Offline story paragraph one").replace("[exact complete title]", "“" + exactSongTitle + "”");
    const fallbackStoryTwo = bibleAnchor("Offline story paragraph two");
    const dailyReturn = bibleAnchor("Daily return");
    const artistHeading = bibleAnchor("Artist section heading");
    const singleHeading = bibleAnchor("Single of the Day section heading");
    const signoff = bibleAnchor("Presenter sign-off");
    const closing = bibleAnchor("Daily closing invitation");
    const storyRange = standard.match(/song-specific editorial story should normally be two concise, substantial paragraphs totalling approximately (\d+)[–-](\d+) words/i);
    if (!storyRange) throw new Error("The Bible does not define the approved song-story word range.");
    const discoverHeading = bibleAnchor("Discovery destinations heading");
    const singleLabel = bibleAnchor("Today's Single label");
    const artistBio = bibleSection(profile, "Artist biography");
    const catalogueScale = bibleSection(profile, "Verified catalogue scale");
    const radioReach = bibleSection(profile, "Verified world radio reach");
    const ownership = bibleSection(profile, "Approved ownership wording");
    const ownershipFooter = bibleSection(rights, "Ownership footer");
    const pressDestinations = bibleSection(rights, "Press release destinations");
    const destinationUrls = [...pressDestinations.matchAll(/https?:\/\/\S+/g)].map(match => match[0]);
    if (!catalogueScale.toLowerCase().includes("150+ songs")) throw new Error("The artist profile does not contain the 150+ song catalogue statement.");
    if (pressBlocks[0] !== releaseMarker || pressBlocks[2] !== headline || pressBlocks[3] !== songSubhead) throw new Error("Press release headline or exact-song subhead does not match the Bible.");
    if (pressBlocks[4] !== standfirst) throw new Error("The offline press release standfirst does not match the Bible.");
    if (pressBlocks[5] !== opening || pressBlocks[6] !== intro || pressBlocks[7] !== dailyIntro || pressBlocks[8] !== campaignStatement || pressBlocks[9] !== artistHeading) throw new Error("The offline press release opening or artist section does not match the Bible.");
    if (pressBlocks[13] !== singleHeading || pressBlocks[14] !== singleDayFraming) throw new Error("The offline press release Single of the Day framing does not match the Bible.");
    const storyParagraphs = pressBlocks.slice(15, 17);
    const storyWords = (storyParagraphs.join(" ").match(/\b[\w’'-]+\b/g) || []).length;
    const storyMin = Number(storyRange[1]), storyMax = Number(storyRange[2]);
    if (storyParagraphs.length !== 2 || storyWords < storyMin || storyWords > storyMax) throw new Error("The offline press release song story is outside the Bible word range.");
    if (storyParagraphs[0] !== fallbackStoryOne || storyParagraphs[1] !== fallbackStoryTwo) throw new Error("The offline fallback story is not using the exact Bible-owned paragraphs.");
    if (pressBlocks[17] !== dailyReturn || pressBlocks[18] !== signoff || pressBlocks[19] !== discoverHeading || pressBlocks[20] !== singleLabel || pressBlocks[23] !== closing) throw new Error("The offline press release closing or daily feature anchors do not match the Bible.");
    for (const required of [releaseMarker, songSubhead, artistHeading, artistBio, radioReach, ownership, singleHeading, dailyIntro, campaignStatement, singleDayFraming, dailyReturn, signoff, discoverHeading, singleLabel, closing, ownershipFooter, ...destinationUrls]) {
      if (!pressText.toLowerCase().includes(required.toLowerCase())) throw new Error("World-standard press release is missing Bible/profile content: " + required);
    }
    if (/^\s*Standfirst\s*:/im.test(pressText)) throw new Error("The visible press release must not print a Standfirst label.");
    if (pressText.includes(titleInterpretation) || pressText.includes(listeningInvitation)) throw new Error("The title interpretation or listening invitation is repeated as a separate block instead of being integrated into the song story.");

    if (!exactSongTitle.includes("(")) throw new Error("Title-integrity test expected the selected catalogue title to include its parenthetical subtitle.");
    if (![starterCopy, starterExtras].every(value => value.includes(exactSongTitle))) throw new Error("Offline starter copy did not preserve the complete catalogue title.");
    const starterLines = await page.locator("[data-asset]").evaluateAll(nodes => nodes.map(node => node.value.trim().split("\\n")[0]));
    if (new Set(starterLines).size !== 7) throw new Error("Offline platform starters share an opening instead of serving distinct platform roles: " + JSON.stringify(starterLines));
    if (/Quick question before you listen|Not every song needs explaining|the title starts the introduction/i.test(starterCopy)) throw new Error("Generic boilerplate starter copy has returned.");
    if (/second thought|places .{0,30} beside|contrast between|shift from .{0,30} to/i.test(starterCopy + "\\n" + starterExtras)) {
      throw new Error("Offline starter copy incorrectly split or compared the song title and its subtitle.");
    }
    await page.waitForFunction(() => { const img = document.querySelector("#songDetails img"); return img && img.complete && img.naturalWidth > 0 && document.querySelector("#artStatus")?.textContent.includes("Original cover artwork loaded"); }, null, { timeout: 20000 });
    const cover = await page.locator("#songDetails img").evaluate(img => ({
      src: img.src,
      naturalWidth: img.naturalWidth,
      visibility: getComputedStyle(img).visibility,
      complete: img.complete
    }));
    if (!cover.complete || cover.naturalWidth < 1 || cover.visibility === "hidden" || cover.src.startsWith("data:")) {
      throw new Error("Original cover art did not load: " + JSON.stringify({...cover,originalSrc:await page.locator("#songDetails img").getAttribute("data-original-src"),failedRequests}));
    }
    const originalArtworkUrl = await page.locator("#songDetails img").getAttribute("data-original-src");
    if (!originalArtworkUrl?.startsWith("https://raw.githubusercontent.com/martinstrayd/artist/main/store-art/")) throw new Error("Legacy artwork was resolved through the general website URL instead of the artwork asset base: " + originalArtworkUrl);
    const videoLinks = await page.locator("#songDetails a[href*='youtube.com/watch']").count();
    if (videoLinks !== 1) throw new Error("Selected catalogue release is missing its verified YouTube link.");
    const artworkAudit = await page.evaluate(async () => {
      const root = "https://raw.githubusercontent.com/agent-anna/home/stage1-social-rebuild/";
      const [catalogueResponse, rightsResponse] = await Promise.all([
        fetch(root + "strayd/core-catalog.json"),
        fetch(root + "bible/references/STRAYD-LINKS-AND-RIGHTS.md")
      ]);
      if (!catalogueResponse.ok || !rightsResponse.ok) throw new Error("Could not load catalogue and artwork mapping for audit.");
      const catalogueData = await catalogueResponse.json();
      const rightsText = await rightsResponse.text();
      const value = label => { const line = rightsText.split("\n").find(x => x.trim().startsWith("- " + label + ":")); return line ? line.slice(line.indexOf(":") + 1).trim() : ""; };
      const mappings = [
        [value("Legacy artwork prefix"), value("Canonical artwork base")],
        [value("Legacy artist portal prefix"), value("Canonical artist portal base")]
      ];
      const urls = catalogueData.songs.map(song => mappings.reduce((url, pair) => pair[0] && pair[1] && url.startsWith(pair[0]) ? pair[1] + url.slice(pair[0].length) : url, song.art || ""));
      const results = await Promise.all(urls.map(url => new Promise(resolve => {
        if (!url) return resolve(false);
        const image = new Image(); image.referrerPolicy = "no-referrer";
        const timer = setTimeout(() => resolve(false), 20000);
        image.onload = () => { clearTimeout(timer); resolve(image.naturalWidth > 0); };
        image.onerror = () => { clearTimeout(timer); resolve(false); };
        image.src = url;
      })));
      return { total: urls.length, loaded: results.filter(Boolean).length, failed: urls.filter((url, i) => !results[i]).slice(0, 12) };
    });
    if (artworkAudit.loaded !== artworkAudit.total) throw new Error("Catalogue artwork audit failed: " + JSON.stringify(artworkAudit));
    const platformPdfButton=page.locator("[data-pdf]").first();
    const platformPdfDownloadPromise=page.waitForEvent("download",{timeout:10000});
    await platformPdfButton.click();
    const platformPdfDownload=await platformPdfDownloadPromise;
    const platformPdfPath=await platformPdfDownload.path();
    const platformPdfBytes=await fs.readFile(platformPdfPath);
    if(platformPdfBytes.subarray(0,8).toString("ascii")!=="%PDF-1.4" || !platformPdfBytes.subarray(-20).toString("ascii").includes("%%EOF")) throw new Error("Platform SAVE PDF did not produce a valid PDF file.");
    if(!platformPdfDownload.suggestedFilename().endsWith(".pdf")) throw new Error("Platform PDF filename did not end in .pdf.");
    const pressPdfDownloadPromise=page.waitForEvent("download",{timeout:10000});
    await page.locator("#pdfPress").click();
    const pressPdfDownload=await pressPdfDownloadPromise;
    const shortMp3Copy = "Veg Anna introduces Martin Strayd and today's Single of the Day.";
    await page.locator("#asset_x").fill(shortMp3Copy);
    const mp3DownloadPromise = page.waitForEvent("download", { timeout: 45000 });
    await page.locator('[data-mp3="x"]').click();
    const mp3Download = await mp3DownloadPromise;
    const mp3Path = await mp3Download.path();
    const mp3Bytes = await fs.readFile(mp3Path);
    if (!mp3Download.suggestedFilename().endsWith(".mp3") || mp3Bytes.length < 1000) throw new Error("SAVE MP3 did not create a non-empty downloadable MP3 file.");
    await page.waitForFunction(() => {
      const link = document.querySelector("#ttsDownloadLink");
      return link && !link.hidden && link.textContent.includes("DOWNLOAD MP3 NOW") && link.href.startsWith("blob:");
    }, null, { timeout: 5000 });
    if (!/Download started/.test(await page.locator("#ttsDownloadStatus").innerText())) throw new Error("MP3 download status did not confirm the automatic download and visible fallback link.");
    const pressPdfBytes=await fs.readFile(await pressPdfDownload.path());
    if(pressPdfBytes.subarray(0,8).toString("ascii")!=="%PDF-1.4" || !pressPdfBytes.subarray(-20).toString("ascii").includes("%%EOF")) throw new Error("Press release SAVE PDF did not produce a valid PDF file.");
    await page.locator("#previewPress").click();
    await page.locator("#pressPreviewWrap").waitFor({ state: "visible" });
    const preview = await page.locator("#pressPreview").innerText();
    if (!preview.includes("FOR IMMEDIATE RELEASE") || !preview.includes("Martin Strayd")) {
      throw new Error("The editable press release did not render in its preview.");
    }
    await page.waitForFunction(() => (document.querySelector("#pressFit")?.textContent || "").startsWith("Measured:"), null, { timeout: 5000 });
    const fit = await page.locator("#pressFit").innerText();
    if (!fit.startsWith("Measured:")) throw new Error("A4 preview did not report its page measurement.");
    await page.setViewportSize({ width: 390, height: 844 });
    const mobile = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, offenders:[...document.querySelectorAll("body *")].map(el=>{const r=el.getBoundingClientRect(),c=getComputedStyle(el);return{tag:el.tagName,id:el.id,className:typeof el.className==="string"?el.className:"",text:(el.innerText||"").slice(0,90),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),scrollWidth:el.scrollWidth,overflowX:c.overflowX}}).filter(x=>x.right>document.documentElement.clientWidth+2||x.left< -2||x.scrollWidth>x.width+2).sort((a,b)=>Math.max(b.right,b.scrollWidth)-Math.max(a.right,a.scrollWidth)).slice(0,15),body:{width:document.body.clientWidth,scroll:document.body.scrollWidth},html:{width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}}));
    if (mobile.scroll > mobile.width + 2) throw new Error("Mobile layout overflow: " + JSON.stringify(mobile));
    await page.setViewportSize({ width: 1280, height: 900 });
    const migrationSongId = await page.locator("#songSelect").inputValue();
    await page.evaluate((songId) => {
      const oldDraft = {
        schemaVersion: 1,
        savedAt: new Date().toISOString(),
        songId,
        objective: "discovery",
        confirmedAngle: "",
        assets: {},
        djIntro: "Legacy DJ intro for migration test.",
        press: "FOR IMMEDIATE RELEASE - December 08, 2026\n\nOld generic release for migration test.",
        voice: "",
        delivery: "natural",
        approval: "draft - not approved",
        publishing: "manual only"
      };
      localStorage.setItem("strayd_stage1_campaign_v1_" + songId, JSON.stringify(oldDraft));
      localStorage.setItem("strayd_stage1_campaign_v1_last", songId);
    }, migrationSongId);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => {
      const press = document.querySelector("#pressEditor")?.value || "";
      return press.includes("THE SINGLE OF THE DAY: A DAILY REASON TO LISTEN");
    }, null, { timeout: 15000 });
    await page.locator('[data-tab-target="produce"]').click();
    if (!(await page.locator("#restoreLegacyPress").isVisible())) throw new Error("Legacy press copy was not preserved and exposed for recovery.");
    const migratedPress = await page.locator("#pressEditor").inputValue();
    if (!migratedPress.startsWith("FOR IMMEDIATE RELEASE\n") || !migratedPress.includes("FOUR DECADES OF MUSIC. ONE INDEPENDENT ARTIST.")) throw new Error("An old saved press draft was not upgraded to the daily Single of the Day standard.");
    const savedStandard = await page.evaluate((songId) => JSON.parse(localStorage.getItem("strayd_stage1_campaign_v1_" + songId) || "{}").press || "", migrationSongId);
    if (!savedStandard.includes("THE SINGLE OF THE DAY: A DAILY REASON TO LISTEN")) throw new Error("The upgraded press release was not saved while preserving the previous copy separately.");
    await page.locator("#restoreLegacyPress").click();
    if (!(await page.locator("#pressEditor").inputValue()).includes("Old generic release for migration test.")) throw new Error("The previous press copy cannot be restored for recovery.");

    if (errors.length) throw new Error("Browser runtime errors: " + errors.join(" | "));
    console.log(JSON.stringify({
      result: "PASS",
      catalogue: 124,
      verifiedVideos: 104,
      platformDrafts: assets,
      djIntro: "populated",
      pressRelease: "world-standard structure, populated, previewed and exported as a real PDF",
      singleMp3: "direct Neural MP3 downloaded automatically; visible fallback link verified",
      pdfExport: "platform PDF and press-release PDF downloaded and passed PDF signature checks",
      artwork: "original cover loaded (" + cover.naturalWidth + "px); catalogue audit " + artworkAudit.loaded + "/" + artworkAudit.total,
      verifiedReleaseLink: "present",
      mobile: "PASS",
      pageErrors: errors
    }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
