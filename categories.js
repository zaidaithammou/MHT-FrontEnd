/* MHT category definitions - shared by homepage subnav and category pages.
   kw = OR-terms sent to /deals?q= (backend: "|" = OR groups, spaces = AND).
   ex = phrases sent to /deals?ex= - excluded from name/brand/model. */
const BUN = "portable|laptop|notebook|macbook|mac book|chromebook|thinkpad|ideapad|ideacentre|thinkcentre|surface|pc portable|ordinateur|tour gaming|pc gamer|pc de bureau|pc fixe|pc assemble|pc monté|config|configuration|build|nitro|predator|victus|omen|inspiron|optiplex|prodesk|elitebook|probook|pavilion|vivobook|zenbook|aspire|extensa|legion|zephyrus|helios|katana|spectre|gram|imac|mac mini|mac pro|xps|zbook|precision|yoga|vector|blade|modern|desktop|all-in-one|tout-en-un|ps5|playstation|xbox|nintendo|switch oled|console|pro tower|sff|tiny|hp 14|hp 15|hp 24|hp 25|hp 27|g16|g15|g14|a16|a15|raider|stealth|galaxy book|surface book|flow x|creator|prestige|envy|vostro|latitude|setup|complet|venom|pack| + |gaming pc|pc gaming|loq|cyborg|crosshair 1|f16|f15|vortex|scar|a18|a17|pro max|pc pro|workstation|station de travail|station travail|serveur|server rack|poweredge|proliant|thinkstation|r760|r660|r760xs|optiplex tower|precision tower";
const PARTS = "carte graphique|rtx|gtx|radeon|geforce|processeur|cpu|ryzen|carte mère|motherboard|alimentation|psu|moniteur|écran|display|manette|gamepad|joystick|webcam|casque|ssd|nvme|m.2|hdd|ddr4|ddr5|barrette|mémoire|boîtier|châssis|case|ventirad|refroidissement|watercooling|aio|ventilateur|clavier|souris|onduleur|switch|routeur|carte son|carte réseau|microsd|micro sd|carte sd|carte mémoire|câble|cable|adaptateur|convertisseur|hdmi|dvi|splitter|riser|externe|enclosure|lecteur|dock";
const CATEGORIES = [
  { id: "bf",      label: "Black Friday",    icon: "/images/icons/black-friday-sales.webp", cls: "bf", action: "drop" },
  { id: "stores",  label: "All Stores",      icon: "/images/icons/store.webp",            action: "stores", href: "/stores.html" },
  { id: "bundle",  label: "PC Builds",       icon: "/images/icons/prebuild.webp",         kw: "pc gamer|gaming pc|pc fixe|pc de bureau|tour gaming|config|setup|venom|vortex|scar|bundle|pc assemble|pc monté|pc pro", ex: "portable|laptop|notebook|macbook|chromebook|thinkpad|ideapad|surface|pc portable|ordinateur portable|imac|mac mini|mac pro|tout-en-un|all-in-one|moniteur|écran|display|souris|mouse|clavier|keyboard|casque|headset|manette|gamepad|webcam|boîtier|carte mère|motherboard|case|alimentation|psu|barrette|ddr4|ddr5|onduleur|switch|routeur|carte son|carte réseau|microsd|carte sd|carte mémoire|câble|cable|hdmi|dvi|splitter|riser|externe|enclosure|lecteur|dock|ventirad|refroidissement|watercooling|aio|ventilateur|pâte|pate" },
  { id: "bundles", label: "Bundles",        icon: "/images/icons/bundle.webp",           kw: "combo|combin|ensemble|en 1|in 1|pack |clavier.*souris|souris.*clavier", ex: "pc gamer|gaming pc|setup complet|setup gaming|ryzen|rtx|gtx|radeon|processeur|cpu|ordinateur|portable" },
  { id: "cpu",     label: "CPUs",            icon: "/images/icons/processor.webp",        kw: "processeur|cpu|ryzen|pentium|celeron|i3|i5|i7|i9|threadripper|fx-", ex: BUN + "|" + PARTS.replace("processeur|cpu|ryzen|", "") + "|cooler|refroidisseur|dissipateur|boitier" },
  { id: "gpu",     label: "GPUs",            icon: "/images/icons/gpu.webp",              kw: "graphique|rtx|gtx|radeon|vga|geforce", ex: BUN + "|" + PARTS.replace("carte graphique|rtx|gtx|radeon|geforce|", "") + "|boitier" },
  { id: "mobo",    label: "Motherboards",    icon: "/images/icons/motherboard.webp",      kw: "mère|mere|motherboard|b450|b550|b650|b840|x670|x870|h610|h670|h810|a620|a520|z790|z890|b860|b760", ex: BUN + "|" + PARTS.replace("carte mère|motherboard|", "") + "|boitier" },
  { id: "ram",     label: "Memory (RAM)",    icon: "/images/icons/ram-memory.webp",       kw: "ddr4|ddr5|barrette|mémoire|memoire|ram", ex: BUN + "|" + PARTS.replace("ddr4|ddr5|barrette|mémoire|", "").replace("|ram", "") + "|boitier" },
  { id: "storage", label: "Storage",         icon: "/images/icons/storage.webp",          children: ["nvme", "ssd", "hdd"] },
  { id: "nvme",    label: "NVMe",            icon: "/images/icons/m.2-memory.webp",       parent: "storage", kw: "nvme|m.2", ex: BUN + "|" + PARTS.replace("nvme|m.2|", "") + "|boitier" },
  { id: "ssd",     label: "SSD",             icon: "/images/icons/ssd.webp",               parent: "storage", kw: "ssd|état|etat", ex: BUN + "|nvme|m.2|hdd|mécanique|mecanique|" + PARTS.replace("ssd|nvme|m.2|hdd|", "") + "|boitier" },
  { id: "hdd",     label: "HDD",             icon: "/images/icons/hdd.webp",               parent: "storage", kw: "hdd|mécanique|mecanique|sata", ex: BUN + "|ssd|nvme|m.2|" + PARTS.replace("hdd|", "") + "|boitier" },
  { id: "case",    label: "Cases",           icon: "/images/icons/case.webp",              kw: "boîtier|boitier|châssis|chassis|tour", ex: BUN + "|" + PARTS.replace("boîtier|châssis|case|", "") + "|disque dur|usb 3|usb3|sata" },
  { id: "cooling", label: "Cooling",         icon: "/images/icons/fan.webp",               kw: "ventirad|cooler|refroidissement|watercooling|ventilateur|refroidisseur", ex: BUN + "|moniteur|écran|display|chaise|gaming chair|" + PARTS.replace("ventirad|refroidissement|watercooling|aio|ventilateur|", "") + "|boitier|case|all-in-one|tout-en-un|pâte thermique|pate thermique|thermal paste|thermal pad|pad thermique|mouse pad|tapis|gaming pad|control pad|fan controller|contrôleur|controller|alimentation|psu|80 plus|80plus|modular|watt|bronze|gold|platinum|titanium|masterbox|masterframe|mastercase|masterwatt|mwe |elite gold|elite 3|elite 5|elite 6|haf |caliber|cosmos|td500|hyperion|q60|thicc|y70|l900|frame 3|frame 4|frame 5|4000d|5000d|3500x|frame rs" },
  { id: "psu",     label: "PSUs",            icon: "/images/icons/power-supply.webp",      kw: "alimentation|psu|bronze|gold|platinum|titanium", ex: BUN + "|" + PARTS + "|boitier" },
  { id: "monitor", label: "Monitors",        icon: "/images/icons/monitor.webp",           kw: "moniteur|monitor|écran|ecran|display", ex: "portable|laptop|notebook|macbook|pc portable|ordinateur|tour gaming|pc gamer|pc de bureau|pc fixe|pc assemble|config|build|imac|tout-en-un|" + PARTS.replace("moniteur|écran|display|", "") + "|light bar|barre led|lampe|support|gas spring|fixation|bras" },
  { id: "laptop",  label: "Laptops",         icon: "/images/icons/laptop.webp",            kw: "portable|laptop|notebook|macbook|chromebook|thinkpad|ideapad|yoga|surface|zephyrus|predator|helios|katana|spectre|gram", ex: "sac|housse|étui|etui|chargeur|adaptateur|cover|film|stylet|dock|support|souris|clavier|casque|manette|webcam|thermal|pâte|pate|gramme|portable ssd|ssd externe" },
  { id: "streaming", label: "Streaming",     icon: "/images/icons/streaming.webp",       children: ["webcam", "mic"] },
  { id: "webcam",  label: "Webcams",         icon: "/images/icons/webcam.webp",            parent: "streaming", kw: "webcam" },
  { id: "mic",     label: "Microphones",    icon: "/images/icons/microphone.webp",      parent: "streaming", kw: "microphone|micro usb|micro-phone|yeti|snowball|tonor|maono|fifine|astromic|quadcast|hyperx solo|rode nt|bm-?[578]|pga2|bm7|bm8", ex: "casque|headset|écouteur|ecouteur|earbud|earphone|micro sd|microsd|micro sdxc|micro usb.*ssd|ssd.*micro" },
  { id: "gamepad", label: "Gamepads",        icon: "/images/icons/joystick.webp",          kw: "manette|gamepad|joystick|contrôleur|controleur" },
  { id: "keyboard", label: "Keyboards",      icon: "/images/icons/keyboard.webp",         kw: "clavier|keyboard", ex: BUN + "|" + PARTS.replace("clavier|", "") + "|support|housse|étui|etui" },
  { id: "mouse",   label: "Mice",            icon: "/images/icons/mouse.webp",            kw: "souris|mouse|g305|g502|g703|g903|g pro", ex: BUN + "|" + PARTS.replace("souris|", "") + "|clavier|keyboard|pad|tapis|support|housse|étui|etui" },
  { id: "headset", label: "Headsets",        icon: "/images/icons/headset.webp",          kw: "casque|headset|écouteur|ecouteur|headphone|earbuds|earphone|airpods|buds", ex: BUN + "|" + PARTS.replace("casque|", "") + "|clavier|keyboard|souris|mouse|manette|gamepad|webcam|support|housse|étui|etui|microphone" },
  { id: "gadget",  label: "Accessories",     icon: "/images/icons/gadget.webp",           kw: "accessoire|accessories|gadget|support|hub|dock|étui|housse|chargeur|câble|rallonge|onduleur|ups|enceinte|speaker|micro|caméra|camera|imprimante|scanner|amplificateur|dac|projecteur|vidéoprojecteur|manette|webcam|clavier|souris|casque|headset|gamepad", ex: BUN + "|" + PARTS.replace("clavier|souris|casque|manette|gamepad|joystick|webcam|", "") },
];
const catById = (id) => CATEGORIES.find((c) => c.id === id);
const catHref = (id) => (id === "stores" ? "/stores.html" : `/category.html?cat=${id}`);
const TOP_CATS = CATEGORIES.filter((c) => !c.parent);          // top-level tiles
const catChildren = (c) => (c.children || []).map(catById).filter(Boolean);

