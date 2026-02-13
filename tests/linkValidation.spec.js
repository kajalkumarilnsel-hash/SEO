import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { checkLinks } from "../utils/validator.js";
import { saveReport } from "../utils/helpers.js";

test("Check all links on website", async ({ page }) => {
  await page.goto(baseSite.url);
  const links = await checkLinks(page);
  const results = [];

  const broken = links.filter(l => !l.ok);

  results.push({ check: "Links Found on Page", status: links.length > 0 ? "Pass" : "Fail", details: `${links.length} links checked` });
  results.push({ check: "No Broken Links", status: broken.length === 0 ? "Pass" : "Fail", details: broken.length === 0 ? `All ${links.length} links are valid` : `${broken.length} broken links found` });

  if (broken.length > 0) {
    for (const b of broken.slice(0, 10)) {
      results.push({ check: "Broken Link", status: "Fail", details: `${b.url} (status: ${b.status})` });
    }
  }

  saveReport("link", "Broken Links Check", results);
});
