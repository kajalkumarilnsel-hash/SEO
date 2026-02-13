import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { saveReport } from "../utils/helpers.js";

test("Check Google Analytics and Search Console verification", async ({ page }) => {
  await page.goto(baseSite.url, { waitUntil: "domcontentloaded" });
  const results = [];

  const scripts = await page.$$eval("script", els =>
    els.map(e => ({ src: e.src || "", content: e.innerText || "" }))
  );
  const pageHtml = await page.content();

  let analyticsFound = false;
  let analyticsType = "none";
  let analyticsId = "";

  const gtagRegex = /G-[A-Z0-9_-]{5,}/i;
  const uaRegex = /UA-\d{4,}-\d+/i;

  for (const s of scripts) {
    const src = s.src || "";
    const content = s.content || "";
    if (/googletagmanager\.com\/gtag\/js/.test(src) || /gtag\(/.test(content)) {
      analyticsFound = true;
      analyticsType = "gtag";
      const idFromSrc = src.match(/id=([^&]+)/i);
      if (idFromSrc && idFromSrc[1]) analyticsId = idFromSrc[1];
      const idFromContent = content.match(gtagRegex);
      if (!analyticsId && idFromContent) analyticsId = idFromContent[0];
      break;
    }
    if (/google-analytics\.com/.test(src) || /ga\(/.test(content) || uaRegex.test(content)) {
      analyticsFound = true;
      analyticsType = "universal-analytics";
      const idFromContent = content.match(uaRegex);
      if (idFromContent) analyticsId = idFromContent[0];
      break;
    }
  }

  if (!analyticsFound) {
    const gtagMatch = pageHtml.match(gtagRegex);
    const uaMatch = pageHtml.match(uaRegex);
    if (gtagMatch) { analyticsFound = true; analyticsType = "gtag"; analyticsId = gtagMatch[0]; }
    else if (uaMatch) { analyticsFound = true; analyticsType = "universal-analytics"; analyticsId = uaMatch[0]; }
  }

  let gscFound = false;
  let gscContent = "";
  const metaLocator = page.locator('meta[name="google-site-verification"]');
  if ((await metaLocator.count()) > 0) {
    gscContent = await metaLocator.first().getAttribute("content");
    if (gscContent) gscFound = true;
  }

  results.push({ check: "Google Analytics Installed", status: analyticsFound ? "Pass" : "Fail", details: analyticsFound ? `${analyticsType} (${analyticsId})` : "Not found" });
  results.push({ check: "Google Search Console Verification", status: gscFound ? "Pass" : "Fail", details: gscFound ? gscContent : "No google-site-verification meta tag" });

  saveReport("analytics", "Google Analytics & Search Console", results);
});
