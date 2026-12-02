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
