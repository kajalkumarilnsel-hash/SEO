import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { saveReport } from "../utils/helpers.js";

test("Check for broken or missing images", async ({ page }) => {
  await page.goto(baseSite.url, { waitUntil: "domcontentloaded" });
  const results = [];

  const imgs = await page.$$eval("img", imgs =>
    imgs.map(i => ({ src: i.src, alt: i.alt || "", width: i.width, height: i.height }))
  );

  let brokenCount = 0;
  let missingAltCount = 0;

  for (const img of imgs) {
    try {
      const res = await page.request.get(img.src);
      if (res.status() >= 400) brokenCount++;
    } catch {
      brokenCount++;
    }
    if (!img.alt) missingAltCount++;
  }

  results.push({ check: "Images Found on Page", status: imgs.length > 0 ? "Pass" : "Fail", details: `${imgs.length} images found` });
  results.push({ check: "No Broken Images", status: brokenCount === 0 ? "Pass" : "Fail", details: brokenCount === 0 ? `All ${imgs.length} images load correctly` : `${brokenCount} of ${imgs.length} images are broken` });
  results.push({ check: "All Images Have Alt Text", status: missingAltCount === 0 ? "Pass" : "Fail", details: missingAltCount === 0 ? `All ${imgs.length} images have alt text` : `${missingAltCount} of ${imgs.length} images missing alt text` });

  saveReport("image", "Image Optimization", results);
});
