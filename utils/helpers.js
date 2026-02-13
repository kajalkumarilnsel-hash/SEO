import fs from "fs";
import path from "path";

const REPORTS_DIR = "reports";
const DATA_DIR = path.join(REPORTS_DIR, "data");

export function saveReport(key, title, data) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const filePath = path.join(DATA_DIR, `${key}.json`);
  fs.writeFileSync(filePath, JSON.stringify({ key, title, data }, null, 2));
  console.log(`Data saved: ${filePath}`);
}

// --- Dashboard generator (called from globalTeardown) ---

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function badge(value) {
  const v = String(value).toLowerCase();
  if (["pass", "yes", "ok", "valid", "true"].includes(v))
    return `<span class="badge pass">&#10003; ${escapeHtml(value)}</span>`;
  if (["fail", "no", "missing", "missing both", "false", "error"].includes(v))
    return `<span class="badge fail">&#10007; ${escapeHtml(value)}</span>`;
  return escapeHtml(value);
}

function buildTable(title, data) {
  if (!data || data.length === 0) return "";
  const keys = Object.keys(data[0]);
  const headerLabels = { check: "Checklist Item", status: "Result", details: "Details" };
  const headerCells = keys.map(k => `<th>${escapeHtml(headerLabels[k] || k)}</th>`).join("");
  const rows = data.map(row => {
    const rowClass = row.status === "Pass" ? "row-pass" : row.status === "Fail" ? "row-fail" : "";
    const cells = keys.map(k => `<td>${badge(row[k])}</td>`).join("");
    return `<tr class="${rowClass}">${cells}</tr>`;
  }).join("\n");

  const passCount = data.filter(r => r.status === "Pass").length;
  const total = data.length;
  const pct = total > 0 ? Math.round((passCount / total) * 100) : 0;
  const barColor = pct >= 80 ? "#16a34a" : pct >= 50 ? "#ea580c" : "#dc2626";

  return `
    <div class="section">
      <h2>${escapeHtml(title)}</h2>
      <div class="section-bar">
        <div class="section-bar-fill" style="width:${pct}%;background:${barColor}"></div>
      </div>
      <div class="section-summary">${passCount} of ${total} checks passed (${pct}%)</div>
      <div class="table-wrap">
        <table>
          <thead><tr>${headerCells}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`;
}

