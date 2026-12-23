/* Mobile navigation - injected on every page. The desktop .nav-links
   hides below 960px; this restores access to page links and the full
   category map through a burger button + slide-over panel. Loads after
   categories.js where present so the category grid can render. */

/* ---- Maintenance mode ----
   Full-screen blur overlay shown while the backend is unavailable.
   Set MAINTENANCE = false (or delete this block) to restore the site.
   Styles are injected here so no HTML/CSS cache-bust is needed beyond
   the nav.js?v= bump. */
(function () {
  const MAINTENANCE = true;
  if (!MAINTENANCE) return;

  const css =
    ".mht-maint{position:fixed;inset:0;z-index:9999;display:flex;" +
    "align-items:center;justify-content:center;padding:24px;" +
    "background:rgba(12,8,8,.45);-webkit-backdrop-filter:blur(10px) saturate(.75);" +
    "backdrop-filter:blur(10px) saturate(.75);font-family:var(--font);" +
    "-webkit-user-select:none;user-select:none}"
    + ".mht-maint-card{position:relative;max-width:420px;text-align:center;" +
    "padding:36px 28px;overflow:hidden;border-radius:16px;color:var(--ink,#000103);" +
    "background-color:var(--paper,#fffffa);" +
    "background-image:radial-gradient(140% 90% at 85% -10%,rgba(255,0,0,.28),transparent 60%)," +
    "radial-gradient(120% 80% at -10% 110%,rgba(252,165,165,.55),transparent 65%)," +
    "radial-gradient(circle,var(--paper-2,#eff6ee),transparent 70%);" +
    "border:1px solid var(--line,#1f0d0d29);" +
    "box-shadow:0 24px 60px rgba(0,0,0,.35),var(--sh-1,0 10px 30px -14px rgba(31,13,13,.2))}"
    + ".mht-maint-badge{display:inline-block;font-size:11px;font-weight:700;" +
    "letter-spacing:.14em;text-transform:uppercase;color:#fff;" +
    "background:var(--red,#ff0000);border-radius:999px;" +
    "padding:5px 14px;margin-bottom:16px;box-shadow:0 6px 16px -6px rgba(255,0,0,.55)}"
    + ".mht-maint h1{font-family:var(--display);font-size:30px;font-weight:700;" +
    "letter-spacing:-.02em;line-height:1.1;margin:0 0 10px;color:var(--ink,#000103)}"
    + ".mht-maint p{font-size:14px;line-height:1.6;color:var(--ink-2,#333138);margin:0 0 8px}"
    + ".mht-maint small{display:block;margin-top:14px;font-size:11px;color:var(--mute,#515052)}";

  const el = document.createElement("div");
  el.className = "mht-maint";
  el.setAttribute("role", "alert");
  el.innerHTML =
    '<div class="mht-maint-card">' +
    '<span class="mht-maint-badge">Maintenance</span>' +
    "<h1>We'll be right back</h1>" +
    "<p>Moroccan Hardware Price Tracker is temporarily offline while we " +
    "fix and maintain the backend that powers live prices, comparisons " +
    "and the PC builder.</p>" +
    "<p>This is a one-person project, so please bear with us. We'll get " +
    "the servers back up as soon as possible.</p>" +
    "<small>Thank you for your patience.</small>" +
    "</div>";

  const style = document.createElement("style");
  style.textContent = css;
  (document.head || document.documentElement).appendChild(style);
  document.documentElement.appendChild(el);
  document.body && (document.body.style.overflow = "hidden");
})();

