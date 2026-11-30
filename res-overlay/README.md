# Custom Launcher Icon Overlay (`res-overlay/`)

Any Android resource placed inside `res-overlay/` overrides the default launcher assets in `koamishin/koakademy-mobile` during CI builds without modifying upstream files.

## Files Included
- `drawable/ic_koakademy_launcher_fg.xml` — Vector foreground crest centered inside Android's 66dp adaptive icon safe zone (108×108dp viewport). Also used for the monochrome themed icon on Android 13+.
- `drawable/ic_launcher_bg_terracotta.xml` — Default adaptive icon background vector (`#1B6B4A` emerald in the starter example). Replace `#1B6B4A` with your institution's `brand.defaultPrimaryHex` color.

## Using a PNG Logo Instead of Vector XML
If you prefer raster PNG adaptive icons generated from Android Studio's **Image Asset Studio**:
1. Remove `drawable/ic_koakademy_launcher_fg.xml` and `drawable/ic_launcher_bg_terracotta.xml`, OR keep `ic_launcher_bg_terracotta.xml` for background color and replace `mipmap-anydpi-v26/ic_launcher.xml` + `mipmap-hdpi..xxxhdpi/ic_launcher.png`.
2. Verify all XML files parse cleanly — pull requests and pushes automatically run `.github/workflows/validate-brand.yml`.