/* Detect the storefront category for a product: AI-assigned category
   wins; otherwise first keyword match against name+brand+model. */
function detectCategory(d) {
  const ai = d && d.specs && d.specs.category;
  const bundleOk = (c) => c.id !== "bundle" || bundleHasParts(d);
  if (ai && catById(ai) && !["bf", "stores"].includes(ai) && bundleOk(catById(ai)))
    return catById(ai);
  const text = `${d.name || ""} ${d.brand || ""} ${d.model || ""}`.toLowerCase();
  for (const c of CATEGORIES) {
    if (!c.kw || ["bf", "stores"].includes(c.id)) continue;
    if (!bundleOk(c)) continue;
    if (c.kw.split("|").some((t) => t && text.includes(t.toLowerCase()))) return c;
  }
  return null;
}

/* A "PC build" must contain at least two distinct computer components -
   a single GPU or RAM stick is never a build. */
const BUNDLE_PART_KEYS = ["cpu", "gpu", "ram", "storage", "psu", "cooling"];
function bundleHasParts(d) {
  if (!d || !d.specs || typeof d.specs !== "object") return false;
  return BUNDLE_PART_KEYS.filter((k) => d.specs[k]).length >= 2;
}

/* ---------------- subnav renderer (shared by all pages) ---------------- */
const ICON_V = "?v=35"; // bump when icon files are replaced
function _tileInner(c) {
  return `<span class="ic"><img src="${c.icon}${ICON_V}" alt="${c.label}" width="34" height="34" loading="lazy" style="width:34px;height:34px;object-fit:contain;display:block"></span>
      <span class="lb">${c.label}</span>`;
}

