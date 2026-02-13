import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { saveReport } from "../utils/helpers.js";

test("Check for static and dynamic URLs", async ({ page }) => {
  await page.goto(baseSite.url, { waitUntil: "domcontentloaded" });
  const results = [];

  const links = await page.$$eval("a[href]", anchors =>
    anchors.map(a => ({ href: a.href, text: a.textContent?.trim() || "" }))
  );

  let staticCount = 0, dynamicCount = 0, invalidCount = 0;

  for (const link of links) {
    if (!link.href || link.href.startsWith("javascript:")) continue;
    try {
      const url = new URL(link.href);
      const isDynamic =
        url.search.length > 0 || url.hash.length > 0 ||
        /\d{4}\/\d{2}\/\d{2}/.test(url.pathname) ||
        /[?&]id=\d+/.test(url.href) || /[?&]page=\d+/.test(url.href) ||
        /[?&]category=/.test(url.href) || /\/(p|page)\/\d+/.test(url.pathname);
      if (isDynamic) dynamicCount++; else staticCount++;
    } catch {
      invalidCount++;
    }
  }

  const total = staticCount + dynamicCount + invalidCount;

  results.push({ check: "URLs Found on Page", status: total > 0 ? "Pass" : "Fail", details: `${total} URLs analyzed` });
  results.push({ check: "All URLs are Static (SEO-friendly)", status: dynamicCount === 0 ? "Pass" : "Fail", details: dynamicCount === 0 ? `All ${staticCount} URLs are static` : `${dynamicCount} dynamic URLs found out of ${total}` });
  results.push({ check: "No Invalid URLs", status: invalidCount === 0 ? "Pass" : "Fail", details: invalidCount === 0 ? "All URLs are valid" : `${invalidCount} invalid URLs found` });

  saveReport("url", "URL Structure Check", results);
});
