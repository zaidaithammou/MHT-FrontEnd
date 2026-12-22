/* /category?cat=<id> - lightweight server-side enhancement.
 * Injects per-category title/description/canonical/BreadcrumbList
 * JSON-LD and a <noscript> summary. Leaf-category ids mirror
 * frontend/categories.js - keep CAT_LABELS in sync when categories
 * change. Parent groups, the stores shortcut and unknown ids get an
 * immediate noindex (matching category.js behaviour).
 */
import {
  breadcrumbLd, canonicalLink, esc, injectBeforeHeadClose, ldScript,
  noindexMeta, replaceMetaDesc, replaceTitle, serveEnhanced,
} from "./_ssr.js";

/* id -> { label, drop } for indexable leaf categories only. */
const CAT_LABELS = {
  bf: { label: "Black Friday", drop: true },
  bundle: { label: "PC Builds" },
  bundles: { label: "Bundles" },
  cpu: { label: "CPUs" },
  gpu: { label: "GPUs" },
  mobo: { label: "Motherboards" },
  ram: { label: "Memory (RAM)" },
  nvme: { label: "NVMe" },
  ssd: { label: "SSD" },
  hdd: { label: "HDD" },
  case: { label: "Cases" },
  cooling: { label: "Cooling" },
  psu: { label: "PSUs" },
  monitor: { label: "Monitors" },
  laptop: { label: "Laptops" },
  webcam: { label: "Webcams" },
  mic: { label: "Microphones" },
  gamepad: { label: "Gamepads" },
  keyboard: { label: "Keyboards" },
  mouse: { label: "Mice" },
  headset: { label: "Headsets" },
  gadget: { label: "Accessories" },
};

function build(html, { url, origin }) {
  const catId = url.searchParams.get("cat") || "";
  const cat = CAT_LABELS[catId];

  // cat=stores is a shortcut tile, not a catalogue page: send it to the
  // real stores directory instead of serving a duplicate deals list.
  if (catId === "stores") {
    return Response.redirect(`${origin}/stores`, 301);
  }
  if (!cat) {
    return injectBeforeHeadClose(html, noindexMeta());
  }

  const isDrop = !!cat.drop;
  const label = isDrop ? "Deals" : cat.label;
  const title = isDrop
    ? "Black Friday hardware deals in Morocco: price drops & promos | MHT"
    : `${label} prices in Morocco | compare live deals | MHT`;
  const desc = isDrop
    ? "Black Friday & promotional hardware deals in Morocco, with live " +
      "price drops sorted by discount across every tracked retailer."
    : `Compare ${label.toLowerCase()} prices across Moroccan retailers: ` +
      "live deals, price drops and Discord alerts on MHT.";

  let out = replaceTitle(html, title);
  out = replaceMetaDesc(out, desc);
  out = injectBeforeHeadClose(out,
    canonicalLink(origin, "/category", `?cat=${encodeURIComponent(catId)}`) + "\n" +
    ldScript("mht-breadcrumb-ld", breadcrumbLd(origin, [
      { name: "Home", path: "/" },
      { name: label, path: `/category?cat=${encodeURIComponent(catId)}` },
    ])));

  const guideHint = isDrop
    ? "Products currently on sale at Moroccan retailers."
    : `Live ${label.toLowerCase()} prices across every tracked Moroccan retailer.`;
  out = out.replace("</main>",
    `<noscript><div class="wrap" style="padding:2rem 0">` +
    `<h1>${esc(label)} prices in Morocco</h1>` +
    `<p>${esc(guideHint)} Enable JavaScript for live comparisons, or ` +
    `<a href="/search">search the catalogue</a>.</p>` +
    `</div></noscript>\n</main>`);
  return out;
}

export function onRequestGet(context) {
  return serveEnhanced(context, build);
}
