import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { saveReport } from "../utils/helpers.js";

test("Social links and nofollow check", async ({ page }) => {
  await page.goto(baseSite.url, { waitUntil: "domcontentloaded" });
  const results = [];

  const socialPlatforms = [
    { name: "Facebook", pattern: "facebook.com" },
    { name: "Twitter / X", pattern: "twitter.com|x.com" },
    { name: "Instagram", pattern: "instagram.com" },
    { name: "LinkedIn", pattern: "linkedin.com" },
    { name: "YouTube", pattern: "youtube.com" },
    { name: "Pinterest", pattern: "pinterest.com" },
  ];

  const allLinks = await page.$$eval("a[href]", anchors =>
    anchors.map(a => ({ href: a.href, rel: a.getAttribute("rel") || "", target: a.getAttribute("target") || "" }))
  );

  for (const platform of socialPlatforms) {
    const regex = new RegExp(platform.pattern, "i");
    const found = allLinks.find(l => regex.test(l.href));
    results.push({ check: `Social Link: ${platform.name}`, status: found ? "Pass" : "Fail", details: found ? found.href : "Not found" });
  }

  // External links nofollow
  const siteHost = new URL(baseSite.url).hostname;
  const externalLinks = allLinks.filter(l => { try { return new URL(l.href).hostname !== siteHost; } catch { return false; } });
  const nofollowLinks = externalLinks.filter(l => l.rel.includes("nofollow"));

  results.push({ check: "External Links Use rel=nofollow", status: nofollowLinks.length > 0 ? "Pass" : "Fail", details: `${nofollowLinks.length} of ${externalLinks.length} external links have nofollow` });

  // Blog presence
  const blogLink = allLinks.find(l => /\/(blog|news|articles)\/?$/i.test(l.href));
  results.push({ check: "Blog / News Section Present", status: blogLink ? "Pass" : "Fail", details: blogLink ? blogLink.href : "No blog/news section found" });

  // Thank you page
  const thankYouLink = allLinks.find(l => /thank[-_]?you/i.test(l.href));
  results.push({ check: "Thank You Page Present", status: thankYouLink ? "Pass" : "Fail", details: thankYouLink ? thankYouLink.href : "No thank you page found" });

  saveReport("social", "Social Links & Nofollow", results);
});
