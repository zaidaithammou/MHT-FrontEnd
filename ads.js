/* MHT Google AdSense responsive display unit. */
const ADSENSE_CLIENT = "ca-pub-3581572065190222";
const ADSENSE_SLOT = "2628914095";

(function () {
  const enabled =
    /^ca-pub-\d{10,}$/.test(ADSENSE_CLIENT) && /^\d+$/.test(ADSENSE_SLOT);
  let mounted = false;

  function fallback(el) {
    el.innerHTML =
      `<div class="ad-ph"><span class="ad-tag">Advertisement</span>` +
      `<span class="ad-size">Ad space</span></div>`;
  }

  function mount() {
    if (mounted) return;
    mounted = true;

    document.querySelectorAll(".ad-slot").forEach((el) => {
      if (!enabled) {
        fallback(el);
        return;
      }

      const ad = document.createElement("ins");
      ad.className = "adsbygoogle";
      ad.style.display = "block";
      ad.dataset.adClient = ADSENSE_CLIENT;
      ad.dataset.adSlot = ADSENSE_SLOT;
      ad.dataset.adFormat = "auto";
      ad.dataset.fullWidthResponsive = "true";
      el.replaceChildren(ad);

      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (error) {
        console.warn("AdSense display unit could not be initialized", error);
        fallback(el);
      }
    });

    if (enabled && !document.querySelector('script[src*="adsbygoogle.js"]')) {
      const s = document.createElement("script");
      s.async = true;
      s.crossOrigin = "anonymous";
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
      document.head.appendChild(s);
    }
  }

  if (!enabled) {
    mount();
    return;
  }

  const consent = localStorage.getItem("mht_consent");
  if (consent === "accepted") {
    mount();
    return;
  }
  if (consent === "declined") return;

  document.querySelectorAll(".ad-slot").forEach(fallback);
  document.addEventListener("mht:consent", (event) => {
    if (event.detail === "accepted") mount();
  });
})();
