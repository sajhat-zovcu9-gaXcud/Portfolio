/* Aleksejs Sviridovs — portfolio interactions */
(function () {
  "use strict";
  var I18N = window.I18N || {}, ARTS = window.ARTEFACTS || {}, LABELS = window.LABELS || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- language (EN / DE) ---------- */
  var lang = "en";
  try { lang = localStorage.getItem("lang") || ""; } catch (e) {}
  if (lang !== "en" && lang !== "de") lang = (navigator.language || "").toLowerCase().indexOf("de") === 0 ? "de" : "en";
  function t(k) { var e = I18N[k]; return e ? (e[lang] || e.en) : ""; }
  function applyLang() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach(function (el) { var v = t(el.getAttribute("data-i18n")); if (v) el.textContent = v; });
    $$("[data-i18n-content]").forEach(function (el) { el.setAttribute("content", t(el.getAttribute("data-i18n-content"))); });
    $$("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria"))); });
    $$(".lang-label").forEach(function (el) { el.textContent = lang.toUpperCase(); });
    $$("[data-cv]").forEach(function (el) { el.href = (window.CV || {})[lang] || el.href; });
    if (viewer.open) viewer.render();
  }
  $$("[data-lang-toggle]").forEach(function (b) {
    b.addEventListener("click", function () {
      lang = lang === "en" ? "de" : "en";
      try { localStorage.setItem("lang", lang); } catch (e) {}
      applyLang();
    });
  });

  /* ---------- menu ---------- */
  var menu = $("#menu"), lastFocus = null;
  function openMenu() { if (!menu) return; lastFocus = document.activeElement; menu.hidden = false; document.body.classList.add("no-scroll"); $$("[data-menu-open]").forEach(function (b) { b.setAttribute("aria-expanded", "true"); }); var c = $(".close-btn", menu); if (c) c.focus(); }
  function closeMenu() { if (!menu || menu.hidden) return; menu.hidden = true; document.body.classList.remove("no-scroll"); $$("[data-menu-open]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); }); if (lastFocus) lastFocus.focus(); }
  $$("[data-menu-open]").forEach(function (b) { b.addEventListener("click", openMenu); });
  $$("[data-menu-close]").forEach(function (b) { b.addEventListener("click", closeMenu); });

  /* ---------- navbar: away on scroll down, back on scroll up ---------- */
  var nav = $(".nav"), lastY = Math.max(window.scrollY, 0);
  if (nav) {
    window.addEventListener("scroll", function () {
      var y = Math.max(window.scrollY, 0), d = y - lastY;
      if (y <= nav.offsetHeight) nav.classList.remove("is-hidden");
      else if (Math.abs(d) < 6) return; // ignore jitter
      else nav.classList.toggle("is-hidden", d > 0);
      lastY = y;
    }, { passive: true });
    // mouse at the top edge brings it back
    document.addEventListener("mousemove", function (e) { if (e.clientY < 80) nav.classList.remove("is-hidden"); }, { passive: true });
  }

  /* ---------- copy e-mail ---------- */
  var toast = $(".toast");
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = b.getAttribute("data-copy");
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).catch(function () {}).then(function () {
        if (!toast) return; toast.classList.add("is-on"); setTimeout(function () { toast.classList.remove("is-on"); }, 1600);
      });
    });
  });

  /* ---------- videos: first frame as poster, load shortly before they come into view, play only when visible ---------- */
  function loadVideo(v) { if (v && !v.src && v.dataset.src) { v.preload = "auto"; v.src = v.dataset.src; v.load(); } }

  /* ---------- carousels ---------- */
  $$("[data-carousel]").forEach(function (root) {
    var slides = $$(".car-slide", root), dots = $$(".dot", root), idx = 0, visible = false, cyc = 0;
    var arrowsOnly = root.hasAttribute("data-arrows-only"); // slides change only with the arrows
    function activeVideos() {
      var s = slides[idx];
      if (s.hasAttribute("data-cycle")) return [$$(".cyc-video", s)[cyc]];
      return $$("video", s);
    }
    function pauseAll() { $$("video", root).forEach(function (v) { v.pause(); }); }
    function playActive() {
      pauseAll();
      if (!visible) return;
      activeVideos().forEach(function (v) { loadVideo(v); try { v.currentTime = 0; } catch (e) {} var p = v.play(); if (p && p.catch) p.catch(function () {});
        v.addEventListener("playing", loadNext, { once: true }); });
    }
    function loadNext() { // then the one that comes next
      var s = slides[idx], c = $$(".cyc-video", s);
      if (c[cyc + 1]) loadVideo(c[cyc + 1]); else loadVideo($("video", slides[(idx + 1) % slides.length]));
    }
    function setCycle(j) {
      var s = slides[idx]; cyc = j;
      $$(".cyc-video", s).forEach(function (v, k) { v.classList.toggle("is-on", k === j); });
      $$(".cyc-item", s).forEach(function (b, k) { b.classList.toggle("is-on", k === j); b.parentNode.classList.toggle("is-on", k === j); });
      playActive();
    }
    function go(i) {
      idx = (i + slides.length) % slides.length; cyc = 0;
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === idx); });
      dots.forEach(function (d, k) { d.classList.toggle("is-active", k === idx); if (!arrowsOnly) d.setAttribute("aria-current", k === idx ? "true" : "false"); });
      if (slides[idx].hasAttribute("data-cycle")) setCycle(0); else playActive();
    }
    $(".car-prev", root).addEventListener("click", function () { go(idx - 1); });
    $(".car-next", root).addEventListener("click", function () { go(idx + 1); });
    if (!arrowsOnly) dots.forEach(function (d) { d.addEventListener("click", function () { go(+d.dataset.go); }); });
    $$(".cyc-item", root).forEach(function (b) { b.addEventListener("click", function () { setCycle(+b.dataset.cyc); }); });
    // switch at the end of each video
    $$("video", root).forEach(function (v) {
      v.addEventListener("ended", function () {
        var s = slides[idx];
        if (s.hasAttribute("data-cycle")) {
          var n = $$(".cyc-video", s).length;
          if (cyc < n - 1) setCycle(cyc + 1); else if (arrowsOnly) setCycle(0); else go(idx + 1);
        } else if (arrowsOnly) playActive(); else go(idx + 1);
      });
    });
    // image slides (no video) advance after 6 s
    var imgTimer = null;
    function armImgTimer() { clearTimeout(imgTimer); if (visible && !arrowsOnly && !$("video", slides[idx])) imgTimer = setTimeout(function () { go(idx + 1); }, 6000); }
    root.addEventListener("click", armImgTimer);
    var origGo = go; go = function (i) { origGo(i); armImgTimer(); };
    // swipe on touch
    var sx = null;
    root.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) { if (sx === null || arrowsOnly) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1)); sx = null; });
    // keyboard
    root.setAttribute("tabindex", "0");
    root.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") go(idx + 1); if (e.key === "ArrowLeft") go(idx - 1); });
    if ("IntersectionObserver" in window) {
      var near = new IntersectionObserver(function (es) { // fetch the first video one screen ahead, so it starts at once
        if (!es.some(function (en) { return en.isIntersecting; })) return;
        near.disconnect(); activeVideos().forEach(loadVideo);
      }, { rootMargin: "100% 0px" });
      near.observe(root);
      new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          var was = visible; visible = en.isIntersecting && en.intersectionRatio > 0.35;
          if (visible && !was) { if (slides[idx].hasAttribute("data-cycle")) setCycle(0); else playActive(); armImgTimer(); }
          if (!visible && was) { pauseAll(); clearTimeout(imgTimer); }
        });
      }, { threshold: [0, 0.35, 0.6] }).observe(root);
    } else { visible = true; playActive(); }
  });

  /* ---------- artefact viewer ---------- */
  var vEl = $("#viewer");
  var LEVELS = [1, 2.2, 4.5]; // zoom steps of the buttons
  var phone = window.matchMedia("(max-width:767px)");
  function gutter() { return phone.matches ? 12 : 24; } // free space around an artefact, same as the .art border
  var viewer = {
    open: false, id: null, z: 1, size: null, pinch: null,
    show: function (id) {
      if (!vEl || !ARTS[id]) return;
      this.id = id; this.pinch = null; this.z = 1; this.open = true;
      lastFocus = document.activeElement;
      vEl.hidden = false; document.body.classList.add("no-scroll");
      this.render(); $(".viewer-close", vEl).focus();
    },
    hide: function () { if (!this.open) return; this.open = false; vEl.hidden = true; document.body.classList.remove("no-scroll"); if (lastFocus) lastFocus.focus(); },
    render: function () {
      var a = ARTS[this.id];
      var hasDesc = !!a.gallery;
      vEl.classList.toggle("no-desc", !hasDesc);
      vEl.classList.toggle("is-plain", !!a.plain); // a simple picture: no zoom, no space around it
      $(".viewer-eyebrow", vEl).textContent = hasDesc ? t(LABELS.research_artefact) + " · " + (a.index + 1) + " " + t(LABELS.of) + " " + a.gallery.length : t(a.eyebrow);
      $("#viewer-title", vEl).textContent = t(a.title);
      var d = $(".viewer-desc", vEl); d.innerHTML = "";
      if (hasDesc) {
        [["what_it_is", a.is], ["what_learned", a.learned]].forEach(function (p) {
          var b = document.createElement("div"); b.className = "tblock";
          var h = document.createElement("h3"); h.className = "t-h3"; h.textContent = t(LABELS[p[0]]);
          var q = document.createElement("p"); q.className = "t-body-main"; q.textContent = t(p[1]);
          b.appendChild(h); b.appendChild(q); d.appendChild(b);
        });
      }
      var nav = $(".viewer-nav", vEl); nav.hidden = !hasDesc;
      if (hasDesc) {
        var g = a.gallery, prev = ARTS[g[(a.index - 1 + g.length) % g.length]], next = ARTS[g[(a.index + 1) % g.length]];
        var small = window.matchMedia("(max-width:767px)").matches; // mobile: short labels, as in Figma
        $(".vprev", vEl).textContent = "← " + t(small ? LABELS.previous : prev.title); $(".vnext", vEl).textContent = t(small ? LABELS.nextb : next.title) + " →";
      }
      var art = $(".art", vEl);
      var small = a.imgSmall && window.matchMedia("(max-width:767px)").matches; // phones get a lighter file, still sharp when zoomed in
      var tiles = a.tiles && !small ? a.tiles : [[small ? a.imgSmall : a.img, 0, 0, 100, 100]]; // [src, x, y, w, h] in %
      if (art.dataset.src !== tiles[0][0]) {
        art.dataset.src = tiles[0][0]; art.innerHTML = "";
        this.size = small ? null : a.size || null; // full size in px; read from the file when not given
        tiles.forEach(function (p) {
          var im = new Image(); im.alt = ""; im.draggable = false;
          im.style.cssText = "left:" + p[1] + "%;top:" + p[2] + "%;width:" + p[3] + "%;height:" + p[4] + "%";
          im.onload = function () { if (!viewer.size && im.parentNode) { viewer.size = [im.naturalWidth, im.naturalHeight]; viewer.layout(); } };
          im.src = p[0]; art.appendChild(im);
        });
      }
      this.layout();
      $(".viewer-body", vEl).scrollTop = 0;
    },
    fit: function () {
      var stage = $(".stage", vEl), s = this.size || [1600, 1000];
      return Math.min((stage.clientWidth - 2 * gutter()) / s[0], (stage.clientHeight - 2 * gutter()) / s[1], 1.5);
    },
    max: function () { var s = this.size; return s ? Math.max(LEVELS[2], Math.min(14, 0.7 / this.fit())) : LEVELS[2]; }, // never far beyond the real pixels
    // lay the artefact out at the current zoom; keeps the point (u, v) of the artefact at the screen position (px, py)
    layout: function (at) {
      var art = $(".art", vEl), sc = $(".stage-scroll", vEl), box = sc.getBoundingClientRect();
      if (ARTS[this.id].plain) { this.z = 1; art.style.transform = art.style.visibility = ""; art.style.width = art.style.height = "100%"; return; }
      if (!at) at = this.point(box.left + sc.clientWidth / 2, box.top + sc.clientHeight / 2);
      this.z = Math.max(1, Math.min(this.max(), this.z));
      var s = this.size || [1600, 1000], k = this.fit() * this.z;
      art.style.transform = ""; art.style.visibility = this.size ? "" : "hidden";
      art.style.width = Math.floor(s[0] * k) + "px"; art.style.height = Math.floor(s[1] * k) + "px";
      $(".stage", vEl).classList.toggle("is-overview", this.z === 1);
      var r = this.rect(); // where it landed, then scroll by the difference
      sc.scrollLeft += r.left + at.u * r.width - at.px; sc.scrollTop += r.top + at.v * r.height - at.py;
      this.label();
    },
    label: function () {
      $(".zlabel", vEl).textContent = t(LABELS[this.z < 1.05 ? "overview" : this.z < 3.3 ? "zoom" : "detail"]);
      $('[data-zoom="-1"]', vEl).disabled = this.z <= 1;
      $('[data-zoom="1"]', vEl).disabled = this.z >= LEVELS[2] - 0.01;
    },
    rect: function () { var b = $(".art", vEl).getBoundingClientRect(), g = gutter(); return { left: b.left + g, top: b.top + g, width: b.width - 2 * g, height: b.height - 2 * g }; },
    point: function (px, py) { // screen position -> position on the artefact (0..1)
      var r = this.rect(), c = function (v) { return Math.max(0, Math.min(1, v || 0)); };
      return { u: c((px - r.left) / r.width), v: c((py - r.top) / r.height), px: px, py: py };
    },
    zoom: function (d) { // buttons: next or previous of the three levels
      if (ARTS[this.id].plain) return;
      var z = this.z, l = LEVELS.filter(function (v) { return d > 0 ? v > z + 0.01 : v < z - 0.01; });
      this.endPinch(); if (l.length) { this.z = d > 0 ? l[0] : l[l.length - 1]; this.layout(); }
    },
    // two-finger zoom: a cheap transform while the fingers move, a sharp layout when they stop
    startPinch: function (px, py) {
      if (ARTS[this.id].plain) return;
      if (this.pinch) this.endPinch();
      var r = this.rect(); this.pinch = { z: this.z, r: r, at: this.point(px, py), px: px, py: py };
    },
    movePinch: function (z, px, py) {
      var p = this.pinch; if (!p) return;
      this.z = Math.max(1, Math.min(this.max(), z)); p.px = px; p.py = py;
      var f = this.z / p.z, art = $(".art", vEl);
      art.style.transformOrigin = gutter() + "px " + gutter() + "px";
      art.style.transform = "translate(" + (px - p.at.u * p.r.width * f - p.r.left) + "px," + (py - p.at.v * p.r.height * f - p.r.top) + "px) scale(" + f + ")";
      this.label();
    },
    endPinch: function () {
      var p = this.pinch; if (!p) return; this.pinch = null;
      if (this.z < 1.05) this.z = 1;
      this.layout({ u: p.at.u, v: p.at.v, px: p.px, py: p.py });
    },
    step: function (d) { var a = ARTS[this.id]; if (!a.gallery) return; var g = a.gallery; this.id = g[(a.index + d + g.length) % g.length]; this.pinch = null; this.z = 1; this.render(); }
  };
  window.__viewer = viewer;
  if (vEl) {
    $$("[data-art]").forEach(function (b) { b.addEventListener("click", function () { viewer.show(b.dataset.art); }); });
    $$("[data-viewer-close]", vEl).forEach(function (b) { b.addEventListener("click", function () { viewer.hide(); }); });
    $$("[data-zoom]", vEl).forEach(function (b) { b.addEventListener("click", function () { viewer.zoom(+b.dataset.zoom); }); });
    $(".vprev", vEl).addEventListener("click", function () { viewer.step(-1); });
    $(".vnext", vEl).addEventListener("click", function () { viewer.step(1); });
    window.addEventListener("resize", function () { if (viewer.open) viewer.layout(); });
    window.matchMedia("(max-width:767px)").addEventListener("change", function () { if (viewer.open) viewer.render(); });
    // drag to pan
    var sc = $(".stage-scroll", vEl), drag = null;
    sc.addEventListener("pointerdown", function (e) { if (viewer.z === 1 || e.pointerType === "touch") return; drag = { x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop }; sc.classList.add("is-dragging"); sc.setPointerCapture(e.pointerId); });
    sc.addEventListener("pointermove", function (e) { if (!drag) return; sc.scrollLeft = drag.l - (e.clientX - drag.x); sc.scrollTop = drag.t - (e.clientY - drag.y); });
    ["pointerup", "pointercancel"].forEach(function (ev) { sc.addEventListener(ev, function () { drag = null; sc.classList.remove("is-dragging"); }); });
    // zoom with two fingers on a touch screen
    var pin = null;
    var mid = function (e) { var a = e.touches[0], b = e.touches[1]; return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1 }; };
    sc.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 2) { if (pin) { pin = null; viewer.endPinch(); } return; }
      if (e.cancelable) e.preventDefault();
      var m = mid(e); viewer.startPinch(m.x, m.y); pin = { d: m.d, z: viewer.z };
    }, { passive: false });
    sc.addEventListener("touchmove", function (e) {
      if (!pin || e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      var m = mid(e); viewer.movePinch(pin.z * m.d / pin.d, m.x, m.y);
    }, { passive: false });
    ["touchend", "touchcancel"].forEach(function (ev) { sc.addEventListener(ev, function (e) { if (pin && e.touches.length < 2) { pin = null; viewer.endPinch(); } }); });
    // the same gesture on a trackpad: Chrome, Edge and Firefox send it as ctrl + wheel, Safari as gesture events
    var wz = 1, wt;
    sc.addEventListener("wheel", function (e) {
      if (!e.ctrlKey) return;
      e.preventDefault();
      if (ARTS[viewer.id].plain) return;
      if (!viewer.pinch) { viewer.startPinch(e.clientX, e.clientY); wz = viewer.z; }
      var dy = Math.max(-25, Math.min(25, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY));
      wz = Math.max(1, Math.min(viewer.max(), wz * Math.exp(-dy / 100)));
      viewer.movePinch(wz, viewer.pinch.px, viewer.pinch.py);
      clearTimeout(wt); wt = setTimeout(function () { viewer.endPinch(); }, 140);
    }, { passive: false });
    if (!("ontouchstart" in window)) {
      sc.addEventListener("gesturestart", function (e) { e.preventDefault(); viewer.startPinch(e.clientX, e.clientY); pin = { z: viewer.z }; });
      sc.addEventListener("gesturechange", function (e) { e.preventDefault(); if (pin) viewer.movePinch(pin.z * e.scale, e.clientX, e.clientY); });
      sc.addEventListener("gestureend", function (e) { e.preventDefault(); pin = null; viewer.endPinch(); });
    } else sc.addEventListener("gesturestart", function (e) { e.preventDefault(); }); // iOS: keep the page itself from zooming
  }

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (viewer.open) viewer.hide(); else closeMenu(); }
    if (viewer.open && e.key === "ArrowRight") viewer.step(1);
    if (viewer.open && e.key === "ArrowLeft") viewer.step(-1);
  });

  applyLang();
})();
