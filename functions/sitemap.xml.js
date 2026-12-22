/* /sitemap.xml - sitemap index (Pages origin). Children are served by
 * sibling functions that proxy the backend-generated files. */
import { sitemapIndex } from "./_sitemap.js";

export function onRequestGet() {
  return sitemapIndex();
}
