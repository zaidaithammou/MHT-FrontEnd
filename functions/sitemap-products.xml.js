/* /sitemap-products.xml - eligible product detail pages, generated from
 * the live database by the backend (cached in-process + at the edge). */
import { proxySitemap } from "./_sitemap.js";

export function onRequestGet(context) {
  return proxySitemap(context, "/sitemap-products.xml");
}
