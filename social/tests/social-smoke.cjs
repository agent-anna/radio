const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  const failedRequests = [];
  page.on("requestfailed", request => failedRequests.push({url:request.url(),error:request.failure()?.errorText}));
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto("http://127.0.0.1:8000/social/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => /Catalogue:\s*124 songs/.test(document.querySelector("#catalogueCount")?.textContent || ""), null, { timeout: 30000 });
    const sourceDiagnostics = await page.evaluate(() => ({source:document.querySelector("#sourceStatus")?.textContent,video:document.querySelector("#videoCount")?.textContent,refs:document.querySelector("#referenceStatus")?.innerText}));
    if (!/104 verified videos/.test(sourceDiagnostics.video || "")) throw new Error("Verified video register not loaded: " + JSON.stringify(sourceDiagnostics));
    await page.waitForFunction(() => {
      const dj = document.querySelector("#djIntro")?.value || "";
      const press = document.querySelector("#pressEditor")?.value || "";
      return dj.includes("Veg Anna") && press.includes("FOR IMMEDIATE RELEASE -") && press.includes("SUPPORT & EXPLORE STRAYD");
    }, null, { timeout: 15000 });
    const assets = await page.locator("[data-asset]").count();
    if (assets !== 7) throw new Error("Expected 7 editable platform drafts; found " + assets);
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
    const mobile = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
    if (mobile.scroll > mobile.width + 2) throw new Error("Mobile layout overflow: " + JSON.stringify(mobile));
    if (errors.length) throw new Error("Browser runtime errors: " + errors.join(" | "));
    console.log(JSON.stringify({
      result: "PASS",
      catalogue: 124,
      verifiedVideos: 104,
      platformDrafts: assets,
      djIntro: "populated",
      pressRelease: "populated and previewed",
      artwork: "original cover loaded (" + cover.naturalWidth + "px)",
      verifiedReleaseLink: "present",
      mobile: "PASS",
      pageErrors: errors
    }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
