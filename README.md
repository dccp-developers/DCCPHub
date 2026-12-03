# DCCP Hub — Official Mobile App of Data Center College of the Philippines

**DCCP Hub** is the white-label build (currently **Beta Access on Android**; iOS and Windows coming soon) of **[KoAkademy Mobile](https://github.com/koamishin/koakademy-mobile)** for **Data Center College of the Philippines of Baguio City, Inc. (DCCP)**.

It is the same KoAkademy Mobile app, locked to DCCP's own campus server and branded with DCCP's name, colors, and launcher icon. This repository holds only DCCP's branding configuration and CI workflows. **It contains no KoAkademy Kotlin source code and is not a fork of it.** GitHub Actions pulls the upstream source and applies DCCP branding at build time.

> [!NOTE]
> New KoAkademy Mobile releases are detected, built, and published here automatically. See [Automatic Releases](#automatic-releases).

---

## Contents

- [What this repository contains](#what-this-repository-contains)
- [Automatic releases](#automatic-releases)
- [Branding configuration](#branding-configuration)
- [Launcher icon](#launcher-icon)
- [Signing the app](#signing-the-app)
- [Server setup: App Links and Passkeys](#server-setup-app-links-and-passkeys)
- [Manual builds](#manual-builds)
- [Search visibility (SEO)](#search-visibility-seo)
- [Troubleshooting](#troubleshooting)

---

## What this repository contains

| Path | Purpose |
| --- | --- |
| [`school-brand.properties`](./school-brand.properties) | DCCP branding defaults: app name, package ID, server URL, colors, support contacts. |
| [`res-overlay/`](./res-overlay/) | DCCP launcher icon resources that override the upstream defaults. See [`res-overlay/README.md`](./res-overlay/README.md). |
| [`.github/workflows/release.yml`](./.github/workflows/release.yml) | Automated sync and release workflow. It is a thin caller of KoAkademy's central workflow. |
| [`.github/workflows/validate-brand.yml`](./.github/workflows/validate-brand.yml) | Checks branding values and icon XML on every push and pull request. |
| [`site/`](./site/) | Static landing page where students download the app. Deployed to GitHub Pages by [`pages.yml`](./.github/workflows/pages.yml). |

---

## Automatic releases

Every new KoAkademy Mobile release is turned into a DCCP-branded release without any manual step.

```mermaid
flowchart LR
    A["New release on<br/>koamishin/koakademy-mobile"] --> B{"Detected by"}
    B -->|"Every 6 hours"| C["release.yml"]
    B -->|"repository_dispatch:<br/>upstream-release"| C
    C --> D{"Already built<br/>this tag?"}
    D -->|Yes| E["Skip"]
    D -->|No| F["Build DCCP-branded<br/>APK + AAB"]
    F --> G["Publish GitHub Release<br/>with both files attached"]
```

**How it works**

1. [`release.yml`](./.github/workflows/release.yml) runs **every 6 hours** and checks the latest release of `koamishin/koakademy-mobile`.
2. If there is a release DCCP Hub has not built yet (for example `v0.2`), the workflow:
   - checks out that upstream tag,
   - applies the DCCP branding and `res-overlay/` icon,
   - builds a signed **`.apk`** (direct install) and **`.aab`** (Play Store),
   - derives a monotonic `versionCode` from the version (for example `v0.1` becomes `100`),
   - publishes a **GitHub Release** with the same tag and both files attached.
3. If a release for that tag already exists, the run is skipped.

**Triggers**

| Trigger | When it runs | Notes |
| --- | --- | --- |
| Schedule | Every 6 hours (`0 */6 * * *`) | Zero-config. This is the main automation. |
| `repository_dispatch` (`upstream-release`) | Immediately, when sent | Optional. Use it if you want a build the moment upstream publishes, instead of waiting up to 6 hours. |
| Manual (`workflow_dispatch`) | On demand | Build `latest`, `main`, or a specific tag. See [Manual builds](#manual-builds). |
| Tag push (`v*`) | When DCCP pushes its own tag | Builds against that upstream tag and publishes a release. |

> [!IMPORTANT]
> GitHub only runs scheduled workflows on the **default branch**, and pauses them after **60 days without repository activity**. If the schedule stops, open **Actions → Release School Branded App** and click **Enable workflow**. Any push to `main` also resets the timer.

Because [`release.yml`](./.github/workflows/release.yml) only calls `koamishin/koakademy-mobile/.github/workflows/sync-release.yml@main`, upstream improvements to the build process reach DCCP automatically. **You never edit the workflow to follow KoAkademy updates.**

### Triggering a build instantly (optional)

To skip the 6-hour wait, send a `repository_dispatch` event to this repository. This needs a token with permission to this repo:

```bash
gh api repos/dccp-developers/DCCPHub/dispatches \
  -f event_type=upstream-release \
  -f 'client_payload[tag]=v0.2'
```

---

## Landing page

The download site lives in [`site/`](./site/) and is published at **https://hub.dccp.edu.ph/**. It reads the latest GitHub Release in the browser, so its APK and AAB links update on their own after every automated build. Editing anything in `site/` redeploys it.

---

## Branding configuration

DCCP's identity is applied in three layers. Higher layers override lower ones.

1. Manual `workflow_dispatch` inputs (`version_name`, `version_code`)
2. Individual `BRAND_*` **GitHub Actions Secrets**
3. A multiline `BRAND_PROPERTIES` secret
4. The checked-in [`school-brand.properties`](./school-brand.properties) defaults

Set secrets under **Settings → Secrets and variables → Actions**.

| Secret | `school-brand.properties` key | Meaning for DCCP |
| --- | --- | --- |
| `BRAND_APPLICATION_ID` | `brand.applicationId` | Android package ID (the Play Store ID). It can never change after publishing. |
| `BRAND_APP_NAME` | `brand.appName` | Name under the launcher icon, for example `DCCP Hub`. |
| `BRAND_LOCKED_SERVER_URL` | `brand.lockedServerUrl` | DCCP's KoAkademy server. The app connects only to this URL. |
| `BRAND_SHORT_CODE` | `brand.shortCode` | Monogram shown before the logo loads, for example `DCCP`. |
| `BRAND_PRIMARY_HEX` | `brand.defaultPrimaryHex` | DCCP's primary color (`#RRGGBB`). |
| `BRAND_SUPPORT_EMAIL` | `brand.supportEmail` | Help contact shown in Forgot Password and Support. |
| `BRAND_SUPPORT_PHONE` | `brand.supportPhone` | Helpdesk phone number. |
| `BRAND_VERSION_CODE` | `brand.versionCode` | Only used when no release version is derived (manual builds). |
| `BRAND_VERSION_NAME` | `brand.versionName` | Only used when no release version is derived (manual builds). |
| `BRAND_APP_LINK_HOST` | `brand.appLinkHost` | Hostname for verified HTTPS App Links. |
| `BRAND_PROPERTIES` | whole file | Optional. Paste the full `.properties` content as one secret. |

> [!TIP]
> Use Secrets for the server URL and support contacts if this repository is ever made public. Keep non-sensitive defaults in `school-brand.properties`.

Every push and pull request runs [`validate-brand.yml`](./.github/workflows/validate-brand.yml). It checks the package ID format, server URL, color, version code, and the XML in `res-overlay/`.

---

## Launcher icon

The DCCP launcher icon lives in [`res-overlay/`](./res-overlay/) and replaces the upstream icon at build time:

- [`ic_koakademy_launcher_fg.xml`](./res-overlay/drawable/ic_koakademy_launcher_fg.xml) is the foreground (the DCCP mark). Keep it inside the 66dp safe zone of the 108dp adaptive icon.
- [`ic_launcher_bg_terracotta.xml`](./res-overlay/drawable/ic_launcher_bg_terracotta.xml) is the background color. Match it to `brand.defaultPrimaryHex`.

The filenames keep upstream's `koakademy` and `terracotta` names on purpose. The build overrides by filename, so do not rename them. For PNG icons, see [`res-overlay/README.md`](./res-overlay/README.md).

---

## Signing the app

Without signing secrets, the workflow still builds **unsigned** artifacts for testing. DCCP release builds must be signed with the same keystore every time. Android will not update an app signed with a different key.

1. Generate the keystore once and store it safely **outside** this repo. `.gitignore` already blocks `*.jks`:
   ```bash
   keytool -genkey -v -keystore dccp-release.jks -alias dccp -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Get the SHA-256 fingerprint and Base64 value:
   ```bash
   keytool -list -v -keystore dccp-release.jks -alias dccp
   base64 -w 0 dccp-release.jks      # macOS: base64 -i dccp-release.jks
   ```
3. Add these Actions secrets:

   | Secret | Value |
   | --- | --- |
   | `ANDROID_KEYSTORE_BASE64` | Base64 of the `.jks` file |
   | `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
   | `ANDROID_KEY_ALIAS` | `dccp` (or the alias you used) |
   | `ANDROID_KEY_PASSWORD` | Key password |

> [!CAUTION]
> Back up the keystore and its passwords. If they are lost, DCCP can no longer ship updates under the same Play Store listing.

---

## Server setup: App Links and Passkeys

On DCCP's KoAkademy (Laravel) server, add the app's package ID and the SHA-256 fingerprint from the signing step to `.env`:

```dotenv
MOBILE_WHITE_LABEL_PACKAGE=<your brand.applicationId>
MOBILE_WHITE_LABEL_SHA256=AA:BB:CC:...
```

KoAkademy then serves `/.well-known/assetlinks.json` and `/mobile/connect`. This lets the DCCP app verify HTTPS App Links and use Google Passkeys.

---

## Manual builds

Go to **Actions → Release School Branded App → Run workflow**.

| Input | Default | Use |
| --- | --- | --- |
| `upstream_ref` | `latest` | `latest`, `main`, or a tag such as `v0.2`. |
| `build_format` | `both` | `apk`, `aab`, or `both`. |
| `version_name` / `version_code` | empty | Override the derived version. |
| `publish_release` | `true` | Publish a GitHub Release with the files attached. |
| `force_rebuild` | `false` | Rebuild a tag that already has a release. |

You can also push a tag to build and publish immediately:

```bash
git tag v0.2 && git push origin v0.2
```

Download the finished `.apk` and `.aab` from the **Releases** page.

---

## Search visibility (SEO)

The landing page at <https://hub.dccp.edu.ph/> is optimized so students searching for "DCCP portal", "DCCP portal app" or "DCCP mobile app" find the app.

- `site/index.html` has the title, description, canonical URL, Open Graph and Twitter cards, plus JSON-LD (`MobileApplication`, `CollegeOrUniversity`, `WebSite`, `FAQPage`) and a visible FAQ.
- `site/sitemap.xml`, `site/robots.txt`, `site/site.webmanifest` and `site/llms.txt` are published with the page.
- The Pages workflow re-deploys after every release build (and daily), stamping the latest app version and date into the structured data and sitemap.

**One-time steps for the school or maintainers** (these need a Google/Bing account, so they cannot be automated):

1. Add `https://hub.dccp.edu.ph/` as a property (a Domain property for `dccp.edu.ph` also works via DNS TXT) in [Google Search Console](https://search.google.com/search-console) and verify it (paste the `google-site-verification` tag into the marked spot in `site/index.html`).
2. Submit `https://hub.dccp.edu.ph/sitemap.xml` and use **URL Inspection → Request indexing**. Repeat in [Bing Webmaster Tools](https://www.bing.com/webmasters).
3. Link to the page from `www.dccp.edu.ph` and the DCCP social pages. Links from the school's own site are the strongest ranking signal for "DCCP portal".
4. The site runs on the custom domain **hub.dccp.edu.ph** (`site/CNAME`), so `robots.txt` and the sitemap sit at the domain root. If the domain ever changes, update the canonical URLs in `site/` and this README.

---
## Troubleshooting

| Problem | Fix |
| --- | --- |
| No new release after upstream published one | Wait up to 6 hours, or run the workflow manually. Check that Actions is enabled and the schedule has not been paused. |
| Build says the release already exists | The tag was already built. Re-run with `force_rebuild` enabled. |
| `validate-brand` fails | Open the failed run. It names the invalid key (package ID, URL, color, version code, or icon XML). |
| Android refuses to update the app | The APK was signed with a different keystore. Always use the same `ANDROID_KEYSTORE_*` secrets. |
| App Links or Passkeys do not verify | Check that `MOBILE_WHITE_LABEL_PACKAGE` and `MOBILE_WHITE_LABEL_SHA256` on the server match the signed build. |

---

## About

- **Institution:** Data Center College of the Philippines of Baguio City, Inc., Baguio City
- **Upstream app:** [KoAkademy Mobile](https://github.com/koamishin/koakademy-mobile)
- **License:** see [LICENSE](./LICENSE)
