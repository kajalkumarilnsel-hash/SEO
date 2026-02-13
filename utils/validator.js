export async function checkLinks(page) {
  const links = await page.$$eval("a", as => as.map(a => a.href));
  const results = [];
  
  for (const link of links) {
    if (!link.startsWith("http")) continue;
    
    // Skip social media links that often block automated requests
    if (link.includes("facebook.com") || link.includes("twitter.com") || 
        link.includes("instagram.com") || link.includes("linkedin.com")) {
      continue;
    }
    
    try {
      const response = await page.request.get(link, {
        timeout: 10000
      });
      results.push({
        url: link,
        status: response.status(),
        ok: response.status() < 400
      });
    } catch (error) {
      results.push({
        url: link,
        status: 0,
        ok: false,
        error: error.message
      });
    }
  }
  return results;
}
