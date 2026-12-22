/* MHT per-category editorial - one short, honest buying note per leaf
   category: what actually matters when comparing offers in Morocco,
   plus a pointer to a deeper guide where one exists. Rendered above
   the deal grid on category.html so each category page carries
   original publisher content instead of an identical template. */
const CAT_GUIDES = {
  cpu: {
    intro: "Processors are the longest-lived component in a build: the socket you pick today decides which upgrades are possible tomorrow. Prices in Morocco move slowly but vary noticeably between retailers, so comparing the same model across stores is worth real money.",
    points: [
      "Match the socket first (AM4, AM5, LGA1700, LGA1851): a cheaper CPU on the wrong socket costs more in a new motherboard.",
      "For gaming, a mid-range 6-core CPU pairs well with mid-range GPUs; avoid paying for cores your GPU cannot feed.",
      "Check whether the listing includes a cooler - boxed CPUs often ship without one, adding hidden cost.",
    ],
    guide: { href: "/guide-choosing-a-gpu", label: "GPU guide" },
  },
  gpu: {
    intro: "The graphics card is usually the biggest single line item and the component with the widest price spread between Moroccan retailers. The same model can differ by hundreds of dirhams depending on the card partner (ASUS, MSI, Gigabyte, Palit...) and cooler design.",
    points: [
      "VRAM matters at 1440p and above: 12 GB is the practical minimum for modern AAA titles; 8 GB cards age faster.",
      "Board-partner models of the same chip vary in size, power connectors and warranty - compare the exact model name, not just 'RTX 5070'.",
      "Check physical clearance: triple-fan cards need 2.5-3 slots and can conflict with CPU coolers.",
    ],
    guide: { href: "/guide-choosing-a-gpu", label: "Choosing a GPU" },
  },
  mobo: {
    intro: "The motherboard decides compatibility for everything else: CPU socket, RAM type and speed, storage slots and case fit. A board that is slightly cheaper but lacks the features you need is the most expensive mistake in a build.",
    points: [
      "Socket and chipset must match your CPU exactly - AM4 and AM5 boards are not interchangeable.",
      "Check the memory slots: 2x DIMM boards limit future RAM upgrades; 4 slots allow adding capacity later.",
      "VRM quality matters for high-end CPUs; budget boards can throttle flagship processors.",
    ],
  },
  ram: {
    intro: "Memory is the easiest component to compare on paper but easy to get wrong on compatibility: DDR4 and DDR5 are physically different, and speed only helps if the motherboard and CPU support it.",
    points: [
      "Buy the generation your platform supports - DDR5 on an AM4/older board will not work at all.",
      "16 GB is the practical minimum for modern gaming; 32 GB suits streaming, content creation and heavy multitasking.",
      "Two 16 GB sticks beat one 32 GB stick for dual-channel performance.",
    ],
    guide: { href: "/guide-ddr4-vs-ddr5", label: "DDR4 vs DDR5" },
  },
  nvme: {
    intro: "NVMe drives are the default boot drive for any modern build. For OS and games, real-world differences between Gen3 and Gen4 drives are small; capacity and endurance matter more than peak sequential numbers.",
    points: [
      "1 TB is the sweet spot for a gaming build; 2 TB if you install many large games.",
      "Ensure the board has a free M.2 slot - some budget boards share bandwidth with SATA ports.",
      "DRAM-less budget drives are fine for games but slower for heavy write workloads.",
    ],
  },
  ssd: {
    intro: "SATA SSDs still make sense for secondary storage and older machines. They are slower than NVMe but far cheaper per gigabyte for bulk files, media and backups.",
    points: [
      "Match the connector: 2.5-inch SATA vs M.2 SATA are not interchangeable without an adapter.",
      "For a primary drive, prefer NVMe; use SATA SSDs for extra capacity.",
    ],
  },
  hdd: {
    intro: "Hard drives remain the cheapest way to store terabytes - media libraries, backups, archives. Never use one as a game drive; load times and stutter will ruin the experience.",
    points: [
      "7200 RPM desktop drives are the baseline; 5400/5900 RPM 'green' drives are painfully slow.",
      "For backups, capacity matters more than speed - 4-8 TB drives are cost-effective.",
      "2.5-inch vs 3.5-inch matters for cases and laptops - check the form factor.",
    ],
  },
  case: {
    intro: "The case is the skeleton of the build: it decides which motherboards fit, how many fans you can mount, and whether a long GPU fits at all. Aesthetics matter, but airflow and compatibility matter more.",
    points: [
      "Check GPU clearance (mm) against your chosen card - flagship cards exceed 330 mm.",
      "Mesh front panels cool far better than solid/acrylic ones at the same price.",
      "Mid-tower covers most builds; only go full-tower for extreme cooling or workstation needs.",
    ],
  },
  cooling: {
    intro: "Cooling decides how quietly and how long your CPU runs at full speed. Sustained Moroccan summer heat makes this less optional than in cooler climates - a stock cooler will throttle a gaming CPU under load.",
    points: [
      "Match the cooler to the CPU's TDP; a 65 W CPU needs far less than a 170 W flagship.",
      "AIO liquid coolers look great but add pump-failure risk; good air coolers are simpler and reliable.",
      "Check socket compatibility (AM4/AM5/LGA1700) and RAM clearance for tall coolers.",
    ],
  },
  psu: {
    intro: "The power supply is the one component you never see but always depend on. Undersized or low-quality units cause crashes and can damage other parts; oversized quality units waste money but nothing else.",
    points: [
      "Estimate total draw and add ~30% headroom: a mid-range build typically needs 550-750 W.",
      "80 Plus Bronze is the minimum acceptable efficiency; Gold pays for itself in electricity over years.",
      "Check connector compatibility - some GPUs need 12V-2x6/16-pin cables that older PSUs lack.",
    ],
    guide: { href: "/guide-psu-wattage", label: "PSU wattage guide" },
  },
  monitor: {
    intro: "The monitor is the part you stare at for years. Refresh rate and response time matter for competitive gaming; panel type (IPS/VA/OLED) changes color and contrast more than specs suggest.",
    points: [
      "144 Hz is the entry point for smooth gaming; 165-240 Hz benefits competitive play.",
      "IPS panels have the best all-round colors; VA has contrast; OLED has perfect blacks but burn-in risk.",
      "Check the GPU's outputs (HDMI/DisplayPort) match the monitor's inputs.",
    ],
  },
  laptop: {
    intro: "Laptops trade upgradeability for portability. In Morocco's market, prices vary hugely between configurations that look identical - the CPU/GPU/RAM combination inside matters more than the model name.",
    points: [
      "Gaming laptops: prioritize the GPU (RTX 4050+ for 1080p high settings) over the CPU.",
      "Check whether RAM is soldered - many ultrabooks cannot be upgraded after purchase.",
      "Battery life claims are optimistic; expect 4-6 hours real use on gaming machines.",
    ],
  },
  webcam: {
    intro: "Webcams are mostly spec-sheet commodities; for video calls 1080p is enough, while content creators should look at framing, autofocus and low-light performance rather than resolution alone.",
    points: [
      "1080p/30fps covers calls and streaming; 4K only matters for production work.",
      "A decent microphone matters more than camera quality for most users.",
    ],
  },
  mic: {
    intro: "Microphones split into USB (plug-and-play) and XLR (needs an audio interface). For streaming and calls, a USB condenser or dynamic mic is the simplest path.",
    points: [
      "Dynamic mics reject room noise better - better for untreated rooms.",
      "Condenser mics sound more detailed but pick up more background sound.",
      "XLR only makes sense if you also buy an audio interface.",
    ],
  },
  gamepad: {
    intro: "Controllers vary mainly in connection type, battery life and extra features (back paddles, remappable buttons). PC compatibility is universal; console lock-in is the real decision.",
    points: [
      "Wireless adds convenience but adds charging hassle; wired never has latency or battery issues.",
      "Hall-effect sticks last longer than potentiometer ones.",
      "Check platform support if you also play on console.",
    ],
  },
  keyboard: {
    intro: "Keyboards are personal-preference territory: switch type, layout and size change the typing feel completely. Mechanical keyboards last years; the switch choice matters more than the brand.",
    points: [
      "Linear switches (red) are quiet and fast; tactile (brown) and clicky (blue) suit different tastes.",
      "Check the layout - AZERTY vs QWERTY is a real compatibility question in Morocco.",
      "Wireless keyboards need battery management; wired is simpler.",
    ],
  },
  mouse: {
    intro: "A good mouse is the highest-ROI peripheral: sensor quality and weight affect every minute of use. For FPS gaming, light mice with high polling rates are the standard recommendation.",
    points: [
      "Sensor quality matters more than DPI marketing - modern sensors are all excellent.",
      "60-80 g is the sweet spot for fast flicks; heavier mice suit slower styles.",
      "Wireless latency is now negligible on quality mice - choose by shape and weight.",
    ],
  },
  headset: {
    intro: "Headsets combine two purchases in one: drivers for game audio and a microphone for comms. Comfort for long sessions matters as much as sound quality.",
    points: [
      "Over-ear designs isolate better than on-ear; check earcup material for long sessions.",
      "For competitive FPS, directional audio clarity beats bass-heavy 'gaming' tuning.",
      "Wireless headsets need charging; wired USB/3.5mm never dies mid-session.",
    ],
  },
  gadget: {
    intro: "Accessories is the catch-all category: cables, cases, UPS units, card readers and more. Compare carefully - compatibility (connector type, wattage, capacity) is everything here.",
    points: [
      "Check connector types exactly: USB-A vs USB-C, SATA vs NVMe, IEC vs figure-eight.",
      "For UPS units, verify the wattage covers your PC's power supply rating.",
      "Prices on small accessories vary wildly - comparing across stores pays off.",
    ],
  },
  bundle: {
    intro: "Prebuilt PCs bundle CPU, GPU, motherboard, RAM, storage, PSU and case into one price. They cost more than self-sourcing the same parts but save assembly time and compatibility risk.",
    points: [
      "A build must contain at least two real components to qualify - check the spec sheet.",
      "Compare the bundled parts against individual prices; prebuilds often hide a weak PSU or slow RAM.",
      "Verify the GPU model - 'gaming PC' listings sometimes pair a top CPU with a budget card.",
    ],
  },
  bundles: {
    intro: "Hardware combos (keyboard+mouse, headset packs) usually cost less than buying each item separately. The saving is real but modest - check the individual prices first.",
    points: [
      "Compare the combo price against the sum of the parts sold separately.",
      "Combos sometimes pair one good item with one weak one - check both.",
    ],
  },
};

/* Guide block data for category.html: intro + bullet points + optional
   deep-dive link. Returns null for pages without editorial (bf, stores,
   parent groups). */
function catGuide(catId) {
  return (typeof CAT_GUIDES !== "undefined" ? CAT_GUIDES[catId] : null) || null;
}
