// Keep the production app shell usable when a separate public asset request fails.
import { readFile, writeFile } from "node:fs/promises";
import { resolve, basename } from "node:path";
import { spawnSync } from "node:child_process";
const dist = resolve("apps/web/dist");
const icon = "data:image/svg+xml;base64," + (await readFile(resolve(dist,"icon.svg"))).toString("base64");
let html = await readFile(resolve(dist,"index.html"), "utf8");
const script = /<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g;
for (const match of html.matchAll(script)) {
  const bundle = (await readFile(resolve(dist,"assets",basename(match[1])),"utf8")).replace(/<\/script/gi,"<\\/script").replaceAll("/api/app/icon.svg", icon);
  html = html.replace(match[0], () => `<script type="module">\n${bundle}\n</script>`);
}
for (const match of html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)) {
  const css = await readFile(resolve(dist,"assets",basename(match[1])),"utf8");
  html = html.replace(match[0],() => `<style>${css}</style>`);
}
html = html.replaceAll("/api/app/icon.svg", icon);
// Verify the actual embedded module, not just the separately built asset.
const modules = [...html.matchAll(/<script type="module">\n([\s\S]*?)\n<\/script>/g)];
if (modules.length !== 1) throw new Error("Expected one embedded app module.");
const syntax = spawnSync(process.execPath, ["--input-type=module", "--check"], { input: modules[0][1], encoding: "utf8" });
if (syntax.status !== 0) throw new Error("Embedded app module failed syntax verification: " + syntax.stderr);
await writeFile(resolve(dist,"index.html"),html);
console.log("STB app shell embeds its JavaScript and styles.");
