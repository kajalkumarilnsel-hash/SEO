import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { saveReport } from "../utils/helpers.js";

test("Technical SEO checks", async ({ page, request }) => {
  const results = [];
  const siteUrl = baseSite.url.replace(/\/$/, "");

  // 1. HTTPS
  const isHttps = baseSite.url.startsWith("https://");
  results.push({ check: "HTTPS Enabled", status: isHttps ? "Pass" : "Fail", details: baseSite.url });

  // 2. Robots.txt
  try {
    const robotsRes = await request.get(`${siteUrl}/robots.txt`, { timeout: 10000 });
    const robotsBody = robotsRes.status() === 200 ? await robotsRes.text() : "";
    const hasSitemap = robotsBody.toLowerCase().includes("sitemap:");
    results.push({ check: "Robots.txt Present", status: robotsRes.status() === 200 ? "Pass" : "Fail", details: robotsRes.status() === 200 ? `Found (${robotsBody.length} bytes, Sitemap ref: ${hasSitemap ? "Yes" : "No"})` : `Status: ${robotsRes.status()}` });
  } catch {
    results.push({ check: "Robots.txt Present", status: "Fail", details: "Request failed" });
  }

  // 3. Sitemap.xml
  try {
    const sitemapRes = await request.get(`${siteUrl}/sitemap.xml`, { timeout: 10000 });
    const sitemapBody = sitemapRes.status() === 200 ? await sitemapRes.text() : "";
    const urlCount = (sitemapBody.match(/<url>/gi) || []).length;
    const sitemapCount = (sitemapBody.match(/<sitemap>/gi) || []).length;
    results.push({ check: "Sitemap.xml Present", status: sitemapRes.status() === 200 ? "Pass" : "Fail", details: sitemapRes.status() === 200 ? `Found (URLs: ${urlCount}, Sub-sitemaps: ${sitemapCount})` : `Status: ${sitemapRes.status()}` });
  } catch {
    results.push({ check: "Sitemap.xml Present", status: "Fail", details: "Request failed" });
  }

  // 4. Favicon
  await page.goto(baseSite.url, { waitUntil: "domcontentloaded" });
  let faviconHref = "";
  for (const sel of ['link[rel="icon"]', 'link[rel="shortcut icon"]', 'link[rel="apple-touch-icon"]']) {
    const loc = page.locator(sel);
    if ((await loc.count()) > 0) { faviconHref = (await loc.first().getAttribute("href")) || ""; break; }
  }
  results.push({ check: "Favicon Present", status: faviconHref ? "Pass" : "Fail", details: faviconHref || "Not found" });

  // 5. Custom 404 page
  try {
    const res404 = await request.get(`${siteUrl}/this-page-does-not-exist-test-404`, { timeout: 10000 });
    let hasCustom404 = false;
    if (res404.status() === 404) {
      await page.goto(`${siteUrl}/this-page-does-not-exist-test-404`, { waitUntil: "domcontentloaded" });
      const bodyText = await page.locator("body").innerText();
      hasCustom404 = bodyText.length > 200;
    }
    results.push({ check: "Custom 404 Page", status: res404.status() === 404 && hasCustom404 ? "Pass" : "Fail", details: res404.status() === 404 ? (hasCustom404 ? "Custom 404 page detected" : "Default/empty 404 page") : `Status: ${res404.status()}` });
  } catch {
    results.push({ check: "Custom 404 Page", status: "Fail", details: "Request failed" });
  }

  // 6. Cache headers
  try {
    const cacheRes = await request.get(baseSite.url, { timeout: 10000 });
    const cc = cacheRes.headers()["cache-control"] || "";
    results.push({ check: "Cache Headers Set", status: cc ? "Pass" : "Fail", details: cc ? `Cache-Control: ${cc}` : "No cache headers" });
  } catch {
    results.push({ check: "Cache Headers Set", status: "Fail", details: "Request failed" });
  }

  // 7. CMS detection
  await page.goto(baseSite.url, { waitUntil: "domcontentloaded" });
  const html = await page.content();
  let cms = "Unknown";
  if (html.includes("wp-content") || html.includes("wp-includes")) cms = "WordPress";
  else if (html.includes("Joomla")) cms = "Joomla";
  else if (html.includes("Drupal") || html.includes("drupal")) cms = "Drupal";
  else if (html.includes("Shopify") || html.includes("shopify")) cms = "Shopify";
  else if (html.includes("Wix") || html.includes("wix.com")) cms = "Wix";
  else if (html.includes("Squarespace")) cms = "Squarespace";
  const gen = page.locator('meta[name="generator"]');
  if ((await gen.count()) > 0) cms = (await gen.first().getAttribute("content")) || cms;
  results.push({ check: "CMS Detected", status: cms !== "Unknown" ? "Pass" : "Fail", details: cms });

  // 8. URL hyphens
  const links = await page.$$eval("a[href]", as => as.map(a => a.href));
  const internal = links.filter(l => l.startsWith(siteUrl));
  const underscoreUrls = internal.filter(l => new URL(l).pathname.includes("_"));
  results.push({ check: "URLs Use Hyphens (no underscores)", status: underscoreUrls.length === 0 ? "Pass" : "Fail", details: underscoreUrls.length === 0 ? `All ${internal.length} internal URLs use hyphens` : `${underscoreUrls.length} URLs use underscores` });

  // 9. Responsive
  const vp = page.locator('meta[name="viewport"]');
  let vpContent = "";
  if ((await vp.count()) > 0) vpContent = (await vp.first().getAttribute("content")) || "";
  results.push({ check: "Responsive (viewport meta)", status: vpContent.includes("width=device-width") ? "Pass" : "Fail", details: vpContent || "No viewport meta tag" });

  saveReport("technical", "Technical SEO", results);
});
