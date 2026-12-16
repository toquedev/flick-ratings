// Turns PRIVACY.md into worker/src/privacy.js, so the worker can serve the
// privacy policy at /privacy, a short stable URL for the store listing.
// Run: node scripts/build-privacy.mjs   (then redeploy the worker)
// Handles the small Markdown subset PRIVACY.md uses: # headings,
// paragraphs, "- " lists, `code` and bare https:// links.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const md = readFileSync(root + "PRIVACY.md", "utf8");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/(https:\/\/[^\s<)]+[^\s<).,])/g, '<a href="$1">$1</a>');

const out = [];
for (const block of md.split(/\n{2,}/)) {
  const lines = block.trim().split("\n");
  if (!lines[0]) continue;
  const h = lines[0].match(/^(#{1,3}) (.*)/);
  if (h) {
    out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
  } else if (lines.every((l) => l.startsWith("- "))) {
    out.push("<ul>" + lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join("") + "</ul>");
  } else {
    out.push(`<p>${inline(lines.join(" "))}</p>`);
  }
}

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Flick Ratings privacy policy</title>
<style>body{font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:680px;margin:40px auto;padding:0 20px;color:#1f1f24}h1{font-size:26px}h2{font-size:19px;margin-top:28px}code{background:#f3f0ff;padding:1px 4px;border-radius:4px}a{color:#6b4de6}</style>
</head><body>
${out.join("\n")}
</body></html>`;

writeFileSync(
  root + "worker/src/privacy.js",
  "// Generated from PRIVACY.md by scripts/build-privacy.mjs. Don't edit by hand.\n" +
    `export const PRIVACY_HTML = ${JSON.stringify(html)};\n`,
);
console.log("Wrote worker/src/privacy.js");
