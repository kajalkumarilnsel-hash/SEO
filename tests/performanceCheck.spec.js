import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { saveReport } from "../utils/helpers.js";

test("Page load speed check", async ({ page }) => {
  await page.goto(baseSite.url, { waitUntil: "load" });
  const results = [];

  const timing = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const paint = performance.getEntriesByType("paint");
    const fcp = paint.find(p => p.name === "first-contentful-paint");
    return {
      ttfb: Math.round(nav.responseStart - nav.requestStart),
      fcp: fcp ? Math.round(fcp.startTime) : 0,
      domContentLoaded: Math.round(nav.domContentLoadedEventEnd - nav.startTime),
      fullPageLoad: Math.round(nav.loadEventEnd - nav.startTime),
      transferSize: nav.transferSize || 0,
    };
  });

  const resources = await page.evaluate(() => {
    const entries = performance.getEntriesByType("resource");
    let totalSize = 0;
    let count = 0;
    for (const e of entries) { totalSize += e.transferSize || 0; count++; }
    return { count, totalSize };
  });

  results.push({ check: "Time to First Byte (TTFB) < 600ms", status: timing.ttfb < 600 ? "Pass" : "Fail", details: `${timing.ttfb} ms` });
  results.push({ check: "First Contentful Paint (FCP) < 2.5s", status: timing.fcp < 2500 ? "Pass" : "Fail", details: `${timing.fcp} ms` });
  results.push({ check: "DOM Content Loaded < 3s", status: timing.domContentLoaded < 3000 ? "Pass" : "Fail", details: `${timing.domContentLoaded} ms` });
  results.push({ check: "Full Page Load < 5s", status: timing.fullPageLoad < 5000 ? "Pass" : "Fail", details: `${timing.fullPageLoad} ms` });
  results.push({ check: "Page Size < 3 MB", status: (timing.transferSize + resources.totalSize) < 3000000 ? "Pass" : "Fail", details: `${((timing.transferSize + resources.totalSize) / 1024).toFixed(0)} KB (${resources.count} resources)` });

  saveReport("performance", "Page Load Speed", results);
});
