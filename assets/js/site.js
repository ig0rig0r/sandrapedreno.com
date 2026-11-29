/* sandrapedreno.com - small, deferred, no framework, no inline handlers (CSP: script-src 'self'). */
(function () {
  "use strict";
  var d = document, has = Object.prototype.hasOwnProperty;

  /* 1. Popover fallback (menu + language list) for browsers without the Popover API.
     Mirrors the polyfill contract: toggles the .:popover-open class the CSS already styles. */
  if (!has.call(HTMLElement.prototype, "popover")) {
    var openPop = null;
    var setPop = function (el, on) {
      el.classList.toggle(":popover-open", on);
      openPop = on ? el : null;
    };
    d.addEventListener("click", function (e) {
      var b = e.target.closest("[popovertarget]");
      if (b) {
        var t = d.getElementById(b.getAttribute("popovertarget"));
        var act = b.getAttribute("popovertargetaction") || "toggle";
        if (openPop && openPop !== t) setPop(openPop, false);
        setPop(t, act === "show" ? true : act === "hide" ? false : !t.classList.contains(":popover-open"));
      } else if (openPop && !openPop.contains(e.target)) setPop(openPop, false);
    });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && openPop) setPop(openPop, false); });
  }

  /* 2. Dialog helpers: open from script when invoker commands are missing; light dismiss when closedby is missing. */
  var nativeCmd = "commandForElement" in HTMLButtonElement.prototype;
  var openDialog = function (dlg) { if (dlg && !dlg.open) dlg.showModal(); };
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    var outside = function (e, dlg) {
      var r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    d.querySelectorAll('dialog[closedby="any"]').forEach(function (dlg) {
      var down = false;
      dlg.addEventListener("pointerdown", function (e) { down = outside(e, dlg); });
      dlg.addEventListener("pointerup", function (e) { if (down && outside(e, dlg)) dlg.close(); });
    });
  }

  /* 3. Hero loop: the poster <img> is the LCP element; the video only starts when motion and data are welcome. */
  var hero = d.querySelector(".hero-video");
  if (hero) {
    var btn = d.querySelector(".hero-toggle"), poster = d.querySelector(".hero-poster");
    var rm = matchMedia("(prefers-reduced-motion: reduce)");
    var conn = navigator.connection;
    var saveData = !!(conn && conn.saveData);
    var slow = !!(conn && /^(slow-)?2g$/.test(conn.effectiveType || ""));
    var label = function () {
      var playing = !hero.paused;
      btn.textContent = playing ? btn.dataset.pause : btn.dataset.play;
    };
    var play = function () {
      if (poster && !hero.poster) hero.poster = poster.currentSrc || poster.src; // same URL as the img: cache hit
      hero.preload = "auto";
      var p = hero.play();
      // autoplay can be refused (iOS Low Power Mode): keep the poster, show the play label, stay silent
      if (p && p.catch) p.catch(function () { hero.classList.remove("is-playing"); label(); });
    };
    hero.addEventListener("playing", function () { hero.classList.add("is-playing"); label(); });
    hero.addEventListener("pause", label);
    btn.hidden = false;
    btn.addEventListener("click", function () { if (hero.paused) play(); else hero.pause(); });
    if (!rm.matches && !saveData && !slow) play(); else label();
    rm.addEventListener("change", function (e) { if (e.matches) hero.pause(); });
    // pause in a background tab, resume only what was playing
    var wasPlaying = false;
    d.addEventListener("visibilitychange", function () {
      if (d.hidden) {
        wasPlaying = !hero.paused;
        if (wasPlaying) hero.pause();
      } else if (wasPlaying) {
        wasPlaying = false;
        if (!rm.matches) play();
      }
    });
  }

  /* 4. Film: 8 MB with sound, fetched only when the visitor asks for it. */
  var film = d.getElementById("film");
  if (film) {
    var fv = film.querySelector("video");
    d.querySelectorAll(".film-open").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!fv.getAttribute("src")) { fv.src = fv.dataset.src; fv.preload = "auto"; }
        if (!nativeCmd) openDialog(film);
        requestAnimationFrame(function () { var p = fv.play(); if (p && p.catch) p.catch(function () {}); });
      });
    });
    film.addEventListener("close", function () { fv.pause(); });
  }

  /* 5. Gallery lightbox on <dialog>; without JS the links simply open the large image. */
  var lb = d.getElementById("lightbox");
  if (lb) {
    var lbImg = lb.querySelector("img");
    d.addEventListener("click", function (e) {
      var a = e.target.closest(".gal-item");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      var thumb = a.querySelector("img");
      lbImg.src = a.href;
      lbImg.alt = thumb ? thumb.alt : "";
      lbImg.width = +a.dataset.w; lbImg.height = +a.dataset.h;
      openDialog(lb);
    });
  }

  /* 6. Contact form: accessible inline validation + fetch, plain POST still works without JS. */
  var form = d.querySelector(".cform");
  if (form) {
    var q = new URLSearchParams(location.search);
    var msg = d.getElementById(q.has("sent") ? "sent" : q.has("error") ? "error" : "");
    if (msg) { msg.classList.add("is-shown"); msg.focus(); }
    form.elements.ts.value = String(Math.floor(Date.now() / 1000));
    form.noValidate = true;
    var ds = form.dataset, status = form.querySelector(".form-status");
    var fields = Array.prototype.filter.call(form.elements, function (el) {
      return el.willValidate && el.name && el.name !== "website";
    });
    var errEl = function (el) { return d.getElementById(el.id + "-err"); };
    var check = function (el) {
      var v = el.validity, text = "";
      if (v.valueMissing) text = ds.required;
      else if (v.typeMismatch && el.type === "email") text = ds.email;
      else if (!v.valid) text = el.validationMessage;
      el.setCustomValidity(text);
      var e = errEl(el);
      if (e) e.textContent = text;
      if (text) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
      return !text;
    };
    fields.forEach(function (el) {
      el.addEventListener("input", function () {           // only clear while typing
        if (!el.getAttribute("aria-invalid")) return;
        el.setCustomValidity("");
        if (el.checkValidity()) check(el);
      });
      el.addEventListener("change", function () { if (el.type === "checkbox") check(el); });
      el.addEventListener("blur", function () { if (el.value !== el.defaultValue) check(el); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = fields.filter(function (el) { el.setCustomValidity(""); return !check(el); });
      if (bad.length) { bad[0].focus(); return; }
      var submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      status.textContent = ds.sending;
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (j) {
          status.textContent = j.ok ? ds.success : ds.error;
          if (j.ok) { form.reset(); form.elements.ts.value = String(Math.floor(Date.now() / 1000)); }
          submit.disabled = false;
        })
        .catch(function () { status.textContent = ds.error; submit.disabled = false; });
    });
  }

  /* Touch screens have no hover: start the slow photo zoom when a photo is mostly on screen, reset it once it has left. */
  if ("IntersectionObserver" in window && matchMedia("(hover: none) and (prefers-reduced-motion: no-preference)").matches) {
    var zio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.intersectionRatio >= 0.6) e.target.classList.add("is-inview");
        else if (e.intersectionRatio <= 0.05) e.target.classList.remove("is-inview");
      });
    }, { threshold: [0, 0.05, 0.6] });
    Array.prototype.forEach.call(d.querySelectorAll(".zoom, .gal-item, .phero:not(.phero-illu) .phero-img, .insta-tile"), function (el) { zio.observe(el); });
  }

  /* Frosted header: browsers without scroll-driven animations get a class instead. */
  if (!(window.CSS && CSS.supports && CSS.supports("(animation-timeline: scroll()) and (animation-range: 0% 100%)"))) {
    var hdr = d.querySelector(".site-header"), tick = false;
    var stuck = function () { tick = false; hdr.classList.toggle("is-stuck", (window.pageYOffset || 0) > 40); };
    if (hdr) { window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(stuck); } }, { passive: true }); stuck(); }
  }
})();
