/* /sitemap-pages.xml - static pages, category pages and retailer pages,
 * generated from the live database by the backend. */
import { proxySitemap } from "./_sitemap.js";

export function onRequestGet(context) {
  return proxySitemap(context, "/sitemap-pages.xml");
}
