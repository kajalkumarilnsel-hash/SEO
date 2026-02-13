import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { saveReport } from "../utils/helpers.js";

test("Check SEO meta tags", async ({ page }) => {
  await page.goto(baseSite.url, { waitUntil: "domcontentloaded" });
  const results = [];

  const title = await page.title();
  const getMetaContent = async (selector) => {
    const loc = page.locator(selector);
    if ((await loc.count()) > 0) return (await loc.first().getAttribute("content")) || "";
    return "";
  };

  const description = await getMetaContent('meta[name="description"]');
  const keywords = await getMetaContent('meta[name="keywords"]');
  const robots = await getMetaContent('meta[name="robots"]');
  const viewport = await getMetaContent('meta[name="viewport"]');
  const ogTitle = await getMetaContent('meta[property="og:title"]');
  const ogDescription = await getMetaContent('meta[property="og:description"]');
  const ogImage = await getMetaContent('meta[property="og:image"]');
  const ogUrl = await getMetaContent('meta[property="og:url"]');

  let canonical = "";
  const canonicalLoc = page.locator('link[rel="canonical"]');
  if ((await canonicalLoc.count()) > 0) canonical = (await canonicalLoc.first().getAttribute("href")) || "";

  let charset = "";
  const charsetLoc = page.locator('meta[charset]');
  if ((await charsetLoc.count()) > 0) charset = (await charsetLoc.first().getAttribute("charset")) || "";

  const lang = await page.locator("html").getAttribute("lang") || "";
  const hasJsonLd = (await page.locator('script[type="application/ld+json"]').count()) > 0;

  // Build checklist
  results.push({ check: "Page Title", status: title.length > 0 ? "Pass" : "Fail", details: title.length > 0 ? `"${title}" (${title.length} chars)` : "Missing" });
  results.push({ check: "Title Length (<= 60 chars)", status: title.length <= 60 ? "Pass" : "Fail", details: `${title.length} characters` });
  results.push({ check: "Meta Description", status: description ? "Pass" : "Fail", details: description ? `${description.length} chars` : "Missing" });
  results.push({ check: "Meta Description Length (<= 160)", status: description && description.length <= 160 ? "Pass" : "Fail", details: description ? `${description.length} characters` : "Missing" });
  results.push({ check: "Meta Keywords", status: keywords ? "Pass" : "Fail", details: keywords || "Not set" });
  results.push({ check: "Canonical Tag", status: canonical ? "Pass" : "Fail", details: canonical || "Missing" });
  results.push({ check: "Viewport Meta Tag", status: viewport ? "Pass" : "Fail", details: viewport || "Missing" });
  results.push({ check: "Robots Meta Tag", status: robots ? "Pass" : "Fail", details: robots || "Not set (defaults to index,follow)" });
  results.push({ check: "Language Attribute (html lang)", status: lang ? "Pass" : "Fail", details: lang || "Missing" });
  results.push({ check: "Charset Declaration", status: charset ? "Pass" : "Fail", details: charset || "Missing" });
  results.push({ check: "Open Graph - og:title", status: ogTitle ? "Pass" : "Fail", details: ogTitle || "Missing" });
  results.push({ check: "Open Graph - og:description", status: ogDescription ? "Pass" : "Fail", details: ogDescription ? `${ogDescription.length} chars` : "Missing" });
  results.push({ check: "Open Graph - og:image", status: ogImage ? "Pass" : "Fail", details: ogImage || "Missing" });
  results.push({ check: "Open Graph - og:url", status: ogUrl ? "Pass" : "Fail", details: ogUrl || "Missing" });
  results.push({ check: "Schema.org / JSON-LD Structured Data", status: hasJsonLd ? "Pass" : "Fail", details: hasJsonLd ? "Found" : "Not found" });

  saveReport("seo", "SEO Meta Tags", results);
});
