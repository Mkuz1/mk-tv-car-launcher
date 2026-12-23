# MK TV & Car Launcher (MK Launcher): project status

_Source of truth for this app's claude.ai chat. As of 2026-12-20._

Big-tile TV home screen and Islamic dashboard screensaver for Google TV / Android TV, a touch home screen with azkar and prayer times for Android car head units, and a phone launcher with swipeable pages, widgets and folders.

## Current state

| | |
|---|---|
| Version | **2.10.8** (car/TV app, `app/AndroidManifest.xml`); phone launcher 1.9.x; MK Car Helper **1.5.2** |
| Platforms | Google TV / Android TV 9+, Android car head units 8+, Android phones 8+ |
| Downloads | GitHub releases in this repo (`v2.9.7`, 2026-11-11): TV, car and phone APKs + Play bundles zip |
| Website | **https://mklnchr.pages.dev** (`site/`, auto-deploys via `pages.yml` to Pages project `mklnchr`) |
| App Store / Play | Not live |

## Rules specific to this app

- `build.yml` runs on every push and publishes a GitHub release when the `versionName` on main has no release yet. For docs-only commits, put `[skip ci]` in the commit message.

## Recent changes

- 2026-12-23: **2.10.8 + MK Car Helper 1.5.2: real classic error shown, more connect tries** (on Mohamad's head unit the classic ELM327 failed and the screen showed "BLE connect timed out": the head unit reports the adapter's type as unknown, so the BLE fallback ran and its error replaced the classic one). BLE fallback now only for DUAL/LE devices, and the classic error is reported in plain words (Arabic in the page). Five classic tries 1.2 s apart (secure, insecure, channel 1, insecure channel 1, secure again). Tip added: some head units hold only one Bluetooth connection (disconnect the phone). Check-engine chip hidden while not connected.
- 2026-12-23: **2.10.7 + MK Car Helper 1.5.1: OBD connection made visible and time-limited** (Mohamad's first real adapter, a classic ELM327 clone "OBDII" 00:10:CC:…, stayed on "Connecting…"). `Obd.connect` now gives each of the 3 RFCOMM tries (secure, insecure, channel 1) a 15 s watchdog that closes the socket (some head-unit stacks never return from `connect()`), and records a connection log (last 14 steps), the step (`stage`: link / adapter / car) and the ATZ reply (`elm`) in the state. Car status shows "Step n of 3", tips for that step (ignition on, other app or phone holding the adapter, head unit's own OBD app, re-pair with 1234/0000) and the log on the Adapter tab. Car launcher manifest unchanged.
- 2026-12-22: **2.10.6: car update downloads the helper too** (Mohamad: "Update" only downloaded the launcher, not MK Car Helper). Cause: on the car each APK was saved separately and the file manager opened after the first one, sending the launcher to the background where its page sleeps (`pauseTimers` in `onStop`), so the next download was never asked for. Now `TV.installUpdate("all")` runs one job in `Updater.saveForManualInstall`: every newer package (helper if installed, then the launcher) is downloaded, checked and saved to Download, then the file manager opens once; the card shows "1 of 2" and says to install the helper first. TV/phone unchanged (installer path). Car launcher manifest unchanged.
- 2026-12-22: **2.10.5: Car status redesigned, problems explained in Arabic and English** (Mohamad asked for a proper OBD interface and Arabic explanations of every error). The panel now has tabs: Overview (health card: good / fix soon / stop safely, with the "can I keep driving" answer; four arc gauges for engine temp, battery, RPM and fuel; a strip of other readings), Issues (every fault code plus warnings from the live readings: overheating, hot oil, not charging, weak battery, low fuel, check-engine light without a code; each with severity, can I keep driving, what it means, common causes, what to do, pending note), Readings (all values) and Adapter (device, connection type, VIN, voice/change/disconnect). New `app/assets/obdinfo.js` holds the driver-level explanations by code group (misfire, coils, lean/rich, catalyst, EVAP, O2, MAF/MAP, coolant sensor, thermostat, throttle, cam/crank timing, knock, fuel pressure, injectors, overheating, fan, oil pressure, voltage, EGR, turbo, speed sensors, idle, brake switch, ECU, gearbox, hybrid, U/C/B families, maker-specific P1/P3), with a generic fallback; `dtc.js` still gives each code's name. Avoids `color-mix` for older WebViews. Car launcher manifest unchanged.
- 2026-12-22: **2.10.4 + MK Car Helper 1.5.0: Bluetooth LE OBD2 adapters** (Mohamad ordered an ELM327 Bluetooth adapter; BLE added just in case). `BleLink.java` wraps a GATT serial pair (FFE0/FFE1, FFF0, 18F0, Vlink/OBDLink services, else any notify+write pair) as streams for `Obd.java`; "Find Bluetooth LE adapter" in Car status scans 12 s (`scanBle`), pick sends `ble:<address>`; a paired adapter whose classic connect fails is tried over BLE. Helper manifest gains `BLUETOOTH_SCAN` (neverForLocation) and `ACCESS_FINE/COARSE_LOCATION` (maxSdk 30, Android requires it for BLE scans); `ObdSetup` asks for them only when searching. `Bridge.obdSupport()` returns 3 for helper ≥1.5. Car launcher manifest unchanged.
- 2026-12-20: **2.10.3**: Mohamad reported the Drive map stuck in one place. Without a Maps key the embedded map (an iframe that cannot be panned) only reloaded after 900 m; now the frames are twice the map size and slide under the car by its offset from the frame centre (zoom-16 Web Mercator, `slideFrames` in `car.js`), with a new frame every 700 m / 20 s. Car manifest unchanged.
- 2026-12-20: **2.10.2** (Mohamad's requests): car **trip computer** (`CarLocation.java` counts trips from GPS fixes: pref `car.trip` for the one in progress, `car.trips` last 200; a trip ends after 5 min standing still) with a Trips tab and a trip chip on the Drive map; car **fuel cost** log (`car.fuel`, `car.currency`; full-to-full cost/km and L/100 km); TV **Ramadan mode** (`DASH.ramadan` in `dash.js`; MK settings `ramadanMode` auto/on/off, `imsakMinutes`; Iftar/suhoor countdown chip on the TV home and screensaver, silent reminders 10 min before Iftar and 15 min before Imsak via `PrayerAlert`; car/phone off). Both launchers now recommend our **Mushaf** (`com.mushaf.myapp`) and **Islamic Azkar** (`com.koussa.islamicazkar`) on Google Play and link **www.koussa.net** (car: MK settings → About; TV: last rows of MK settings); new bridge calls `hasApp`, `openStore`. Car manifest unchanged.

- 2026-12-20: **2.10.1** (Mohamad's requests): registration renamed **Mulkiah**; next service by **km** (OBD odometer, else a typed reading plus GPS-counted km in `CarLocation.java`, pref `car.gpsKm`); TV keeps the nature backgrounds as default, with a Screensaver pictures setting (nature / heritage / both / own photos); heritage art moved to `app/assets/heritage.js` for the art wall and the screensaver.

- 2026-12-20: **2.10.0: TV features** (`app/assets/tvextras.js`): art wall (drawn heritage art, nature scenes, own photos), tasbih counter, TV MK settings (12/24 h, Hijri ±1, occasions countdown, family message, optional prayer-time screen `PrayerScreen.java` with a synthesized chime; TV manifest gains `SYSTEM_ALERT_WINDOW`, the `PrayerScreen` activity and the `PrayerAlert` receiver). Occasions countdown also on the car (`dash.js`). Short install links `mklnchr.pages.dev/tv|car|phone|helper` (`site/_redirects`), backed by unversioned APK copies now attached to every release (`build.yml`). This completes the 11 features from the competitor review.

- 2026-12-20: **Car 2.9.9: MK settings panel** (sidebar/Control Center Settings → MK settings): speed warning (beep + spoken speed from the launcher's GPS listener in `CarLocation.java`, works with other apps in front), car papers reminders (registration, insurance, inspection, service), unlimited saved places with Google Maps or Waze (Drive screen → Places), and lock-while-driving (default on, >10 km/h). Features 2–5 of the 11; car APK manifest unchanged.

- 2026-12-20: **Car 2.9.8 + MK Car Helper 1.4.0: Car status (OBD2).** With an ELM327 Bluetooth adapter: live speed, RPM, engine/oil temperature, battery, fuel and more; fault codes every 30 s with Arabic/English explanations (`app/assets/dtc.js`); check-engine light; clear codes (stopped, two taps); spoken alerts for overheating, battery/charging, low fuel and new codes; a chip on the Drive map. Bluetooth lives in the helper (`Obd.java`, `ObdSetup.java`), so the car APK's manifest stays as head units accept it. First of 11 features planned from a competitor review (next: speed-limit warning, car paperwork reminders, drive lock, more saved places, TV art wall, prayer-time screen, azkar counter, occasions countdown, Hijri ±1 / 12-24 h / tomorrow's high, `mklnchr.pages.dev/tv` short link).

- 2026-12-18: **Build files (GitHub Actions artifacts) now expire sooner** so the account's artifact storage stops filling up (it blocked MK Draw and MK Board builds on 18 Dec): 3 days for builds and screenshots, 7 days for store files (Play bundle, Microsoft Store package). Releases are unaffected; download a store file within 7 days of its run. Old artifacts were deleted by hand the same day.
- 2026-12-18: The design is now called **MK Glass** (its old name was another company's design term) in all text, site, store copy and comments (Mohamad's choice). Code identifiers unchanged; no change to how the app looks or works.
- 2026-12-18: Removed comparisons to other companies' products from the README, site, store text and code comments. Features are described in our own words; nothing in the app changed.
- 2026-12-18: **Website SEO** (mklnchr.pages.dev): description 156 chars; FAQ structured data rebuilt from the 8 visible questions (had 4); sitemap date.
- 2026-12-13: New workflow `keep-latest-build.yml`: after each build it deletes older copies of the build files (GitHub Actions artifacts) and keeps only the newest of each, so the account's artifact storage quota doesn't fill up again (it was full on 2026-12-13 and blocked uploads; 803 old artifacts, about 22 GB, were deleted across all repos). Also runs weekly and by hand. GitHub releases are not affected.
- 2026-12-07: **Follow MK Apps** row on the website: icon buttons for the official MK Apps Instagram, Facebook, Threads and TikTok (the accounts connected in MK Publish), under the "More free apps by MK" box; the same links added as `sameAs` on the MK Apps organization in the JSON-LD.
- 2026-11-27: **Website security headers** (MK Apps security review): CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy and Permissions-Policy for every page, in `site/_headers`. The CSP lists exactly the hosts the site uses (Google Fonts, GitHub API, Cloudflare Web Analytics); if you add a new script, font, embed or API host, add it to the CSP or it will be blocked.
- 2026-11-26: Website added (real screenshots, live download links); auto-deploy (PR #1); koussa.net invite (PR #2); SEO with the real app icon as favicon (PR #3). Listed on koussa.net as one of the two new apps.
- 2026-11-11: Car 2.9.7 keeps split screen together.

## Open items

- Trip computer, fuel log and Ramadan reminders not yet tried on the real head unit / TV.
- Car status not yet tried on a real car and adapter (classic or BLE).
- TV prayer-time screen over other apps needs "Display over other apps" allowed on the TV; not yet tried on a real Google TV.
- Short links work from the first release with unversioned assets (2.10.0) on.
- Split fix (2.9.7) not yet confirmed on the head unit.

## Rules for every MK app (decided in the MK APPS project)

- **This file is the hand-off to the app's own Claude chat.** That chat reads it from GitHub through Project knowledge. Every change to this app (code, release, store, website, decision) must also update this file in the same PR or commit.
- **Nothing local-only.** Every asset, store file and site file lives in the app's GitHub repo. Signing keys and passwords are the only exception and are never committed (they stay in `~/keys` on the Mac).
- **Websites deploy themselves** to Cloudflare Pages from GitHub Actions on push (secrets `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` are set on the repo). No manual or terminal deploys.
- **Every app site invites visitors to https://www.koussa.net** (the MK Apps showcase, source in `Mkuz1/MK-APPS`, served by Cloudflare project `mkuzapps`). Keep that card when editing the site, and update the app's row in `MK-APPS/build.py` when platforms, versions or store links change.
- **SEO and share previews (done 2026-11-26):** keep the OG + Twitter tags with an absolute 1200x630 image under 300 KB, canonical, favicon.ico + 192/512 icons + 180 px touch icon, web manifest, robots.txt, sitemap.xml and SoftwareApplication JSON-LD. When replacing a share image, give it a new file name so WhatsApp refreshes its cache.
- **Store badges only for what is really live.** Re-check the App Store / Play page before adding a badge.
- **Mohamad merges pull requests himself** (Claude Code's auto mode on the Mac blocks `gh pr merge`).

---
_Last updated 2026-12-20. Update this file with every change to the app._