let _activeCatId = null;
function renderCategoryTiles(el, activeId) {
  if (!el) return;
  _activeCatId = activeId;
  closeCatDrop();
  const activeKids = new Set(
    TOP_CATS.filter((c) => catChildren(c).some((k) => k.id === activeId)).map((c) => c.id)
  );
  el.innerHTML = TOP_CATS.map((c) => {
    if (c.children) {
      const on = activeKids.has(c.id) ? " on" : "";
      return `<div class="cat-item has-drop" data-parent="${c.id}">
        <button type="button" class="cat-tile parent${on}" title="${c.label}">${_tileInner(c)}</button></div>`;
    }
    return `<div class="cat-item"><a class="cat-tile ${c.cls || ""}${c.id === activeId ? " on" : ""}" href="${catHref(c.id)}" title="${c.label}">${_tileInner(c)}</a></div>`;
  }).join("");
  bindCategoryDrops(el);
}

/* The dropdown is an in-flow second row inside .subnav - it expands the
   menu and pushes page content down, never overlays it. */
function _dropbar() {
  const subnav = document.querySelector(".subnav");
  if (!subnav) return null;
  let bar = subnav.querySelector(":scope > .cat-dropbar");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "cat-dropbar";
    bar.hidden = true;
    subnav.appendChild(bar);
  }
  return bar;
}

function openCatDrop(parentId, activeId) {
  const parent = TOP_CATS.find((c) => c.id === parentId);
  const bar = _dropbar();
  if (!parent || !bar) return;
  bar.innerHTML = catChildren(parent).map((k) =>
    `<a class="cat-tile${k.id === activeId ? " on" : ""}" href="${catHref(k.id)}" title="${k.label}">${_tileInner(k)}</a>`
  ).join("");
  bar.hidden = false;
  bar.dataset.parent = parentId;
  const wrap = document.querySelector(`.cat-item.has-drop[data-parent="${parentId}"]`);
  if (wrap) wrap.classList.add("open");
}

function closeCatDrop() {
  const bar = document.querySelector(".cat-dropbar");
  if (bar) { bar.hidden = true; bar.innerHTML = ""; delete bar.dataset.parent; }
  $$(".cat-item.has-drop.open").forEach((w) => w.classList.remove("open"));
}

let _dropBound = false;
function bindCategoryDrops(root) {
  if (_dropBound) return;
  _dropBound = true;
  root.addEventListener("click", (e) => {
    const wrap = e.target.closest(".cat-item.has-drop");
    if (wrap && e.target.closest(".cat-tile.parent")) {
      e.preventDefault();
      const pid = wrap.dataset.parent;
      const bar = document.querySelector(".cat-dropbar");
      if (bar && !bar.hidden && bar.dataset.parent === pid) closeCatDrop();
      else openCatDrop(pid, _activeCatId);
      return;
    }
    if (!e.target.closest(".cat-dropbar")) closeCatDrop();
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".cat-item.has-drop") && !e.target.closest(".cat-dropbar"))
      closeCatDrop();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCatDrop(); });
}

/* ---------------- category filters ----------------
   Each facet: { key, label, options:[{label, q?, ex?, pmin?, pmax?, minOffers?}] }
   - q   : extra AND-terms merged into every /deals keyword group
   - ex  : extra OR-exclusion phrases appended to /deals?ex=
   - pmin/pmax : price range params; minOffers : multi-store filter     */
const F_PRICE = {
  key: "price", label: "Price (MAD)",
  options: [
    { label: "Under 500",        pmax: 500 },
    { label: "500 \u2013 1,000",      pmin: 500,  pmax: 1000 },
    { label: "1,000 \u2013 3,000",    pmin: 1000, pmax: 3000 },
    { label: "3,000 \u2013 6,000",    pmin: 3000, pmax: 6000 },
    { label: "Over 6,000",       pmin: 6000 },
  ],
};
const F_STORES = {
  key: "stores", label: "Store coverage",
  options: [
    { label: "2+ stores", minOffers: 2 },
    { label: "3+ stores", minOffers: 3 },
    { label: "4+ stores", minOffers: 4 },
  ],
};
const F_Q = (label, q, ex) => ({ label, q, ex });
const F_RANGE = (label, pmin, pmax) => ({ label, pmin, pmax });
/* Spec-backed facet: "field:term" filters on the AI-extracted spec value
   (substring, digit-bounded); "field==term" requires exact equality. */
