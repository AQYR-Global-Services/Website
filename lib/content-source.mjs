import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { breadcrumbMarkup } from "./page-hierarchy.mjs";

/** Expand trusted local content fragments for both server pages and offline previews. */
export function loadPageSource(fileName, rootDirectory = process.cwd()) {
  if (!/^[a-z-]+\.html$/.test(fileName)) throw new Error("Invalid content filename");
  let source = readFileSync(resolve(rootDirectory, "content", fileName), "utf8");
  // The CRM embeds the calculator's original source. Apply the public footer at render time.
  if (fileName === "points-calculator.html") {
    source = source.replace(/<a class="footer-staff"[^>]*>[\s\S]*?<\/a>/, "<!-- include:site-footer:workspace -->");
  }
  return source.replace('<!-- include:breadcrumbs -->', breadcrumbMarkup(fileName.replace(/\.html$/, '')))
    .replace(/<!-- include:([a-z-]+):([a-z0-9-]+) -->/g, (_, name, fragment) => {
    const shared = readFileSync(resolve(rootDirectory, "content", "partials", name + ".html"), "utf8");
    const start = "<!-- fragment:" + fragment + " -->";
    const from = shared.indexOf(start);
    const to = shared.indexOf("<!-- /fragment -->", from + start.length);
    if (from < 0 || to < 0) throw new Error("Missing content fragment: " + name + ":" + fragment);
    return shared.slice(from + start.length, to).trim();
  });
}
