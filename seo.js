/* MHT SEO helper — canonical URL, Open Graph, Twitter Card, JSON-LD.
   Runs on every page; category.js updates title/description first, then
   calls MHT_SEO.apply() once the category is known. */
(function () {
  const ORIGIN = location.origin;
  const SITE_NAME = "MHT | Moroccan Hardware Price Tracker";
  const DEFAULT_DESC =
    "Compare PC hardware prices across Moroccan retailers. Track price drops, restocks and deals, with Discord alerts.";

  function setMeta(attr, key, content) {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function setCanonical(href) {
    let el = document.head.querySelector('link[rel="canonical"]');
    if (!el) {
      el = document.createElement("link");
      el.rel = "canonical";
      document.head.appendChild(el);
    }
    el.href = href;
  }

  function apply() {
    const title = document.title || SITE_NAME;
    const desc =
      (document.querySelector('meta[name="description"]') || {}).content ||
      DEFAULT_DESC;
    const url = ORIGIN + location.pathname + location.search;
    const image = ORIGIN + "/images/og-cover.png";

    setCanonical(url);
    setMeta("property", "og:site_name", SITE_NAME);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:locale", "en_US");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", image);
    setMeta("property", "og:image:width", "1200");
    setMeta("property", "og:image:height", "630");
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", desc);
    setMeta("name", "twitter:image", image);
    setMeta("name", "theme-color", "#1f0d0d");

    // JSON-LD: WebSite + Organization, injected once.
    if (!document.getElementById("mht-jsonld")) {
      const ld = document.createElement("script");
      ld.type = "application/ld+json";
      ld.id = "mht-jsonld";
      ld.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            name: "MHT | Moroccan Hardware Price Tracker",
            url: ORIGIN + "/",
            description: DEFAULT_DESC,
          },
          {
            "@type": "Organization",
            name: "MHT",
            url: ORIGIN + "/",
            logo: ORIGIN + "/favicon.svg",
          },
        ],
      });
      document.head.appendChild(ld);
    }
  }

  window.MHT_SEO = { apply };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", apply);
  } else {
    apply();
  }
})();