const F_SPEC = (label, spec) => ({ label, spec });

/* Facets are spec-driven where the AI enrichment provides structured
   values (F_SPEC → fq "field:term"), falling back to name keywords
   (F_Q) for things like vendor that aren't spec fields. */
const CATEGORY_FACETS = {
  cpu: [
    { key: "vendor", label: "Vendor", options: [F_Q("AMD Ryzen", "ryzen"), F_Q("Intel", "core i|core ultra|intel")] },
    { key: "socket", label: "Socket", options: [F_SPEC("AM4", "socket:am4"), F_SPEC("AM5", "socket:am5"), F_SPEC("LGA1700", "socket:lga1700"), F_SPEC("LGA1851", "socket:lga1851"), F_SPEC("LGA1200", "socket:lga1200")] },
  ],
  gpu: [
    { key: "vendor", label: "Vendor", options: [F_Q("NVIDIA", "nvidia|geforce"), F_Q("AMD", "radeon")] },
    { key: "vram", label: "VRAM", options: [F_SPEC("8 GB", "vram:8gb"), F_SPEC("12 GB", "vram:12gb"), F_SPEC("16 GB", "vram:16gb"), F_SPEC("24 GB", "vram:24gb")] },
  ],
  mobo: [
    { key: "socket", label: "Socket", options: [F_SPEC("AM4", "socket:am4"), F_SPEC("AM5", "socket:am5"), F_SPEC("LGA1700", "socket:lga1700"), F_SPEC("LGA1851", "socket:lga1851")] },
    { key: "form", label: "Form factor", options: [F_SPEC("ATX", "form_factor==atx"), F_SPEC("Micro-ATX", "form_factor:micro-atx|matx|microatx"), F_SPEC("Mini-ITX", "form_factor:itx|mini-itx|miniitx")] },
  ],
  ram: [
    { key: "type", label: "Memory type", options: [F_SPEC("DDR4", "memory_type:ddr4"), F_SPEC("DDR5", "memory_type:ddr5")] },
    { key: "cap", label: "Capacity", options: [F_SPEC("8 GB", "capacity:8gb"), F_SPEC("16 GB", "capacity:16gb"), F_SPEC("32 GB", "capacity:32gb"), F_SPEC("64 GB", "capacity:64gb")] },
    { key: "ff", label: "Form factor", options: [F_SPEC("Desktop (DIMM)", "form_factor==dimm|udimm"), F_SPEC("Laptop (SODIMM)", "form_factor:sodimm|so-dimm")] },
  ],
  nvme: [
    { key: "cap", label: "Capacity", options: [F_SPEC("500 GB", "capacity:500gb"), F_SPEC("1 TB", "capacity:1tb"), F_SPEC("2 TB", "capacity:2tb"), F_SPEC("4 TB", "capacity:4tb")] },
    { key: "ff", label: "Form factor", options: [F_SPEC("2280", "form_factor:2280"), F_SPEC("2230", "form_factor:2230")] },
    { key: "gen", label: "Interface", options: [F_SPEC("PCIe 4.x", "interface:gen4|pcie4|4x4"), F_SPEC("PCIe 3.x", "interface:gen3|3x4")] },
  ],
  ssd: [
    { key: "cap", label: "Capacity", options: [F_SPEC("500 GB", "capacity:500gb"), F_SPEC("1 TB", "capacity:1tb"), F_SPEC("2 TB", "capacity:2tb"), F_SPEC("4 TB", "capacity:4tb")] },
    { key: "type", label: "Type", options: [F_SPEC("SATA", "interface:sata"), F_SPEC("Portable / external", "type:portable|external")] },
  ],
  hdd: [
    { key: "cap", label: "Capacity", options: [F_SPEC("1 TB", "capacity:1tb"), F_SPEC("2 TB", "capacity:2tb"), F_SPEC("4 TB", "capacity:4tb"), F_SPEC("8 TB", "capacity:8tb")] },
    { key: "type", label: "Type", options: [F_SPEC("SATA", "interface:sata"), F_SPEC("External", "type:external")] },
    { key: "ff", label: "Form factor", options: [F_SPEC('3.5"', "form_factor:3.5"), F_SPEC('2.5"', "form_factor:2.5")] },
  ],
  case: [
    { key: "type", label: "Case type", options: [F_SPEC("Mid tower", "type:mid"), F_SPEC("Full tower", "type:full"), F_SPEC("Mini tower", "type:mini")] },
    { key: "color", label: "Color", options: [F_SPEC("Black", "color:black|noir"), F_SPEC("White", "color:white|blanc")] },
  ],
  cooling: [
    { key: "type", label: "Type", options: [F_SPEC("AIO liquid", "cooling_type:aio"), F_SPEC("Air", "cooling_type:air")] },
    { key: "rad", label: "Radiator", options: [F_SPEC("240 mm", "radiator_size:240mm"), F_SPEC("280 mm", "radiator_size:280mm"), F_SPEC("360 mm", "radiator_size:360mm"), F_SPEC("420 mm", "radiator_size:420mm")] },
    { key: "fan", label: "Fan size", options: [F_SPEC("120 mm", "fan_size:120mm"), F_SPEC("140 mm", "fan_size:140mm")] },
  ],
  psu: [
    { key: "watts", label: "Output", options: [F_SPEC("550 W", "watts:550w"), F_SPEC("650 W", "watts:650w"), F_SPEC("750 W", "watts:750w"), F_SPEC("850 W", "watts:850w"), F_SPEC("1000 W+", "watts:1000w|1100w|1200w|1300w|1500w|1600w|2000w|2200w")] },
    { key: "eff", label: "Efficiency", options: [F_SPEC("Bronze", "efficiency:bronze"), F_SPEC("Gold", "efficiency:gold"), F_SPEC("Platinum", "efficiency:platinum"), F_SPEC("Titanium", "efficiency:titanium")] },
    { key: "mod", label: "Modularity", options: [F_SPEC("Full modular", "modularity:full|fully|modulaire")] },
  ],
  monitor: [
    { key: "size", label: "Size", options: [F_SPEC('24"', 'size:24"'), F_SPEC('27"', 'size:27"'), F_SPEC('32"', 'size:32"'), F_SPEC('34"', 'size:34"')] },
    { key: "hz", label: "Refresh rate", options: [F_SPEC("144 Hz", "refresh_rate:144hz"), F_SPEC("165 Hz", "refresh_rate:165hz"), F_SPEC("180 Hz", "refresh_rate:180hz"), F_SPEC("240 Hz", "refresh_rate:240hz"), F_SPEC("360 Hz", "refresh_rate:360hz")] },
    { key: "panel", label: "Panel", options: [F_SPEC("IPS", "panel:ips"), F_SPEC("VA", "panel:va"), F_SPEC("OLED", "panel:oled")] },
    { key: "res", label: "Resolution", options: [F_SPEC("Full HD", "resolution:fhd|1080p|1920x1080"), F_SPEC("2K / QHD", "resolution:2k|1440p|2560x1440|2560x1600"), F_SPEC("4K / UHD", "resolution:4k|3840")] },
  ],
  laptop: [
    { key: "size", label: "Screen size", options: [F_SPEC('14"', 'display:14"'), F_SPEC('15\u201316"', 'display:15"|15.6"|16"'), F_SPEC('17"+', 'display:17"')] },
    { key: "hz", label: "Refresh rate", options: [F_SPEC("144 Hz", "refresh_rate:144hz"), F_SPEC("165 Hz", "refresh_rate:165hz"), F_SPEC("240 Hz", "refresh_rate:240hz")] },
    { key: "ram", label: "RAM", options: [F_SPEC("8 GB", "ram:8gb"), F_SPEC("16 GB", "ram:16gb"), F_SPEC("32 GB", "ram:32gb"), F_SPEC("64 GB", "ram:64gb")] },
    { key: "st", label: "Storage", options: [F_SPEC("512 GB", "storage:512gb"), F_SPEC("1 TB", "storage:1tb"), F_SPEC("2 TB", "storage:2tb")] },
  ],
  webcam: [
    { key: "res", label: "Resolution", options: [F_SPEC("1080p", "resolution:1080p"), F_SPEC("4K", "resolution:4k"), F_SPEC("720p", "resolution:720p")] },
    { key: "conn", label: "Connection", options: [F_SPEC("USB", "connection:usb")] },
  ],
  mic: [
    { key: "conn", label: "Connection", options: [F_SPEC("USB", "connection:usb"), F_SPEC("XLR", "connection:xlr"), F_SPEC("Wireless", "connection:2.4|wireless|bluetooth")] },
    { key: "type", label: "Type", options: [F_SPEC("Dynamic", "type:dynamic"), F_SPEC("Condenser", "type:condenser")] },
  ],
  gamepad: [
    { key: "conn", label: "Connection", options: [F_SPEC("Wireless", "connection:wireless|2.4|bluetooth"), F_SPEC("Wired", "connection:wired|filaire|usb")] },
    { key: "type", label: "Type", options: [F_SPEC("Racing wheel", "type:racing")] },
  ],
  keyboard: [
    { key: "conn", label: "Connection", options: [F_SPEC("Wireless", "connection:wireless"), F_SPEC("Bluetooth", "connection:bluetooth"), F_SPEC("USB / wired", "connection:usb|wired|filaire")] },
    { key: "layout", label: "Layout", options: [F_SPEC("AZERTY", "layout:azerty"), F_SPEC("QWERTY", "layout:qwerty")] },
    { key: "sw", label: "Switch", options: [F_SPEC("Mechanical", "type:mechanical"), F_SPEC("Magnetic", "switch_type:magnetic"), F_SPEC("Membrane", "type:membrane")] },
  ],
  mouse: [
    { key: "conn", label: "Connection", options: [F_SPEC("Wireless", "connection:wireless|2.4"), F_SPEC("Bluetooth", "connection:bluetooth"), F_SPEC("Wired", "connection:wired|usb")] },
    { key: "sensor", label: "Sensor", options: [F_SPEC("PixArt", "sensor:pixart|paw"), F_SPEC("Logitech HERO", "sensor:hero")] },
  ],
  headset: [
    { key: "conn", label: "Connection", options: [F_SPEC("Wireless", "connection:wireless|2.4"), F_SPEC("Bluetooth", "connection:bluetooth"), F_SPEC("Wired", "connection:wired|usb|jack|3.5")] },
    { key: "type", label: "Type", options: [F_SPEC("Over-ear", "type:over-ear|over ear"), F_SPEC("Earbuds / TWS", "type:earbuds|tws|in-ear|on-ear")] },
  ],
  bundle: [
    { key: "gpu", label: "GPU generation", options: [F_SPEC("RTX 40 series", "gpu:rtx4"), F_SPEC("RTX 50 series", "gpu:rtx5"), F_SPEC("AMD", "gpu:radeon")] },
    { key: "ram", label: "RAM", options: [F_SPEC("16 GB", "ram:16gb"), F_SPEC("32 GB", "ram:32gb"), F_SPEC("64 GB", "ram:64gb")] },
    { key: "st", label: "Storage", options: [F_SPEC("512 GB", "storage:512gb"), F_SPEC("1 TB", "storage:1tb"), F_SPEC("2 TB", "storage:2tb")] },
  ],
  bundles: [
    { key: "type", label: "Combo type", options: [F_Q("Keyboard + Mouse", "clavier"), F_Q("Headset combo", "casque"), F_Q("Controller combo", "manette")] },
    { key: "conn", label: "Connection", options: [F_SPEC("Wireless", "connection:wireless"), F_SPEC("Bluetooth", "connection:bluetooth"), F_SPEC("Wired", "connection:wired|usb|filaire")] },
    { key: "layout", label: "Layout", options: [F_SPEC("AZERTY", "layout:azerty"), F_SPEC("QWERTY", "layout:qwerty")] },
  ],
  gadget: [
    { key: "type", label: "Type", options: [F_SPEC("Cables", "type:cable"), F_SPEC("Mouse pads", "type:mousepad|mouse pad"), F_SPEC("Bags", "type:backpack|bag|sac"), F_SPEC("Printers", "type:printer|imprimante"), F_SPEC("Chairs", "type:chair|chaise")] },
    { key: "conn", label: "Connection", options: [F_SPEC("USB-C", "connection:usb-c"), F_SPEC("Wireless", "connection:wireless"), F_SPEC("Bluetooth", "connection:bluetooth")] },
  ],
};

