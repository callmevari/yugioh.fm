/**
 * Writes public/sitemap.xml and public/robots.txt for the current site address.
 * Run by "npm run export", so a deploy always publishes an up-to-date list of pages.
 */
import { writeFileSync } from "node:fs";
import { CARDS, cardPath } from "../src/lib/cards";
import { SITE_URL } from "../src/lib/site";

const today = new Date().toISOString().slice(0, 10);
const pages: [string, string][] = [
  ["/", "1.0"], ["/cards/", "0.9"], ["/lab/", "0.8"],
  ["/mechanics/stars/", "0.7"], ["/mechanics/terrain/", "0.7"], ["/mechanics/magic/", "0.7"],
  ...CARDS.map((c): [string, string] => [cardPath(c), "0.6"]),
];
const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map(([path, priority]) => "  <url><loc>" + SITE_URL + path + "</loc><lastmod>" + today + "</lastmod><priority>" + priority + "</priority></url>\n").join("") +
  "</urlset>\n";
writeFileSync("public/sitemap.xml", xml);
writeFileSync("public/robots.txt", "User-agent: *\nAllow: /\n\nSitemap: " + SITE_URL + "/sitemap.xml\n");
console.log("sitemap: " + pages.length + " pages for " + SITE_URL);
