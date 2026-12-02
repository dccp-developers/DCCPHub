// Pulls the latest DCCP Hub release from GitHub so download links always
// point at the newest signed APK/AAB. Without JS (or if the API is
// unreachable) the buttons fall back to the GitHub "latest release" page.
(function () {
  "use strict";

  var REPO = "dccp-developers/DCCPHub";
  var API = "https://api.github.com/repos/" + REPO + "/releases?per_page=8";

  function fmtSize(bytes) {
    if (!bytes) return "";
    return (bytes / 1048576).toFixed(1) + " MB";
  }
  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
    } catch (e) { return ""; }
  }
  function findAsset(release, ext) {
    var assets = release.assets || [];
    for (var i = 0; i < assets.length; i++) {
      if (assets[i].name.toLowerCase().slice(-ext.length) === ext) return assets[i];
    }
    return null;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function setAll(selector, fn) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) fn(nodes[i]);
  }

  fetch(API, { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (all) {
      var releases = all.filter(function (r) { return !r.draft && !r.prerelease && (findAsset(r, ".apk") || findAsset(r, ".aab")); });
      if (!releases.length) return;

      var latest = releases[0];
      var apk = findAsset(latest, ".apk");
      var aab = findAsset(latest, ".aab");
      var version = latest.tag_name;

      if (apk) setAll("[data-apk]", function (a) { a.href = apk.browser_download_url; });
      if (aab) setAll("[data-aab]", function (a) { a.href = aab.browser_download_url; });

      setAll("[data-version]", function (n) {
        n.textContent = "Version " + version.replace(/^v/i, "") + " · " + fmtDate(latest.published_at) + (apk ? " · " + fmtSize(apk.size) : "");
      });
      setAll("[data-version-short]", function (n) { n.textContent = "v" + version.replace(/^v/i, ""); });

      var list = document.getElementById("release-list");
      if (!list) return;
      list.textContent = "";
      releases.slice(0, 6).forEach(function (r) {
        var a1 = findAsset(r, ".apk");
        var a2 = findAsset(r, ".aab");
        var li = el("li");
        var left = el("div");
        var tag = el("span", "tag", r.tag_name);
        tag.appendChild(el("span", "date", fmtDate(r.published_at)));
        left.appendChild(tag);
        var links = el("div", "links");
        if (a1) { var l1 = el("a", null, "APK"); l1.href = a1.browser_download_url; links.appendChild(l1); }
        if (a2) { var l2 = el("a", null, "AAB"); l2.href = a2.browser_download_url; links.appendChild(l2); }
        var l3 = el("a", null, "Notes"); l3.href = r.html_url; links.appendChild(l3);
        li.appendChild(left);
        li.appendChild(links);
        list.appendChild(li);
      });
    })
    .catch(function () { /* keep static fallback links */ });
})();

// ---------- Motion: pointer tilt on the phone + scroll reveal ----------
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scroll reveal
  var targets = document.querySelectorAll(
    ".section .tile, .section .heading-lg, .section .lede, .cards .card, .download-card, .steps li, #release-list, .footer-grid"
  );
  Array.prototype.forEach.call(targets, function (n, i) {
    n.classList.add("reveal");
    if (n.classList.contains("card") || n.tagName === "LI") n.style.setProperty("--d", ((i % 3) * 0.09) + "s");
  });
  if (reduce || !("IntersectionObserver" in window)) {
    Array.prototype.forEach.call(targets, function (n) { n.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    Array.prototype.forEach.call(targets, function (n) { io.observe(n); });
  }

  // Pointer tilt (mouse/trackpad only)
  var phone = document.getElementById("phone");
  var hero = document.querySelector(".hero");
  if (!phone || !hero || reduce) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;

  function frame() {
    cx += (tx - cx) * 0.08;
    cy += (ty - cy) * 0.08;
    phone.style.setProperty("--rx", (-cy * 7).toFixed(2) + "deg");
    phone.style.setProperty("--ry", (cx * 9).toFixed(2) + "deg");
    phone.style.setProperty("--gx", cx.toFixed(3));
    if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) {
      raf = requestAnimationFrame(frame);
    } else { raf = null; }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  hero.addEventListener("pointermove", function (e) {
    var r = phone.getBoundingClientRect();
    var dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
    var dy = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2);
    tx = Math.max(-1, Math.min(1, dx));
    ty = Math.max(-1, Math.min(1, dy));
    kick();
  });
  hero.addEventListener("pointerleave", function () { tx = 0; ty = 0; kick(); });
})();