/* Facet list for a category page: category-specific groups, then the
   universal price + store-coverage filters. */
function categoryFacets(catId) {
  const own = CATEGORY_FACETS[catId] || [];
  return [...own, F_PRICE, F_STORES];
}

const SPEC_FIELDS = {
  cpu:     [["socket","Socket"],["cores","Cores"],["threads","Threads"],["base_clock","Base clock"],["boost_clock","Boost clock"],["cache","Cache"],["tdp","TDP"],["memory_type","Memory"],["i_gpu","Integrated GPU"]],
  gpu:     [["chipset","GPU"],["vram","VRAM"],["bus","Bus"],["tdp","TDP"],["outputs","Outputs"],["cooling_type","Cooling"]],
  mobo:    [["socket","Socket"],["chipset","Chipset"],["form_factor","Form factor"],["memory_slots","Memory slots"],["max_memory","Max memory"],["storage","Storage"],["wifi","Wi-Fi"]],
  ram:     [["type","Type"],["capacity","Capacity"],["speed","Speed"],["cas_latency","CAS latency"],["form_factor","Form factor"],["modules","Modules"]],
  nvme:    [["capacity","Capacity"],["interface","Interface"],["form_factor","Form factor"],["read_speed","Read"],["write_speed","Write"],["dram","DRAM cache"]],
  ssd:     [["capacity","Capacity"],["interface","Interface"],["form_factor","Form factor"],["read_speed","Read"],["write_speed","Write"]],
  hdd:     [["capacity","Capacity"],["interface","Interface"],["rpm","RPM"],["form_factor","Form factor"]],
  case:    [["type","Type"],["motherboard_support","Motherboard support"],["gpu_clearance","GPU clearance"],["radiator_support","Radiator support"],["fans","Fans"]],
  cooling: [["type","Type"],["socket_support","Socket support"],["radiator_size","Radiator"],["fan_size","Fan size"],["tdp_rating","TDP rating"]],
  psu:     [["watts","Output"],["efficiency","Efficiency"],["modularity","Modularity"],["connectors","Connectors"]],
  monitor: [["size","Size"],["resolution","Resolution"],["refresh_rate","Refresh rate"],["panel","Panel"],["response_time","Response time"]],
  laptop:  [["cpu","CPU"],["gpu","GPU"],["ram","RAM"],["storage","Storage"],["display","Display"],["battery","Battery"],["os","OS"]],
  webcam:  [["resolution","Resolution"],["fps","Frame rate"],["connection","Connection"],["microphone","Microphone"]],
  mic:     [["type","Type"],["connection","Connection"],["pattern","Polar pattern"],["frequency_response","Frequency response"]],
  gamepad: [["connection","Connection"],["platform","Platform"],["battery","Battery"],["rumble","Rumble"],["back_paddles","Back paddles"]],
  keyboard:[["type","Type"],["connection","Connection"],["layout","Layout"],["backlight","Backlight"],["switch_type","Switches"]],
  mouse:   [["connection","Connection"],["sensor","Sensor"],["dpi","DPI"],["buttons","Buttons"],["battery","Battery"],["weight","Weight"]],
  headset: [["type","Type"],["connection","Connection"],["driver","Driver"],["battery","Battery"],["mic","Microphone"],["platform","Platform"]],
  bundle:  [["cpu","CPU"],["gpu","GPU"],["ram","RAM"],["storage","Storage"],["psu","PSU"],["cooling","Cooling"]],
  bundles: [["contents","Contents"],["connection","Connection"],["platform","Platform"]],
  gadget:  [["type","Type"],["connection","Connection"],["compatibility","Compatibility"],["contents","Contents"]],
};

