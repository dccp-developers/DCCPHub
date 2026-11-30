# KoAkademy Mobile — White-Label Institution Template

Build and publish your school's **custom-branded Android app** (your own Play Store `applicationId`, launcher icon, app name, color palette, and locked campus server URL) using GitHub Actions — **without ever forking KoAkademy Mobile's Kotlin source code**.

When **[koamishin/koakademy-mobile](https://github.com/koamishin/koakademy-mobile)** releases a new version, bump `upstream_ref` or re-run the workflow and receive every bug fix and new feature with **zero merge conflicts**.

---

## Quick Start (5 Minutes)

### 1. Create Your School's Repository
Click **Use this template → Create a new repository** (or **Fork**) on GitHub to copy these configuration files into your institution's GitHub organization.

### 2. Configure Institution Branding via GitHub Actions Secrets (Recommended)
Open **Settings → Secrets and variables → Actions** in your repository. Supplying your school's configuration via Secrets keeps URLs, support contacts, and brand settings private even on a public fork.

Add any of the individual secrets below (**Option A**), **or** paste an entire `.properties` block into one multiline `BRAND_PROPERTIES` secret (**Option B**):

| Secret Name | Equivalent `school-brand.properties` Key | Required? | Example |
| --- | --- | --- | --- |
| `BRAND_APPLICATION_ID` | `brand.applicationId` | Yes* | `ph.edu.stjude.portal` |
| `BRAND_APP_NAME` | `brand.appName` | Yes* | `St. Jude Portal` |
| `BRAND_LOCKED_SERVER_URL` | `brand.lockedServerUrl` | Yes* | `https://portal.stjude.edu.ph` |
| `BRAND_SHORT_CODE` | `brand.shortCode` | Optional | `SJC` |
| `BRAND_PRIMARY_HEX` | `brand.defaultPrimaryHex` | Optional | `#1B6B4A` |
| `BRAND_SUPPORT_EMAIL` | `brand.supportEmail` | Optional | `registrar@stjude.edu.ph` |
| `BRAND_SUPPORT_PHONE` | `brand.supportPhone` | Optional | `+63284440100` |
| `BRAND_VERSION_CODE` | `brand.versionCode` | Optional | `1` |
| `BRAND_VERSION_NAME` | `brand.versionName` | Optional | `1.0.0` |
| `BRAND_APP_LINK_HOST` | `brand.appLinkHost` | Optional | `portal.stjude.edu.ph` |
| `BRAND_PROPERTIES` | Entire `.properties` payload | Optional | Multiline `key=value` text |

*\*Required either in GitHub Actions Secrets or in [`school-brand.properties`](./school-brand.properties).*

**Configuration Precedence Order (highest to lowest):**
1. Manual `workflow_dispatch` inputs (`version_name`, `version_code`)
2. Individual `BRAND_*` GitHub Actions Secrets
3. Multiline `BRAND_PROPERTIES` GitHub Actions Secret
4. Checked-in [`school-brand.properties`](./school-brand.properties) defaults (can be omitted completely if Secrets supply all keys)

*(Optional fallback)* If you prefer repository-based defaults or only want to store sensitive URLs/contacts as Secrets, keep non-sensitive defaults in [`school-brand.properties`](./school-brand.properties) (including `brand.resOverlayDir=res-overlay` for custom launcher artwork).

### 3. Customize Your App Icon (`res-overlay/`)
Replace the starter adaptive icon files inside [`res-overlay/`](./res-overlay/):
- [`res-overlay/drawable/ic_koakademy_launcher_fg.xml`](./res-overlay/drawable/ic_koakademy_launcher_fg.xml) — Foreground crest inside the 66dp adaptive safe zone
- [`res-overlay/drawable/ic_launcher_bg_terracotta.xml`](./res-overlay/drawable/ic_launcher_bg_terracotta.xml) — Background color (`#1B6B4A` in the starter example)

See [`res-overlay/README.md`](./res-overlay/README.md) for raster PNG icon instructions.

### 4. Add Android Signing Secrets (For Signed Release APK / Play Store AAB)
If you omit these secrets, GitHub Actions still builds unsigned release artifacts for testing. To produce signed Play Store `.aab` and `.apk` binaries:

1. Generate an upload keystore locally (**never commit `.jks` files** — `.gitignore` already blocks them):
   ```bash
   keytool -genkey -v -keystore release.jks -alias campus -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Print your SHA-256 fingerprint and Base64-encode the keystore:
   ```bash
   keytool -list -v -keystore release.jks -alias campus
   base64 -w 0 release.jks   # macOS: base64 -i release.jks
   ```
3. In your GitHub repo open **Settings → Secrets and variables → Actions** and add:
   - `ANDROID_KEYSTORE_BASE64` — base64 string of `release.jks`
   - `ANDROID_KEYSTORE_PASSWORD` — keystore password
   - `ANDROID_KEY_ALIAS` — e.g. `campus`
   - `ANDROID_KEY_PASSWORD` — key password

### 5. Enable Verified App Links & Google Passkeys on Your KoAkademy Server
In your KoAkademy Laravel server `.env`, add your white-label package ID and SHA-256 fingerprint from Step 4:
```dotenv
MOBILE_WHITE_LABEL_PACKAGE=ph.edu.stjude.portal
MOBILE_WHITE_LABEL_SHA256=AA:BB:CC:...
```
KoAkademy automatically publishes `GET /.well-known/assetlinks.json` and `GET /mobile/connect` so HTTPS App Links and WebAuthn Passkeys verify natively.

---

## Building & Releasing

- **Automatic Upstream Sync (Zero-Config):** Every 6 hours, [`.github/workflows/release.yml`](./.github/workflows/release.yml) checks `koamishin/koakademy-mobile` for a newer release (for example `v0.1`). Whenever a new upstream release appears that your repository has not built yet, GitHub Actions automatically builds your branded `.apk` + `.aab` (deriving monotonic `versionCode` from semver, e.g. `v0.1` → `100`) and publishes a matching GitHub Release.
  - **Template vs. Fork note:** Repositories created via **Use this template** run scheduled workflows automatically. If you used **Fork**, open your fork's **Actions** tab once and click **Enable workflows** so the 6-hour sync schedule is active.
  - **Instant webhook trigger:** The workflow also listens for `repository_dispatch` events of type `upstream-release` if you want instant push notifications instead of waiting for the 6-hour check.
- **Manual Build (APK + AAB):** Go to **Actions → Release School Branded App → Run workflow** (`upstream_ref` defaults to `latest`, or pick `main` / a specific tag; enable `publish_release` if you also want it published as a GitHub Release).
- **Tagged GitHub Release:** Push your own tag (e.g. `git tag v0.1 && git push origin v0.1`) to immediately build against that upstream tag (or latest release) and publish a GitHub Release with both binaries attached.

## Updating Upstream KoAkademy Mobile
Updates flow automatically from **[koamishin/koakademy-mobile](https://github.com/koamishin/koakademy-mobile)** releases into your repository with **zero forks and zero merge conflicts** — no manual workflow edits required.