export function generateDashboard() {
  if (!fs.existsSync(DATA_DIR)) return;
  const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith(".json"));
  if (files.length === 0) return;

  const sections = [];
  const summaryCards = [];

  const order = ["seo", "technical", "heading", "analytics", "performance", "image", "link", "url", "redirection", "social"];
  const icons = {
    seo: "&#128269;", technical: "&#128736;", heading: "&#128220;",
    analytics: "&#128200;", performance: "&#9889;", image: "&#128247;",
    link: "&#128279;", url: "&#127760;", redirection: "&#128260;", social: "&#128101;"
  };
  const cardColors = {
    seo: "#6366f1", technical: "#0891b2", heading: "#7c3aed",
    analytics: "#0ea5e9", performance: "#ea580c", image: "#f59e0b",
    link: "#10b981", url: "#8b5cf6", redirection: "#d946ef", social: "#e11d48"
  };

  const sorted = files.sort((a, b) => {
    const ai = order.findIndex(o => a.startsWith(o));
    const bi = order.findIndex(o => b.startsWith(o));
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  for (const file of sorted) {
    const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf-8"));
    sections.push(buildTable(raw.title, raw.data));

    const count = raw.data.length;
    const passCount = raw.data.filter(r =>
      r.status === "Pass" || Object.values(r).some(v => ["Yes", "ok", "Valid", "true"].includes(String(v)))
    ).length;
    const failCount = count - passCount;
    const key = raw.key;
    const icon = icons[key] || "&#128196;";
    const color = cardColors[key] || "#64748b";

    summaryCards.push(`
      <div class="card" style="border-top: 3px solid ${color}">
        <div class="card-icon">${icon}</div>
        <div class="card-title">${escapeHtml(raw.title)}</div>
        <div class="card-stats">
          <span class="stat-pass">${passCount} passed</span>
          <span class="stat-fail">${failCount} issues</span>
        </div>
        <div class="card-total">${count} items checked</div>
      </div>`);
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Website Automation Report</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; background: #f1f5f9; color: #1e293b; }

  .header {
    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
    color: #fff; padding: 32px 40px;
  }
  .header h1 { font-size: 26px; font-weight: 700; }
  .header p { font-size: 14px; color: #94a3b8; margin-top: 6px; }

  .container { max-width: 1280px; margin: 0 auto; padding: 0 24px; }

  .cards {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px; margin: -36px 0 28px;
    position: relative; z-index: 1;
  }
  .card {
    background: #fff; border-radius: 10px; padding: 20px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  }
  .card-icon { font-size: 24px; margin-bottom: 6px; }
  .card-title { font-size: 13px; font-weight: 600; color: #475569; margin-bottom: 10px; }
  .card-stats { display: flex; gap: 12px; margin-bottom: 4px; }
  .stat-pass { font-size: 13px; font-weight: 600; color: #16a34a; }
  .stat-fail { font-size: 13px; font-weight: 600; color: #dc2626; }
  .card-total { font-size: 12px; color: #94a3b8; }

  .section { margin-bottom: 32px; }
  .section h2 {
    font-size: 17px; font-weight: 700; color: #1e293b;
    margin-bottom: 8px; padding-left: 2px;
  }
  .section-bar {
    height: 6px; background: #e2e8f0; border-radius: 3px;
    margin-bottom: 6px; overflow: hidden;
  }
  .section-bar-fill { height: 100%; border-radius: 3px; transition: width 0.3s; }
  .section-summary {
    font-size: 12px; color: #64748b; margin-bottom: 12px; padding-left: 2px;
  }
  .table-wrap {
    background: #fff; border-radius: 10px; overflow: hidden;
    box-shadow: 0 1px 4px rgba(0,0,0,0.06);
  }
  table { width: 100%; border-collapse: collapse; }
  th {
    background: #1e293b; color: #e2e8f0;
    text-align: left; padding: 11px 16px;
    font-size: 12px; font-weight: 600;
    text-transform: uppercase; letter-spacing: 0.4px;
  }
  td {
    padding: 10px 16px; font-size: 13px;
    border-bottom: 1px solid #f1f5f9;
    max-width: 320px; overflow: hidden;
    text-overflow: ellipsis; white-space: nowrap;
  }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: #f8fafc; }
  tr.row-pass td:first-child { border-left: 3px solid #16a34a; }
  tr.row-fail td:first-child { border-left: 3px solid #dc2626; }

  .badge {
    display: inline-block; padding: 2px 10px;
    border-radius: 12px; font-size: 12px; font-weight: 600;
    white-space: nowrap;
  }
  .badge.pass { background: #dcfce7; color: #15803d; }
  .badge.fail { background: #fee2e2; color: #b91c1c; }

  .footer {
    text-align: center; padding: 24px;
    font-size: 12px; color: #94a3b8;
  }
</style>
</head>
<body>
  <div class="header">
    <div class="container">
      <h1>Website Automation Report</h1>
      <p>Generated: ${new Date().toLocaleString()}</p>
    </div>
  </div>

  <div class="container">
    <div class="cards">
${summaryCards.join("\n")}
    </div>
${sections.join("\n")}
  </div>

  <div class="footer">Website SEO Automation Suite</div>
</body>
</html>`;

  if (!fs.existsSync(REPORTS_DIR)) fs.mkdirSync(REPORTS_DIR);
  const outPath = path.join(REPORTS_DIR, "report.html");
  fs.writeFileSync(outPath, html);
  console.log(`\nDashboard saved: ${outPath}`);
}
