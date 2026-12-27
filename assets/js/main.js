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

  /* ---------- videos: load lazily, play only when visible ---------- */
  function loadVideo(v) { if (v && !v.src && v.dataset.src) { v.src = v.dataset.src; v.load(); } }

  /* ---------- carousels ---------- */
  $$("[data-carousel]").forEach(function (root) {
    var slides = $$(".car-slide", root), dots = $$(".dot", root), idx = 0, visible = false, cyc = 0;
    function activeVideos() {
      var s = slides[idx];
      if (s.hasAttribute("data-cycle")) return [$$(".cyc-video", s)[cyc]];
      return $$("video", s);
    }
    function pauseAll() { $$("video", root).forEach(function (v) { v.pause(); }); }
    function playActive() {
      pauseAll();
      if (!visible) return;
      activeVideos().forEach(function (v) { loadVideo(v); try { v.currentTime = 0; } catch (e) {} var p = v.play(); if (p && p.catch) p.catch(function () {}); });
    }
    function setCycle(j) {
      var s = slides[idx]; cyc = j;
      $$(".cyc-video", s).forEach(function (v, k) { v.classList.toggle("is-on", k === j); });
      $$(".cyc-item", s).forEach(function (b, k) { b.classList.toggle("is-on", k === j); });
      playActive();
    }
    function go(i) {
      idx = (i + slides.length) % slides.length; cyc = 0;
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === idx); });
      dots.forEach(function (d, k) { d.classList.toggle("is-active", k === idx); d.setAttribute("aria-current", k === idx ? "true" : "false"); });
      if (slides[idx].hasAttribute("data-cycle")) setCycle(0); else playActive();
    }
    $(".car-prev", root).addEventListener("click", function () { go(idx - 1); });
    $(".car-next", root).addEventListener("click", function () { go(idx + 1); });
    dots.forEach(function (d) { d.addEventListener("click", function () { go(+d.dataset.go); }); });
    $$(".cyc-item", root).forEach(function (b) { b.addEventListener("click", function () { setCycle(+b.dataset.cyc); }); });
    // switch at the end of each video
    $$("video", root).forEach(function (v) {
      v.addEventListener("ended", function () {
        var s = slides[idx];
        if (s.hasAttribute("data-cycle")) {
          var n = $$(".cyc-video", s).length;
          if (cyc < n - 1) setCycle(cyc + 1); else go(idx + 1);
        } else go(idx + 1);
      });
    });
    // image slides (no video) advance after 6 s
    var imgTimer = null;
    function armImgTimer() { clearTimeout(imgTimer); if (visible && !$("video", slides[idx])) imgTimer = setTimeout(function () { go(idx + 1); }, 6000); }
    root.addEventListener("click", armImgTimer);
    var origGo = go; go = function (i) { origGo(i); armImgTimer(); };
    // swipe on touch
    var sx = null;
    root.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1)); sx = null; });
    // keyboard
    root.setAttribute("tabindex", "0");
    root.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") go(idx + 1); if (e.key === "ArrowLeft") go(idx - 1); });
    if ("IntersectionObserver" in window) {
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
  var LEVELS = [1, 2.2, 4.5], LEVEL_KEYS = ["overview", "zoom", "detail"];
  var viewer = {
    open: false, id: null, level: 0,
    show: function (id) {
      if (!vEl || !ARTS[id]) return;
      this.id = id; this.level = 0; this.open = true;
      lastFocus = document.activeElement;
      vEl.hidden = false; document.body.classList.add("no-scroll");
      this.render(); $(".viewer-close", vEl).focus();
    },
    hide: function () { if (!this.open) return; this.open = false; vEl.hidden = true; document.body.classList.remove("no-scroll"); if (lastFocus) lastFocus.focus(); },
    render: function () {
      var a = ARTS[this.id];
      var hasDesc = !!a.gallery;
      vEl.classList.toggle("no-desc", !hasDesc);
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
      var img = $(".stage-scroll img", vEl);
      if (img.getAttribute("src") !== a.img) { img.onload = function () { viewer.layout(); }; img.src = a.img; }
      this.layout();
      $(".viewer-body", vEl).scrollTop = 0;
    },
    layout: function () {
      var img = $(".stage-scroll img", vEl), stage = $(".stage", vEl), sc = $(".stage-scroll", vEl);
      var w = img.naturalWidth || 1600, h = img.naturalHeight || 1000;
      var sw = stage.clientWidth - 48, sh = stage.clientHeight - 48;
      var fit = Math.min(sw / w, sh / h, 1.5);
      var k = fit * LEVELS[this.level];
      var cx = sc.scrollLeft + sc.clientWidth / 2, cy = sc.scrollTop + sc.clientHeight / 2;
      var oldW = img.offsetWidth || 1;
      img.style.width = Math.round(w * k) + "px"; img.style.height = Math.round(h * k) + "px";
      stage.classList.toggle("is-overview", this.level === 0);
      img.style.margin = this.level === 0 ? "auto" : "24px";
      var r = img.offsetWidth / oldW;
      if (this.level > 0) { sc.scrollLeft = cx * r - sc.clientWidth / 2; sc.scrollTop = cy * r - sc.clientHeight / 2; }
      $(".zlabel", vEl).textContent = t(LABELS[LEVEL_KEYS[this.level]]);
      $('[data-zoom="-1"]', vEl).disabled = this.level === 0;
      $('[data-zoom="1"]', vEl).disabled = this.level === LEVELS.length - 1;
    },
    zoom: function (d) { this.level = Math.max(0, Math.min(LEVELS.length - 1, this.level + d)); this.layout(); },
    step: function (d) { var a = ARTS[this.id]; if (!a.gallery) return; var g = a.gallery; this.id = g[(a.index + d + g.length) % g.length]; this.level = 0; this.render(); }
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
    sc.addEventListener("pointerdown", function (e) { if (viewer.level === 0 || e.pointerType === "touch") return; drag = { x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop }; sc.classList.add("is-dragging"); sc.setPointerCapture(e.pointerId); });
    sc.addEventListener("pointermove", function (e) { if (!drag) return; sc.scrollLeft = drag.l - (e.clientX - drag.x); sc.scrollTop = drag.t - (e.clientY - drag.y); });
    ["pointerup", "pointercancel"].forEach(function (ev) { sc.addEventListener(ev, function () { drag = null; sc.classList.remove("is-dragging"); }); });
  }

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (viewer.open) viewer.hide(); else closeMenu(); }
    if (viewer.open && e.key === "ArrowRight") viewer.step(1);
    if (viewer.open && e.key === "ArrowLeft") viewer.step(-1);
  });

  applyLang();
})();
