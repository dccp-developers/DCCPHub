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

// ---------- GSAP + ScrollTrigger phone choreography & 3D flip ----------
(function () {
  "use strict";

  var showcasePin = document.getElementById("showcase-pin");
  var phoneScroll = document.getElementById("phone-scroll");
  var phoneFlip = document.getElementById("phone-flip");
  var phone = document.getElementById("phone");
  var flipper = document.getElementById("flipper");
  var glare = document.getElementById("phone-glare");
  var glow = document.getElementById("showcase-glow");
  var chapterHead = document.getElementById("chapter-head");
  var chapterIndex = document.getElementById("chapter-index");
  var chapterTitle = document.getElementById("chapter-title");
  var chapterDesc = document.getElementById("chapter-desc");
  var tabsWrap = document.getElementById("dots");
  var scrollFill = document.getElementById("scroll-fill");
  var scrollHint = document.getElementById("scroll-hint");

  if (!showcasePin || !phoneFlip || !phone || !flipper || !tabsWrap) return;

  var shots = flipper.querySelectorAll(".shot");
  var tabs = tabsWrap.querySelectorAll(".chapter-tab");
  var chapters = [
    { num: "01 / 04", title: "Academic standing", desc: "Term GWA, Dean's list and your degree checklist" },
    { num: "02 / 04", title: "Grades & retakes", desc: "Semester-by-semester grades and attempt history" },
    { num: "03 / 04", title: "Tuition & finance", desc: "Remaining balance, SOA PDF and installment schedule" },
    { num: "04 / 04", title: "Billing history", desc: "Settled semesters and statements of account at a glance" }
  ];

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  var current = 0;
  var flipTl = null;
  var pinST = null;

  function applyScreen(idx) {
    for (var i = 0; i < shots.length; i++) {
      shots[i].classList.toggle("is-active", i === idx);
    }
    for (var j = 0; j < tabs.length; j++) {
      var active = j === idx;
      tabs[j].classList.toggle("is-active", active);
      tabs[j].setAttribute("aria-selected", active ? "true" : "false");
    }
    var ch = chapters[idx];
    if (ch) {
      if (chapterIndex) chapterIndex.textContent = ch.num;
      if (chapterTitle) chapterTitle.textContent = ch.title;
      if (chapterDesc) chapterDesc.textContent = ch.desc;
    }
    if (scrollHint) {
      scrollHint.textContent = idx === chapters.length - 1
        ? "Keep scrolling to explore DCCP Hub"
        : "Scroll to flip through screens";
    }
    current = idx;
  }

  function flipTo(nextIndex, dir) {
    if (nextIndex === current || nextIndex < 0 || nextIndex >= shots.length) return;

    if (reduce || !hasGsap) {
      applyScreen(nextIndex);
      return;
    }

    var gsap = window.gsap;
    var direction = dir || (nextIndex > current ? 1 : -1);
    var outAngle = direction > 0 ? -90 : 90;
    var inAngle = direction > 0 ? 90 : -90;

    if (flipTl) {
      flipTl.kill();
    }

    flipTl = gsap.timeline({
      onComplete: function () { flipTl = null; }
    });

    flipTl
      .to(phoneFlip, {
        rotateY: outAngle,
        rotateZ: direction * -2.2,
        y: -14,
        scale: 0.93,
        duration: 0.25,
        ease: "power2.in"
      }, 0)
      .to(glare, { opacity: 0.92, duration: 0.22, ease: "power2.in" }, 0)
      .to(chapterHead, {
        opacity: 0,
        y: direction > 0 ? -10 : 10,
        duration: 0.2,
        ease: "power2.in"
      }, 0)
      .add(function () {
        applyScreen(nextIndex);
        gsap.set(phoneFlip, { rotateY: inAngle, rotateZ: direction * 2.2 });
        gsap.set(chapterHead, { y: direction > 0 ? 12 : -12 });
      })
      .to(phoneFlip, {
        rotateY: 0,
        rotateZ: 0,
        y: 0,
        scale: 1,
        duration: 0.54,
        ease: "expo.out"
      })
      .to(glare, { opacity: 0.38, duration: 0.45, ease: "power2.out" }, "<")
      .to(chapterHead, {
        opacity: 1,
        y: 0,
        duration: 0.42,
        ease: "power3.out"
      }, "<0.04");
  }

  function goToChapter(idx) {
    if (pinST && !reduce) {
      var span = pinST.end - pinST.start;
      var targetY = pinST.start + span * ((idx + 0.12) / chapters.length);
      window.scrollTo({ top: targetY, behavior: "smooth" });
    } else {
      flipTo(idx, idx > current ? 1 : -1);
    }
  }

  // Click / keyboard controls work in both scroll-pinned and fallback modes
  phone.addEventListener("click", function () {
    var next = (current + 1) % shots.length;
    goToChapter(next);
  });
  phone.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      goToChapter((current + 1) % shots.length);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goToChapter((current - 1 + shots.length) % shots.length);
    }
  });
  Array.prototype.forEach.call(tabs, function (tab, idx) {
    tab.addEventListener("click", function () { goToChapter(idx); });
  });

  if (reduce || !hasGsap) return;

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  // 1. Hero opening entrance
  gsap.from(["#hero-title", "#hero-cta"], {
    y: 28,
    opacity: 0,
    duration: 1.05,
    stagger: 0.14,
    ease: "power3.out",
    clearProps: "transform"
  });

  // 2. Hero parallax soften as showcase rises into view
  gsap.to(["#hero-title", "#hero-cta"], {
    y: -44,
    opacity: 0.18,
    ease: "none",
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      scrub: 0.7
    }
  });

  // 3. Phone stage glides gently up into focus before pinning (separate element from phoneScroll so tweens never conflict)
  gsap.fromTo(".phone-stage",
    { y: 40, scale: 0.94 },
    {
      y: 0,
      scale: 1,
      ease: "none",
      scrollTrigger: {
        trigger: "#showcase",
        start: "top 95%",
        end: "top top",
        scrub: 0.6
      }
    }
  );

  // 4. Pinned 4-chapter scroll showcase with continuous 3D motion + crisp flip on each chapter
  var scrubTl = gsap.timeline({
    defaults: { ease: "sine.inOut" },
    scrollTrigger: {
      trigger: showcasePin,
      start: "top top",
      end: "+=280%",
      pin: true,
      scrub: 0.85,
      anticipatePin: 1,
      onUpdate: function (self) {
        if (scrollFill) {
          gsap.set(scrollFill, { scaleX: self.progress });
        }
        var idx = Math.min(chapters.length - 1, Math.floor(self.progress * chapters.length));
        if (idx !== current) {
          flipTo(idx, idx > current ? 1 : -1);
        }
      }
    }
  });

  pinST = scrubTl.scrollTrigger;

  // Continuous sculptural 3D sway, lift, and glow drift across the 4 chapters
  scrubTl
    .to(phoneScroll, { rotateY: -10, rotateX: 3.5, y: -6, scale: 1.015, duration: 1 })
    .to(glow, { scale: 1.08, xPercent: -5, opacity: 1, duration: 1 }, "<")
    .to(phoneScroll, { rotateY: 10, rotateX: -2.5, y: 4, scale: 1.02, duration: 1 })
    .to(glow, { scale: 1.14, xPercent: 5, opacity: 0.92, duration: 1 }, "<")
    .to(phoneScroll, { rotateY: -8, rotateX: 2.5, y: -4, scale: 1.015, duration: 1 })
    .to(glow, { scale: 1.06, xPercent: -3, opacity: 1, duration: 1 }, "<")
    .to(phoneScroll, { rotateY: 0, rotateX: 0, y: 0, scale: 1, duration: 1 })
    .to(glow, { scale: 1, xPercent: 0, opacity: 0.86, duration: 1 }, "<");

  // 5. Gentle mouse/trackpad parallax tilt on the handset itself
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function frame() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      phone.style.setProperty("--rx", (-cy * 5.5).toFixed(2) + "deg");
      phone.style.setProperty("--ry", (cx * 7.5).toFixed(2) + "deg");
      phone.style.setProperty("--gx", cx.toFixed(3));
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) {
        raf = requestAnimationFrame(frame);
      } else {
        raf = null;
      }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    showcasePin.addEventListener("pointermove", function (e) {
      var r = phone.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      var dy = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2);
      tx = Math.max(-1, Math.min(1, dx));
      ty = Math.max(-1, Math.min(1, dy));
      kick();
    });
    showcasePin.addEventListener("pointerleave", function () { tx = 0; ty = 0; kick(); });
  }

  // 6. Below-the-fold editorial reveals via ScrollTrigger
  gsap.utils.toArray(".section .tile, .section .heading-lg, .section .lede, .download-card, #release-list, .footer-grid").forEach(function (el) {
    gsap.from(el, {
      y: 34,
      opacity: 0,
      duration: 0.85,
      ease: "power3.out",
      clearProps: "transform",
      scrollTrigger: {
        trigger: el,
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
