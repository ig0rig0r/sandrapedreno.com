/* Loaded only when site.json has a gtm_id. Consent Mode v2 defaults (all denied) + GTM + cookie banner. */
(function () {
  "use strict";
  var me = document.currentScript, id = me && me.dataset.gtm, KEY = "sp-consent";
  if (!id) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  var denied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" };
  gtag("consent", "default", Object.assign({ wait_for_update: 500 }, denied));
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) {}
  var apply = function (v) {
    var g = v === "granted" ? "granted" : "denied";
    gtag("consent", "update", { ad_storage: g, ad_user_data: g, ad_personalization: g, analytics_storage: g });
  };
  if (stored) apply(stored);
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(id);
  document.head.appendChild(s);
  document.addEventListener("DOMContentLoaded", function () {
    var box = document.getElementById("cookie");
    if (!box) return;
    if (!stored) box.hidden = false;
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-consent]");
      if (!b) return;
      var v = b.getAttribute("data-consent");
      try { localStorage.setItem(KEY, v); } catch (err) {}
      apply(v);
      box.hidden = true;
    });
  });
})();
