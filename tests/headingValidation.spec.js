import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { saveReport } from "../utils/helpers.js";

test("Heading hierarchy H1-H6 check", async ({ page }) => {
  await page.goto(baseSite.url, { waitUntil: "domcontentloaded" });
  const results = [];

  const headings = await page.$$eval("h1, h2, h3, h4, h5, h6", els =>
    els.map(el => ({ tag: el.tagName, text: el.textContent.trim().substring(0, 120) }))
  );

  const counts = { H1: 0, H2: 0, H3: 0, H4: 0, H5: 0, H6: 0 };
  for (const h of headings) counts[h.tag]++;

  const emptyHeadings = headings.filter(h => !h.text);
  const texts = headings.map(h => h.text.toLowerCase()).filter(t => t);
  const duplicates = [...new Set(texts.filter((t, i) => texts.indexOf(t) !== i))];

  const hierarchyOk = !(counts.H3 > 0 && counts.H2 === 0) && !(counts.H4 > 0 && counts.H3 === 0);

  results.push({ check: "Single H1 Tag Present", status: counts.H1 === 1 ? "Pass" : "Fail", details: counts.H1 === 0 ? "No H1 tag found" : counts.H1 === 1 ? `H1: "${headings.find(h => h.tag === 'H1')?.text}"` : `${counts.H1} H1 tags found (should be 1)` });
  results.push({ check: "Heading Hierarchy (H1 > H2 > H3...)", status: hierarchyOk ? "Pass" : "Fail", details: `H1:${counts.H1} H2:${counts.H2} H3:${counts.H3} H4:${counts.H4} H5:${counts.H5} H6:${counts.H6}` });
  results.push({ check: "No Empty Headings", status: emptyHeadings.length === 0 ? "Pass" : "Fail", details: emptyHeadings.length === 0 ? "All headings have text" : `${emptyHeadings.length} empty heading(s) found` });
  results.push({ check: "No Duplicate Heading Text", status: duplicates.length === 0 ? "Pass" : "Fail", details: duplicates.length === 0 ? "All headings are unique" : `${duplicates.length} duplicate(s): "${duplicates.join('", "')}"` });

  saveReport("heading", "Heading Tags (H1-H6)", results);
});
