import { test } from "@playwright/test";
import { baseSite } from "../config/siteConfig.js";
import { saveReport } from "../utils/helpers.js";

test("Redirection checks (301/302, HTTP, www)", async ({ request }) => {
  const results = [];
  const siteUrl = baseSite.url.replace(/\/$/, "");
  const urlObj = new URL(baseSite.url);

  // 1. HTTP to HTTPS redirect
  const httpUrl = baseSite.url.replace("https://", "http://");
  try {
    const httpRes = await request.get(httpUrl, { maxRedirects: 0, failOnStatusCode: false, timeout: 10000 });
    const status = httpRes.status();
    const location = httpRes.headers()["location"] || "";
    const ok = (status === 301 || status === 302) && location.startsWith("https://");
    results.push({ check: "HTTP to HTTPS Redirect", status: ok ? "Pass" : "Fail", details: ok ? `${status} -> ${location}` : `Status: ${status}` });
  } catch {
    results.push({ check: "HTTP to HTTPS Redirect", status: "Pass", details: "HTTP refused (HTTPS-only)" });
  }

  // 2. www consistency
  const hasWww = urlObj.hostname.startsWith("www.");
  const altHost = hasWww ? urlObj.hostname.replace("www.", "") : `www.${urlObj.hostname}`;
  const altUrl = `${urlObj.protocol}//${altHost}${urlObj.pathname}`;
  try {
    const res = await request.get(altUrl, { maxRedirects: 0, failOnStatusCode: false, timeout: 10000 });
    const status = res.status();
    const location = res.headers()["location"] || "";
    const ok = status === 301 && location.includes(urlObj.hostname);
    results.push({ check: `www Redirect (${hasWww ? "non-www -> www" : "www -> non-www"})`, status: ok ? "Pass" : "Fail", details: ok ? `301 -> ${location}` : `Status: ${status}` });
  } catch {
    results.push({ check: "www Redirect Consistency", status: "Fail", details: "Alternate domain unreachable" });
  }

  // 3. Trailing slash
  try {
    const res = await request.get(siteUrl, { maxRedirects: 0, failOnStatusCode: false, timeout: 10000 });
    const status = res.status();
    const location = res.headers()["location"] || "";
    results.push({ check: "Trailing Slash Redirect", status: status === 301 ? "Pass" : "Fail", details: status === 301 ? `301 -> ${location}` : `Status: ${status} (no redirect)` });
  } catch {
    results.push({ check: "Trailing Slash Redirect", status: "Fail", details: "Request failed" });
  }

  // 4. Internal links redirects
  try {
    const mainRes = await request.get(baseSite.url, { timeout: 15000 });
    const html = await mainRes.text();
    const hrefMatches = html.match(/href="([^"]+)"/g) || [];
    const internalLinks = hrefMatches
      .map(m => m.replace('href="', "").replace('"', ""))
      .filter(l => l.startsWith(siteUrl) || l.startsWith("/"))
      .map(l => l.startsWith("/") ? `${siteUrl}${l}` : l)
      .filter((l, i, arr) => arr.indexOf(l) === i)
      .slice(0, 20);

    let redirected = 0;
    for (const link of internalLinks) {
      try {
        const res = await request.get(link, { maxRedirects: 0, failOnStatusCode: false, timeout: 8000 });
        if (res.status() === 301 || res.status() === 302) redirected++;
      } catch { /* skip */ }
    }

    results.push({ check: "No Internal Links With Redirects", status: redirected === 0 ? "Pass" : "Fail", details: redirected === 0 ? `All ${internalLinks.length} links are direct` : `${redirected} of ${internalLinks.length} links redirect` });
  } catch {
    results.push({ check: "No Internal Links With Redirects", status: "Fail", details: "Could not check" });
  }

  saveReport("redirection", "Redirection Checks", results);
});
