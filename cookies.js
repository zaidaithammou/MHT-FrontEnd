/* MHT cookie consent — GDPR/ePrivacy-style notice covering AdSense cookies.
 * Shows once; choice persists in localStorage. AdSense stays disabled until
 * accepted: ads.js checks window.__mhtConsent before pushing ad requests.
 */
(function () {
  const KEY = "mht_consent";
  const choice = localStorage.getItem(KEY);
  window.__mhtConsent = choice === "accepted";
  if (choice) return; // already decided

  const bar = document.createElement("div");
  bar.className = "cookie-bar";
  bar.setAttribute("role", "dialog");
  bar.setAttribute("aria-label", "Cookie consent");
  bar.innerHTML = `
    <p>We use cookies, including Google AdSense cookies, to serve ads and
    improve the site. See our <a href="/privacy.html">privacy policy</a>.</p>
    <div class="cookie-acts">
      <button class="btn sm" id="cookieAccept"><span>Accept</span></button>
      <button class="btn ghost sm" id="cookieDecline"><span>Essential only</span></button>
    </div>`;
  document.body.appendChild(bar);

  const decide = (v) => {
    localStorage.setItem(KEY, v);
    window.__mhtConsent = v === "accepted";
    bar.remove();
    // If ads were deferred, let ads.js know consent changed.
    document.dispatchEvent(new CustomEvent("mht:consent", { detail: v }));
  };
  bar.querySelector("#cookieAccept").addEventListener("click", () => decide("accepted"));
  bar.querySelector("#cookieDecline").addEventListener("click", () => decide("declined"));
})();