// ---------- Phone 3D flip carousel ----------
(function () {
  "use strict";
  var flipWrap = document.getElementById("phone-flip");
  var phone = document.getElementById("phone");
  var flipper = document.getElementById("flipper");
  var caption = document.getElementById("shot-caption");
  var dotsWrap = document.getElementById("dots");
  var stage = document.querySelector(".stage");
  if (!flipWrap || !phone || !flipper || !dotsWrap) return;

  var shots = flipper.querySelectorAll(".shot");
  var dots = dotsWrap.querySelectorAll(".dot");
  if (shots.length < 2) return;

  var captions = [
    { title: "Academic standing", desc: "Term GWA, Dean's list and your degree checklist" },
    { title: "Grades & retakes", desc: "Semester-by-semester grades and attempt history" },
    { title: "Tuition & finance", desc: "Remaining balance, SOA PDF and installment schedule" },
    { title: "Billing history", desc: "Settled semesters and statements of account at a glance" }
  ];

  var CYCLE_MS = 4600;
  var OUT_MS = 320;
  var IN_MS = 520;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var current = 0;
  var flipping = false;
  var paused = false;
  var timer = null;
  var remaining = CYCLE_MS;
  var startedAt = Date.now();

  if (stage) stage.style.setProperty("--cycle-ms", CYCLE_MS + "ms");

  function setDotActive(idx, restartAnim) {
    for (var i = 0; i < dots.length; i++) {
      var active = i === idx;
      dots[i].classList.remove("is-active");
      dots[i].setAttribute("aria-selected", active ? "true" : "false");
      if (active) {
        if (restartAnim) void dots[i].offsetWidth;
        dots[i].classList.add("is-active");
      }
    }
  }

  function applyContent(idx) {
    for (var i = 0; i < shots.length; i++) {
      shots[i].classList.toggle("is-active", i === idx);
    }
    if (caption && captions[idx]) {
      var strong = caption.querySelector("strong");
      var span = caption.querySelector("span");
      if (strong) strong.textContent = captions[idx].title;
      if (span) span.textContent = captions[idx].desc;
    }
    setDotActive(idx, true);
    current = idx;
  }

  function schedule(delay) {
    clearTimeout(timer);
    if (reduce || paused || document.hidden) return;
    remaining = typeof delay === "number" ? delay : CYCLE_MS;
    startedAt = Date.now();
    timer = setTimeout(function () {
      flipTo((current + 1) % shots.length, 1);
    }, remaining);
  }

  function flipTo(nextIndex, dir) {
    if (nextIndex === current || flipping) return;
    clearTimeout(timer);

    if (reduce) {
      applyContent(nextIndex);
      return;
    }

    flipping = true;
    var direction = dir || (nextIndex > current ? 1 : -1);
    var outCls = direction > 0 ? "flip-out-next" : "flip-out-prev";
    var inCls = direction > 0 ? "flip-in-next" : "flip-in-prev";

    flipWrap.classList.remove("flip-out-next", "flip-in-next", "flip-out-prev", "flip-in-prev");
    void flipWrap.offsetWidth;
    flipWrap.classList.add("is-flipping", outCls);
    if (caption) caption.classList.add("is-swapping");

    setTimeout(function () {
      applyContent(nextIndex);
      if (caption) caption.classList.remove("is-swapping");
      flipWrap.classList.remove(outCls);
      void flipWrap.offsetWidth;
      flipWrap.classList.add(inCls);

      setTimeout(function () {
        flipWrap.classList.remove(inCls, "is-flipping");
        flipping = false;
        schedule(CYCLE_MS);
      }, IN_MS);
    }, OUT_MS);
  }

  function pause() {
    if (paused) return;
    paused = true;
    clearTimeout(timer);
    remaining = Math.max(400, remaining - (Date.now() - startedAt));
    if (stage) stage.classList.add("is-paused");
  }
  function resume() {
    if (!paused) return;
    paused = false;
    if (stage) stage.classList.remove("is-paused");
    if (!flipping) schedule(remaining);
  }

  phone.addEventListener("click", function () {
    flipTo((current + 1) % shots.length, 1);
  });
  phone.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      flipTo((current + 1) % shots.length, 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      flipTo((current - 1 + shots.length) % shots.length, -1);
    }
  });

  Array.prototype.forEach.call(dots, function (dot, idx) {
    dot.addEventListener("click", function () {
      flipTo(idx, idx > current ? 1 : -1);
    });
  });

  // Touch swipe on the phone
  var touchX = null;
  phone.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches.length === 1) touchX = e.touches[0].clientX;
  }, { passive: true });
  phone.addEventListener("touchend", function (e) {
    if (touchX === null || !e.changedTouches || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 40) {
      if (dx < 0) flipTo((current + 1) % shots.length, 1);
      else flipTo((current - 1 + shots.length) % shots.length, -1);
    }
  }, { passive: true });

  phone.addEventListener("mouseenter", pause);
  phone.addEventListener("mouseleave", resume);
  dotsWrap.addEventListener("mouseenter", pause);
  dotsWrap.addEventListener("mouseleave", resume);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) clearTimeout(timer);
    else if (!paused && !flipping) { setDotActive(current, true); schedule(CYCLE_MS); }
  });

  schedule(CYCLE_MS);
})();
