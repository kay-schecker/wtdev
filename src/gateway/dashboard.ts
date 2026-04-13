import type { AppStatus } from "../types.js";

export function generateDashboardHTML(
  apps: AppStatus[],
  gatewayPort: number,
): string {
  const rows = apps
    .map((app) => {
      const statusColor =
        app.status === "ready"
          ? "#22c55e"
          : app.status === "starting"
            ? "#eab308"
            : "#ef4444";
      const statusDot = `<span style="color:${statusColor}">&#9679;</span>`;
      return `<tr>
        <td>${statusDot} ${app.name}</td>
        <td>${app.status}</td>
        <td><a href="${app.url}">${app.url}</a></td>
      </tr>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html>
<head>
  <title>wtdev — Dev Gateway</title>
  <meta http-equiv="refresh" content="5">
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 2rem; max-width: 700px; margin: 0 auto; background: #0d1117; color: #e6edf3; }
    h1 { color: #58a6ff; font-size: 1.5rem; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
    th { text-align: left; padding: 0.5rem; border-bottom: 1px solid #30363d; color: #8b949e; font-weight: 500; }
    td { padding: 0.5rem; border-bottom: 1px solid #21262d; }
    a { color: #58a6ff; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .footer { margin-top: 2rem; color: #484f58; font-size: 0.85rem; }
  </style>
</head>
<body>
  <h1>wtdev &mdash; Dev Gateway</h1>
  <table>
    <thead><tr><th>App</th><th>Status</th><th>URL</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="footer">Port ${gatewayPort} &middot; Auto-refreshes every 5s</p>
</body>
</html>`;
}