const _RE = {
  capacity: /(?:^|\s)(\d+(?:[.,]\d+)?)\s*(tb|gb)\b/i,
  ddr: /ddr([45])[-\s]?(\d{3,5})/i,
  rtx: /\b(rtx\s*\d{4}(?:\s*(?:ti|super|xt))?)/i,
  gtx: /\b(gtx\s*\d{4}(?:\s*(?:ti|super))?)/i,
  radeon: /\b(radeon\s*(?:rx\s*)?\d{4}(?:\s*(?:xt|gre))?)/i,
  ryzen: /\b(ryzen\s*[3579]?\s*\d{4}[a-z0-9x ]*)/i,
  i5i7: /\b(core\s*i[3579][-\s]?\d{4,5}[a-z]*|i[3579][-\s]?\d{4,5}[a-z]*|core\s*ultra\s*\d{3}[a-z ]*)/i,
  socket: /\b(am[45]|lga\s?-?\s?\d{4}|fm\d{1,2})\b/i,
  watts: /\b(\d{3,4})\s*w(?:att)?s?\b/i,
  size: /\b(\d{2}(?:[.,]\d+)?)\s*(?:pouces?|polegadas|inch(?:es)?|″|")/i,
  hz: /\b(\d{3,4})\s*hz\b/i,
  res: /\b(4k|uhd|wqhd|qhd|fhd|full\s*hd|1080p|1440p|2160p|2k)\b/i,
  iface: /\b(nvme(?:\s*(?:pcie)?\s*\d(?:\.\d)?)?|pcie\s*\d(?:\.\d)?|sata(?:\s*(?:iii|ii|i))?|m\.?2|usb(?:-c)?\s*\d(?:\.\d)?)\b/i,
};
const _cap = (s) => { const m = String(s || "").match(_RE.capacity); return m ? `${m[1].replace(",", ".")} ${m[2].toUpperCase()}` : null; };
const _first = (re) => (s) => { const m = String(s || "").match(re); return m ? m[1].trim().replace(/\s+/g, " ") : null; };

const NAME_PARSERS = {
  cpu: { socket: _first(_RE.socket), cores: _first(/(\d{1,2})[\s-]?(?:coeurs?|cores?|curs?)/i), threads: _first(/(\d{1,2})[\s-]?(?:threads?|threads)/i), base_clock: _first(/\b(\d[.,]\d)\s*ghz\b/i), boost_clock: _first(/\b(?:boost|up to|max)[^\d]{0,10}(\d[.,]\d)\s*ghz\b/i), tdp: _first(_RE.watts), i_gpu: _first(/\b(vega\s*\d+|radeon\s*graphics|uhd\s*graphics|iris\s*xe)\b/i), memory_type: (s) => { const m = String(s || "").match(_RE.ddr); return m ? `DDR${m[1]}-${m[2]}` : null; } },
  gpu: { chipset: (s) => _first(_RE.rtx)(s) || _first(_RE.gtx)(s) || _first(_RE.radeon)(s), vram: (s) => { const m = String(s || "").match(/\b(\d{1,2})\s*gb\b/i); return m && /rtx|gtx|radeon|geforce|vram/i.test(s) ? `${m[1]} GB` : null; }, bus: _first(/\b(pci[\s-]?e?\s*\d(?:\.\d)?(?:\s*x\d+)?)\b/i), tdp: _first(_RE.watts) },
  mobo: { socket: _first(_RE.socket), chipset: _first(/\b([abxzh]\d{3}[a-z]?|z\d{3}[a-z]?|h\d{3}[a-z]?|b\d{3}[a-z]?)\b/i), form_factor: _first(/\b(atx|micro[\s-]?atx|matx|itx|mini[\s-]?itx|eatx)\b/i) },
  ram: { type: (s) => { const m = String(s || "").match(_RE.ddr); return m ? `DDR${m[1]}-${m[2]}` : null; }, capacity: _cap, speed: (s) => { const m = String(s || "").match(_RE.ddr); return m ? `${m[2]} MT/s` : null; }, form_factor: _first(/\b(sodimm|dimm|so[\s-]?dimm)\b/i) },
  nvme: { capacity: _cap, interface: _first(_RE.iface), form_factor: _first(/\b(m\.?2|2280|2260|2242|2230)\b/i) },
  ssd: { capacity: _cap, interface: _first(_RE.iface), form_factor: _first(/\b(2\.5|m\.?2|sata)\b/i) },
  hdd: { capacity: _cap, interface: _first(_RE.iface), rpm: _first(/\b(\d{3,4})\s*rpm\b/i), form_factor: _first(/\b(3\.5|2\.5|2,5)\s*(?:"|pouces?|polegadas)?/i) },
  psu: { watts: (s) => { const m = String(s || "").match(_RE.watts); return m ? `${m[1]} W` : null; }, efficiency: _first(/\b(80\s*plus\s*(?:bronze|gold|silver|platinum|titanium)?|bronze|gold|platinum|titanium|modular)\b/i) },
  monitor: { size: (s) => { const m = String(s || "").match(_RE.size); return m ? `${m[1].replace(",", ".")}"` : null; }, resolution: _first(_RE.res), refresh_rate: _first(_RE.hz) },
  laptop: { cpu: _first(_RE.i5i7) || _first(_RE.ryzen), gpu: _first(_RE.rtx) || _first(/\b(radeon\s*(?:rx\s*)?\d{4}(?:\s*(?:xt|gre))?)/i), ram: (s) => { const m = String(s || "").match(/\b(\d{1,3})\s*gb\b/i); return m && /ram|ddr|mémoire|memoire/i.test(s) ? `${m[1]} GB` : null; }, storage: _cap, display: _first(_RE.size) },
  keyboard: { connection: _first(/\b(sans fil|wireless|bluetooth|bt|2\.4\s*ghz|usb(?:-c)?|filaire?)\b/i), layout: _first(/\b(azerty|qwerty|qwertz)\b/i), backlight: _first(/\b(rgb|rétro-?éclair|backlight)\b/i) },
  mouse: { connection: _first(/\b(sans fil|wireless|bluetooth|bt|2\.4\s*ghz|usb(?:-c)?|filaire?)\b/i), dpi: _first(/\b(\d{3,5})\s*dpi\b/i), weight: _first(/\b(\d{1,3}(?:[.,]\d+)?)\s*g\b/i) },
  headset: { connection: _first(/\b(sans fil|wireless|bluetooth|bt|2\.4\s*ghz|usb(?:-c)?|filaire?|jack)\b/i), type: _first(/\b(earbuds?|in-ear|on-ear|over-ear|circum|binaural)\b/i) },
  webcam: { resolution: _first(/\b(1080p|720p|4k|full\s*hd)\b/i), fps: _first(/\b(\d{2,3})\s*fps\b/i), connection: _first(/\b(usb|usb-c|sans fil|wireless)\b/i) },
  mic: { type: _first(/\b(condenser|dynamic|usb|xlr|studio|podcast|gaming)\b/i), connection: _first(/\b(usb(?:-c)?|xlr|jack|3\.5\s*mm|sans fil|wireless|bluetooth)\b/i), pattern: _first(/\b(cardioid|omni(?:directional)?|bidirectional|stereo)\b/i) },
  gamepad: { connection: _first(/\b(sans fil|wireless|bluetooth|bt|usb(?:-c)?|filaire?|câble)\b/i), platform: _first(/\b(pc|ps[45]|xbox|switch|android|ios)\b/i) },
  bundles: { contents: _first(/\b(\d+\s*en\s*1|\d+\s*in\s*1|clavier.*souris|souris.*clavier)\b/i), connection: _first(/\b(sans fil|wireless|bluetooth|bt|usb(?:-c)?|filaire?|câble)\b/i), platform: _first(/\b(pc|ps[45]|xbox|switch|android|ios)\b/i) },
};

/* Socket inference from product names - mirrors backend specs.py.
   AI-enriched spec.socket is frequently wrong; names are reliable. */
const CHIPSET_SOCKET = {
  A320: "AM4", B350: "AM4", X370: "AM4", B450: "AM4", X470: "AM4",
  X570: "AM4", B550: "AM4", A520: "AM4",
  A620: "AM5", B650: "AM5", X670: "AM5", B850: "AM5", X870: "AM5",
  X399: "sTR4", TRX40: "sTR4", WRX80: "sTRX4", TRX50: "sTR5",
  H110: "LGA1151", H170: "LGA1151", B150: "LGA1151", B250: "LGA1151",
  Z170: "LGA1151", Z270: "LGA1151", H310: "LGA1151", H370: "LGA1151",
  B360: "LGA1151", B365: "LGA1151", Z370: "LGA1151", Z390: "LGA1151",
  H81: "LGA1150", B85: "LGA1150", H87: "LGA1150", Z87: "LGA1150", Z97: "LGA1150",
  H61: "LGA1155", B75: "LGA1155", Z77: "LGA1155",
  H410: "LGA1200", H510: "LGA1200", B460: "LGA1200", B560: "LGA1200",
  Z490: "LGA1200", Z590: "LGA1200",
  H610: "LGA1700", H670: "LGA1700", B660: "LGA1700", Z690: "LGA1700",
  B760: "LGA1700", Z790: "LGA1700",
  H810: "LGA1851", B860: "LGA1851", Z890: "LGA1851",
};
const CHIPSET_RE = /\b(TRX\d+|WRX\d+|X399|[ABHXZ]\d{3,4}E?)/;

function inferSocket(name) {
  const n = String(name || "").toLowerCase();
  let m;
  if (/threadripper/.test(n)) {
    m = n.match(/threadripper[^\d]*(\d{4})/);
    return m ? (+m[1] >= 7000 ? "sTR5" : "sTR4") : null;
  }
  if (/core ultra/.test(n)) return "LGA1851";
  if (/ryzen/.test(n)) {
    m = n.match(/ryzen[^\d]*(?:\d+\s*)?(?:pro\s*)?(\d{4})/);
    return m ? (+m[1] >= 7000 ? "AM5" : "AM4") : null;
  }
  m = n.match(/(?:core\s+)?i[3579][-\s]?(\d{4,5})/);
  if (m) {
    const d = +m[1];
    return d >= 12000 && d <= 14999 ? "LGA1700"
         : d >= 10000 && d <= 11999 ? "LGA1200" : "LGA1151";
  }
  m = n.match(/(?:celeron|pentium)[^\d]*g(\d{4})/i);
  if (m) return { "5": "LGA1200", "6": "LGA1700", "7": "LGA1700" }[m[1][0]] || null;
  const cm = String(name || "").toUpperCase().match(CHIPSET_RE);
  if (cm) {
    let tok = cm[1];
    if (tok.endsWith("E") && CHIPSET_SOCKET[tok.slice(0, -1)]) tok = tok.slice(0, -1);
    return CHIPSET_SOCKET[tok] || null;
  }
  return null;
}

/* High-confidence fields derivable from the product name itself.
   Returns {key: value} - an empty-string value means "checked, absent"
   so a wrong AI spec doesn't leak through. */
function inferredSpecs(catId, name) {
  const out = {};
  if (catId === "cpu" || catId === "mobo") {
    const s = inferSocket(name);
    if (s) out.socket = s;
  }
  if (catId === "cpu") {
    const ghz = [...String(name).matchAll(/(\d+[.,]\d)\s*ghz/gi)]
      .map((m) => m[1]);
    if (ghz.length) {
      out.base_clock = ghz[0];
      out.boost_clock = ghz[1] || "";   // "" suppresses unverifiable AI boost
    }
  }
  return out;
}

/* Ordered spec rows for the drawer: [{label, value}]. */
function specRows(d) {
  const cat = detectCategory(d);
  if (!cat || !SPEC_FIELDS[cat.id]) return [];
  const ai = (d.specs && typeof d.specs === "object") ? d.specs : {};
  const name = `${d.name || ""} ${d.model || ""} ${d.brand || ""}`;
  const parsers = NAME_PARSERS[cat.id] || {};
  const inferred = inferredSpecs(cat.id, name);
  const rows = [];
  for (const [key, label] of SPEC_FIELDS[cat.id]) {
    let v = key in inferred ? inferred[key] : ai[key];
    if (v == null || v === "") v = parsers[key] ? parsers[key](name) : null;
    if (v != null && v !== "") rows.push({ label, value: String(v) });
  }
  return rows;
}
