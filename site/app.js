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