(function () {
  function catTile(c) {
    return `<a class="cat-tile" href="${catHref(c.id)}" title="${c.label}">${_tileInner(c)}</a>`;
  }

  function init() {
    const acts = document.querySelector(".nav-acts");
    if (!acts || acts.querySelector(".nav-burger")) return;

    const burger = document.createElement("button");
    burger.type = "button";
    burger.className = "nav-burger";
    burger.setAttribute("aria-label", "Open menu");
    burger.setAttribute("aria-expanded", "false");
    burger.innerHTML = "<span></span><span></span><span></span>";

    let scrim = document.getElementById("mnavScrim");
    if (!scrim) {
      scrim = document.createElement("div");
      scrim.className = "scrim";
      scrim.id = "mnavScrim";
      document.body.appendChild(scrim);
    }

    const panel = document.createElement("aside");
    panel.className = "mnav";
    panel.id = "mnav";
    panel.setAttribute("aria-hidden", "true");

    const cats =
      typeof CATEGORIES !== "undefined" && typeof catHref === "function"
        ? `<div class="mnav-sec"><span class="kicker">Categories</span>
             <div class="mnav-cats">${CATEGORIES.filter((c) => c.id !== "bf").map(catTile).join("")}</div></div>`
        : "";

    panel.innerHTML = `
      <div class="mnav-head">
        <span class="kicker">Menu</span>
        <button type="button" class="drawer-close" data-mnav-close aria-label="Close menu">✕</button>
      </div>
      <nav class="mnav-links">
        <a href="/#deals">Deals <span class="arrow">→</span></a>
        <a href="/stores">All stores <span class="arrow">→</span></a>
        <a href="/search">Search <span class="arrow">→</span></a>
        <a href="/builder">Build your setup <span class="arrow">→</span></a>
        <a href="/guides">Buying guides <span class="arrow">→</span></a>
        <a href="/#how">How it works <span class="arrow">→</span></a>
        <a href="/#faq">FAQ <span class="arrow">→</span></a>
      </nav>
      <div class="mnav-cta">
        <a class="btn red" href="/builder"><span>Build your setup</span> <span class="arrow">→</span></a>
      </div>
      ${cats}`;

    document.body.appendChild(panel);

    const setOpen = (open) => {
      panel.classList.toggle("on", open);
      scrim.classList.toggle("on", open);
      burger.classList.toggle("on", open);
      burger.setAttribute("aria-expanded", String(open));
      panel.setAttribute("aria-hidden", String(!open));
      document.body.style.overflow = open ? "hidden" : "";
    };

    burger.addEventListener("click", () => setOpen(!panel.classList.contains("on")));
    scrim.addEventListener("click", () => setOpen(false));
    panel.addEventListener("click", (e) => {
      if (e.target.closest("a") || e.target.closest("[data-mnav-close]")) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && panel.classList.contains("on")) setOpen(false);
    });

    acts.prepend(burger);
  }

  /* Sticky nav state, owned by nav.js so every page gets it. The bar sits
     transparent over the top of the page and only turns into a solid glass
     panel once the page scrolls, otherwise cards and category tiles read
     straight through the menu on pages long enough to scroll (search,
     category, stores). */
  function initScrollState() {
    const nav = document.getElementById("nav");
    if (!nav) return;
    const sync = () => nav.classList.toggle("scrolled", scrollY > 12);
    addEventListener("scroll", sync, { passive: true });
    sync();
  }

  /* Feed the real header height to CSS (--head-h) so in-page anchors clear
     both the nav bar and the category subnav beneath it. The header is fixed,
     so without this "How it works" and "FAQ" scroll the section title to the
     very top of the viewport and the menu ends up sitting on top of it. The
     subnav is rendered by categories.js after this file runs, and the dropbar
     changes the height again, so we observe the element instead of measuring
     once. */
  function initHeadOffset() {
    const nav = document.getElementById("nav");
    if (!nav) return;
    const root = document.documentElement;
    const apply = () => {
      const h = Math.round(nav.getBoundingClientRect().height);
      if (h) root.style.setProperty("--head-h", h + "px");
    };
    apply();
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(apply).observe(nav);
    } else {
      addEventListener("resize", apply, { passive: true });
    }
    /* Cross-page links (/#how from a category page) jump while the subnav is
       still unrendered, so realign once every resource is in place. */
    if (location.hash) {
      addEventListener("load", () => {
        let target = null;
        try { target = document.querySelector(location.hash); } catch (e) {}
        if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
      }, { once: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
    document.addEventListener("DOMContentLoaded", initScrollState);
    document.addEventListener("DOMContentLoaded", initHeadOffset);
  } else {
    init();
    initScrollState();
    initHeadOffset();
  }
})();
