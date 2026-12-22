/* Mobile navigation - injected on every page. The desktop .nav-links
   hides below 960px; this restores access to page links and the full
   category map through a burger button + slide-over panel. Loads after
   categories.js where present so the category grid can render. */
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
