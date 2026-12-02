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

// ---------- GSAP + ScrollTrigger: Left ↔ Right phone glide + 3D flip + feature spotlights ----------
(function () {
  "use strict";

  var showcasePin = document.getElementById("showcase-pin");
  var phoneTrack = document.getElementById("phone-track");
  var phone3d = document.getElementById("phone-3d");
  var shot0 = document.getElementById("shot-0");
  var shot1 = document.getElementById("shot-1");
  var shot2 = document.getElementById("shot-2");
  var shot3 = document.getElementById("shot-3");
  var panels = document.querySelectorAll(".chapter-panel");
  var tabsWrap = document.getElementById("dots");
  var scrollFill = document.getElementById("scroll-fill");

  if (!showcasePin || !phoneTrack || !phone3d || !tabsWrap || panels.length < 4) return;

  var tabs = tabsWrap.querySelectorAll(".chapter-tab");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  var activeTabIdx = 0;
  var pinST = null;

  // Timeline progress midpoints for the 4 hold plateaus (total timeline = 4.90s)
  var HOLD_PROGRESS = [0.05, 0.35, 0.65, 0.95];

  function setTabActive(idx) {
    if (idx === activeTabIdx) return;
    activeTabIdx = idx;
    for (var i = 0; i < tabs.length; i++) {
      var active = i === idx;
      tabs[i].classList.toggle("is-active", active);
      tabs[i].setAttribute("aria-selected", active ? "true" : "false");
    }
  }

  // Fallback for reduced motion or if GSAP CDN is blocked
  function fallbackSwitch(idx) {
    setTabActive(idx);
    for (var i = 0; i < panels.length; i++) {
      panels[i].classList.toggle("is-active", i === idx);
    }
    var showFront = idx === 0 || idx === 2;
    phone3d.style.transform = showFront ? "rotateY(0deg)" : "rotateY(180deg)";
    if (shot0) shot0.classList.toggle("is-active", idx === 0);
    if (shot2) shot2.classList.toggle("is-active", idx === 2);
    if (shot1) shot1.classList.toggle("is-active", idx === 1);
    if (shot3) shot3.classList.toggle("is-active", idx === 3);
  }

  function scrollToChapter(idx) {
    if (!pinST || reduce || !hasGsap) {
      fallbackSwitch(idx);
      return;
    }
    var targetY = pinST.start + (pinST.end - pinST.start) * HOLD_PROGRESS[idx];
    var proxy = { y: window.scrollY };
    window.gsap.to(proxy, {
      y: targetY,
      duration: 0.9,
      ease: "power2.inOut",
      onUpdate: function () { window.scrollTo(0, proxy.y); }
    });
  }

  Array.prototype.forEach.call(tabs, function (tab, idx) {
    tab.addEventListener("click", function () { scrollToChapter(idx); });
  });
  phone3d.addEventListener("click", function () {
    scrollToChapter((activeTabIdx + 1) % 4);
  });
  phone3d.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      scrollToChapter((activeTabIdx + 1) % 4);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollToChapter((activeTabIdx + 3) % 4);
    }
  });

  // Smooth anchor scrolling for top nav links (without CSS scroll-behavior fighting ScrollTrigger)
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      var id = link.getAttribute("href");
      if (!id || id === "#") return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var y = target.getBoundingClientRect().top + window.scrollY;
      if (hasGsap && !reduce) {
        var proxy = { y: window.scrollY };
        window.gsap.to(proxy, {
          y: y,
          duration: 0.85,
          ease: "power2.inOut",
          onUpdate: function () { window.scrollTo(0, proxy.y); }
        });
      } else {
        window.scrollTo(0, y);
      }
    });
  });

  if (reduce || !hasGsap) {
    fallbackSwitch(0);
    return;
  }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  function getShift() {
    if (window.innerWidth <= 860) return 0;
    return Math.min(265, Math.max(175, Math.round(window.innerWidth * 0.215)));
  }

  // 1. Hero entrance
  gsap.from(["#hero-title", "#hero-cta"], {
    y: 26,
    opacity: 0,
    duration: 0.95,
    stagger: 0.12,
    ease: "power3.out",
    clearProps: "transform"
  });

  // 2. Initial resting positions for the pinned showcase (re-applied cleanly on viewport resize)
  function applyInitialPositions() {
    gsap.set(phoneTrack, { x: -getShift() });
  }
  applyInitialPositions();
  ScrollTrigger.addEventListener("refreshInit", applyInitialPositions);
  gsap.set(phone3d, { rotateY: 12, y: 0, scale: 1 });
  gsap.set(panels[0], { opacity: 1, y: 0, pointerEvents: "auto" });
  gsap.set([panels[1], panels[2], panels[3]], { opacity: 0, y: 32, pointerEvents: "none" });
  gsap.set(shot0, { opacity: 1 });
  gsap.set(shot2, { opacity: 0 });
  gsap.set(shot1, { opacity: 1 });
  gsap.set(shot3, { opacity: 0 });

  // 3. Single unified scrubbed ScrollTrigger timeline (Left -> Right -> Left -> Right + true 3D flips)
  var master = gsap.timeline({
    scrollTrigger: {
      trigger: showcasePin,
      start: "top top",
      end: "+=320%",
      pin: true,
      scrub: 0.55,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: function (self) {
        if (scrollFill) gsap.set(scrollFill, { scaleX: self.progress });
        var t = self.progress * 4.9;
        var idx = t < 1.0 ? 0 : (t < 2.45 ? 1 : (t < 3.90 ? 2 : 3));
        setTabActive(idx);
      }
    }
  });

  pinST = master.scrollTrigger;

  // --- Chapter 1 Hold: t = 0.00 -> 0.55 (Phone on Left, Panel 1 on Right) ---
  master.to({}, { duration: 0.55 }, 0);

  // --- Transition 1 -> 2: t = 0.55 -> 1.45 (Phone glides LEFT -> RIGHT + flips to Back face / Checklist) ---
  master.to(panels[0], { opacity: 0, y: -28, pointerEvents: "none", duration: 0.32, ease: "power2.in" }, 0.55);
  master.to(phoneTrack, { x: function () { return getShift(); }, duration: 0.90, ease: "power2.inOut" }, 0.55);
  master.to(phone3d, { rotateY: 168, duration: 0.90, ease: "power2.inOut" }, 0.55);
  master.to(phone3d, { y: -16, scale: 0.96, duration: 0.45, ease: "sine.out" }, 0.55);
  master.to(phone3d, { y: 0, scale: 1, duration: 0.45, ease: "sine.in" }, 1.00);
  master.fromTo(panels[1],
    { opacity: 0, y: 32, pointerEvents: "none" },
    { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.38, ease: "power2.out" },
    1.07
  );

  // --- Chapter 2 Hold: t = 1.45 -> 2.00 (Phone on Right, Panel 2 on Left) ---
  // Backstage swap on hidden Front face (Screen 1 -> Screen 3) while Front faces away at 168deg
  master.to(shot0, { opacity: 0, duration: 0.001 }, 1.68);
  master.to(shot2, { opacity: 1, duration: 0.001 }, 1.68);

  // --- Transition 2 -> 3: t = 2.00 -> 2.90 (Phone glides RIGHT -> LEFT + flips to Front face / Finance) ---
  master.to(panels[1], { opacity: 0, y: -28, pointerEvents: "none", duration: 0.32, ease: "power2.in" }, 2.00);
  master.to(phoneTrack, { x: function () { return -getShift(); }, duration: 0.90, ease: "power2.inOut" }, 2.00);
  master.to(phone3d, { rotateY: 372, duration: 0.90, ease: "power2.inOut" }, 2.00);
  master.to(phone3d, { y: -16, scale: 0.96, duration: 0.45, ease: "sine.out" }, 2.00);
  master.to(phone3d, { y: 0, scale: 1, duration: 0.45, ease: "sine.in" }, 2.45);
  master.fromTo(panels[2],
    { opacity: 0, y: 32, pointerEvents: "none" },
    { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.38, ease: "power2.out" },
    2.52
  );

  // --- Chapter 3 Hold: t = 2.90 -> 3.45 (Phone on Left, Panel 3 on Right) ---
  // Backstage swap on hidden Back face (Screen 2 -> Screen 4) while Back faces away at 372deg
  master.to(shot1, { opacity: 0, duration: 0.001 }, 3.12);
  master.to(shot3, { opacity: 1, duration: 0.001 }, 3.12);

  // --- Transition 3 -> 4: t = 3.45 -> 4.35 (Phone glides LEFT -> RIGHT + flips to Back face / History) ---
  master.to(panels[2], { opacity: 0, y: -28, pointerEvents: "none", duration: 0.32, ease: "power2.in" }, 3.45);
  master.to(phoneTrack, { x: function () { return getShift(); }, duration: 0.90, ease: "power2.inOut" }, 3.45);
  master.to(phone3d, { rotateY: 528, duration: 0.90, ease: "power2.inOut" }, 3.45);
  master.to(phone3d, { y: -16, scale: 0.96, duration: 0.45, ease: "sine.out" }, 3.45);
  master.to(phone3d, { y: 0, scale: 1, duration: 0.45, ease: "sine.in" }, 3.90);
  master.fromTo(panels[3],
    { opacity: 0, y: 32, pointerEvents: "none" },
    { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.38, ease: "power2.out" },
    3.97
  );

  // --- Chapter 4 Hold: t = 4.35 -> 4.90 (Phone on Right, Panel 4 on Left) ---
  master.to({}, { duration: 0.55 }, 4.35);

  // 4. Below-the-fold editorial reveals via ScrollTrigger
  gsap.utils.toArray(".section .tile, .section .heading-lg, .section .lede, .download-card, #release-list, .footer-grid").forEach(function (node) {
    gsap.from(node, {
      y: 34,
      opacity: 0,
      duration: 0.85,
      ease: "power3.out",
      clearProps: "transform",
      scrollTrigger: {
        trigger: node,
        start: "top 88%",
        once: true
      }
    });
  });

  gsap.from(".cards .card", {
    y: 40,
    opacity: 0,
    duration: 0.85,
    stagger: 0.09,
    ease: "power3.out",
    clearProps: "transform",
    scrollTrigger: {
      trigger: ".cards",
      start: "top 86%",
      once: true
    }
  });

  gsap.from(".steps li", {
    y: 28,
    opacity: 0,
    duration: 0.75,
    stagger: 0.12,
    ease: "power3.out",
    clearProps: "transform",
    scrollTrigger: {
      trigger: ".steps",
      start: "top 86%",
      once: true
    }
  });
})();
