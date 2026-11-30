# KoAkademy Mobile — White-Label Institution Template

Build and publish your school's **custom-branded Android app** (your own Play Store `applicationId`, launcher icon, app name, color palette, and locked campus server URL) using GitHub Actions — **without ever forking KoAkademy Mobile's Kotlin source code**.

When **[koamishin/koakademy-mobile](https://github.com/koamishin/koakademy-mobile)** releases a new version, bump `upstream_ref` or re-run the workflow and receive every bug fix and new feature with **zero merge conflicts**.

---

## Quick Start (5 Minutes)

### 1. Create Your School's Repository
Click **Use this template → Create a new repository** (or **Fork**) on GitHub to copy these configuration files into your institution's GitHub organization.

### 2. Customize [`school-brand.properties`](./school-brand.properties)
| Property | Description | Example |
| --- | --- | --- |
| `brand.applicationId` | Unique reverse-domain Android package ID | `ph.edu.stjude.portal` |
| `brand.appName` | Permanent app label under the Android home screen icon | `St. Jude Portal` |
| `brand.shortCode` | 1–4 letter monogram fallback | `SJC` |
| `brand.lockedServerUrl` | Locks the build exclusively to your KoAkademy server | `https://portal.stjude.edu.ph` |
| `brand.defaultPrimaryHex` | Default Material 3 seed color (`#RRGGBB`) | `#1B6B4A` |
| `brand.supportEmail` | Registrar / IT support address | `registrar@stjude.edu.ph` |
| `brand.supportPhone` | Registrar / IT support phone | `+63284440100` |
| `brand.versionCode` | Integer Play Store version code (increment every release) | `1` |
| `brand.versionName` | Human-readable version name | `1.0.0` |
| `brand.resOverlayDir` | Folder containing custom launcher icons | `res-overlay` |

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

- **Manual Build (APK + AAB):** Go to **Actions → Release School Branded App → Run workflow**, optionally set `upstream_ref` (e.g. `main` or `v1.4.0`), and download the `koakademy-branded-android` artifact.
- **Tagged GitHub Release:** Bump `brand.versionCode` / `brand.versionName` in `school-brand.properties`, then push a tag:
  ```bash
  git tag v1.0.0 && git push origin v1.0.0
  ```
  GitHub Actions builds the branded APK + AAB and automatically publishes a GitHub Release with both binaries attached.

## Updating Upstream KoAkademy Mobile
Whenever `koamishin/koakademy-mobile` publishes a new version tag (e.g. `v1.5.0`), edit `upstream_ref` in [`.github/workflows/release.yml`](./.github/workflows/release.yml) or specify it in **Run workflow** — zero forks and zero merge conflicts.
