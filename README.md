# MK TV & Car Launcher

A big-tile TV home screen and Islamic dashboard screensaver (with the M&D logo) for Google TV / Android TV, and a smooth touch home screen with azkar and Sharjah prayer times for Android car head units, in an MK Glass look.

Two APKs are built from the same code:

| APK | For | Home screen |
|---|---|---|
| `mk-tv-launcher.apk` | Google TV / Android TV 9+ | Big glass tiles, remote control |
| `mk-car-launcher.apk` | Android car head units 8+ (made for 12" screens, e.g. 1920×720) | Azkar, Sharjah prayer times, app drawer; touch first |
| `mk-phone-launcher.apk` | Android phones 8+, foldables too | Swipeable pages, widgets and drag and drop |

![Home screen](docs/home.jpg)

| Screensaver | Prayer alert |
|---|---|
| ![Screensaver](docs/screensaver.jpg) | ![Prayer alert](docs/prayer-alert.jpg) |
| **Folder** | **Night mode, Friday reminder** |
| ![Folder](docs/folder.jpg) | ![Night mode](docs/night-mode.jpg) |

## Features

**Home screen**
- Big-tile layout: apps five to a row, a soft glow in the selected app's brand colour, glass capsule with Wi-Fi and Settings.
- **Glance panel** above the apps: a large clock, Gregorian and Hijri date, the next prayer with a countdown and all five times, and today's weather; the Al-Kahf and white days reminders show there too. It slides away when you scroll down to more apps.
- **Hold OK** on an app (or press Play/Pause) for a small glass menu: **Move**, **Add to Folder**, **Hide**, **Delete** (apps you installed).
- **Folders**: glass tiles previewing up to nine apps, named automatically (Entertainment, Games, Sony…), with Rename, Move and Remove Folder.
- Smooth on TV hardware: every tile is GPU-composited and only transform/opacity animate.

**Screensaver**
- Clock, Gregorian and Hijri date, weather now and for 4 days (Open-Meteo, no API key).
- **Finds where the TV is by itself**: time and dates follow the TV's time zone, the city comes from its internet connection (TVs have no GPS), and prayer times use the official method for that country (UAE Awqaf, Umm al-Qura, Egyptian, Karachi/Hanafi, Diyanet, JAKIM, ISNA, and more). You can fix the place and method yourself instead.
- Prayer times are calculated on the TV and keep working offline.
- **Silent prayer alert**: "Asr in 10 minutes", then "It's time for Asr" in Arabic and English. No sound.
- Azkar by time of day: morning (4 AM–12 PM), general (12–5 PM), evening (5 PM–4 AM), from Hisn al-Muslim.
- **Night mode** dims everything between Isha and Fajr.
- **Friday** Surat Al-Kahf reminder (Thursday Maghrib to Friday Maghrib) and **white days** fasting reminder (Hijri 12–15).
- Optional two-city world clock and your own logo text at the top.
- Backgrounds: your **shared Google Photos albums** (new photos appear by themselves) mixed with 10 bundled nature scenes.

## Updates

From 2.9.0 (phone 1.9.0) every app updates itself: once a day it looks for a newer release and shows an MK Glass card (**Update** / **Later**); you can also check yourself (car: Control Center → **Updates**; phone: Edit → Customize → **Updates**). Update downloads the right APK for the device, checks it against the release's checksum, and opens Android's install screen; the first time, Android asks to allow the app to install updates. On the car the launcher doesn't ask for that permission (some head units then refuse to install it at all: "There was a problem parsing the package"), so Update saves the checked APK in **Download** and opens your file manager (ES Explorer) to install it, as you installed the app. On the car it updates MK Car Helper too, first. Install the APK files (`.apk`), not the Google Play bundles: those are only in `google-play-bundles-….zip` and a device can't install them ("There was a problem parsing the package").

## Car head unit (`mk-car-launcher.apk`)

A smooth, touch-first home screen for the car (made for 12" screens such as 1920×720), in MK Glass. Previews with placeholder app icons:

![Car home](docs/car-home.jpg)
![App drawer](docs/car-drawer.jpg)
![Options menu](docs/car-menu.jpg)

- **Home**: the time (and M&D logo, Gregorian and Hijri dates, Friday / white days reminders), an **azkar widget** (morning, general or evening azkar by the time of day; tap for the next one) and **prayer times for where the car is** (from its GPS, with the official method of that country), next prayer highlighted.
- **Silent prayer banner**: 10 minutes before each prayer a soft glass banner ("Asr in 10 minutes"), then "It's time for Asr" in gold, in Arabic and English. No sound, no vibration. When another app is in front (navigation, music), the same words come as a silent notification banner that goes away by itself.
- **Day / Eye comfort / Night** buttons (top of the time card). **Night mode comes on by itself at Maghrib** and day mode at sunrise; tap ☀ to go back to day whenever you like (your choice holds until the next sunrise or Maghrib). The modes lower the screen brightness while the home screen is shown and lay a warm tint over it; other apps keep the system brightness.
- **MK map** (car 2.12.0; full screen, saved buttons and traffic 2.13.0): the Drive screen's own map (OpenStreetMap): search, nearest mosque and petrol, navigation with turns on screen (no voice), and areas to download in MK settings → Map for map, search and routes without internet. Live traffic with your own free TomTom key. The Google map described below can be chosen in the same place.
- **Drive screen** (swipe left from Home): a big **Google map** around the car (about 60% of the screen) with your speed, a recenter button and one-tap **Google Maps**, **Home**, **Work**, **Mosque** and **Petrol**; and **Now Playing** for whatever plays in any app (YouTube, YouTube Music, Spotify, Anghami, radio…): cover, title, artist, progress (tap to seek), previous / play-pause / next, and shortcuts to your media apps. Swipe right, tap the dots or press Home to go back. The map needs the car online (e.g. your phone's hotspot); at night it is darkened. The buttons work right away (media keys); to see the song and cover, install the helper (1.1 or later, below) and allow **MK Car Helper** in *Notification access* (Now Playing → **Allow**).
- **Live map with traffic and navigation** (optional, needs your own Google Maps API key): on Google Cloud (console.cloud.google.com) enable *Maps JavaScript API* and *Directions API*, create an API key (billing must be on; a car's use fits in Google's free monthly allowance), then on the car open Control Center → **File Transfer**, scan the code with your phone and paste the key under **Car settings**. The Drive map then becomes Google's live satellite map with the **traffic layer**, following the car smoothly and turned to your direction, and **Home** / **Work** navigate **in the widget** (route, next turn, distance, arrival time, rerouting; Google Maps button for voice guidance). Set Home and Work once by holding them (Google doesn't share the places saved in your account with other apps). Without a key the map is Google's simple embedded map.
- **Control Center** (the sliders button in the sidebar, the little bar at the top, or swipe down from the top of the home screen), in MK Glass with big buttons: your **notifications** (tap to open, ✕ to dismiss, **Clear**), **Wi-Fi** and **Bluetooth** on/off, **Cast**, **Split**, Now Playing, tall **brightness** and **volume** sliders, day / eye comfort / night, and **Settings**. Push it up, tap outside or press Home to close. Notifications need helper 1.2+ with *Notification access* (the same switch as Now Playing). Brightness for all apps needs *Modify system settings* for the launcher (it asks the first time); until then it dims the home screen only. Android's own pull-down shade belongs to the system and can't be restyled by a launcher, but with helper 1.3+ (MK Split Screen on in Accessibility) pulling it down over the home screen closes it at once and opens the Control Center instead; inside other apps it stays Android's. **Android panel** in the Control Center opens Android's own when you need it.
- **File Transfer** (Control Center → **File Transfer**): browse the car's storage (and USB sticks / SD cards) from your phone's browser and **upload files into any folder**, download, make folders, rename and delete. Connect your phone to the same Wi-Fi as the car (your iPhone's hotspot works) and scan the QR code with the camera; or tap **Create car Wi-Fi** and scan the Wi-Fi code first (that Wi-Fi has no internet, and the car may leave your hotspot while it's on). It runs only while on (**Stop sharing**), each start has a new key in the QR code, and only the storage folders can be reached. The first time, allow storage access on the car screen.
- **Cast** (sidebar button and Now Playing): opens the AirPlay / Google Cast receiver app on the head unit (AirScreen, ZLink, Autokit, EasyConnection…). Apple and Google don't let an app like this one receive AirPlay or Google Cast by itself, so with no receiver installed it offers **AirScreen** (AirPlay, Google Cast, Miracast, DLNA) from the Play Store.
- **Split screen**: the **Split** button in the sidebar opens two apps side by side (for example Google Maps + YouTube). Tap **New Pair**, pick the two apps (1 on the left, 2 on the right), then **Open Side by Side**; the pair is saved in the Split menu for next time (up to 6 pairs; **Remove a Pair** deletes one). The launcher first tries a direct split, which works on many Android 9 head units. If the apps open one after the other instead of side by side, install the small optional helper **`mk-split-helper.apk`** (same Releases page) and switch it on once: Split → **Turn On Split Helper** → *MK Split Screen* → On (Settings → Accessibility). It only presses the system's split-screen action and reads nothing on the screen. It is a separate app because some head units refuse to install apps that include an accessibility service; if yours refuses the helper, the launcher still works. With the helper on, pressing **Home** while two apps are side by side closes the split and shows the home screen full screen (otherwise Android 9 keeps a strip of the first app at the side). Helper 1.1 (now called *MK Car Helper*) does this by seeing the split-screen divider itself, which works even when the home screen can't tell it is beside a docked app; it also provides Now Playing.
- **Favorite places** (on the Drive screen's map; the gold compass button by the clock opens the Qibla), opened in **Google Maps** only: **Home** and **Work** go to the places saved as Home and Work in your Google Maps (sign in to Google Maps on the head unit with your account; hold either to use another place instead), **Mosque** and **Petrol** (the nearest ones around the car).
- **Qibla** button: a compass with the Kaaba marked that turns with the car (from the head unit's compass, or the GPS direction once the car is moving), e.g. "Qibla 40° to your right", plus the distance to Makkah. Standing still without a compass it shows the direction from north.
- **Travel dua** (دعاء السفر): when a trip starts — a navigation app opened from the home screen, sidebar, drawer or favorites — the azkar card shows the travel dua in Arabic for 15 minutes (tap it to go back to the azkar), and a silent banner shows it over the map. At most once an hour.
- **Arabic interface**: the ع / EN button on the time card switches everything (menus, dates, prayer times, banners) to Arabic, with the layout mirrored.
- **Sidebar**: time, **Wi-Fi**, up to 4 apps **you choose**, **Settings**, and the **App Drawer** button. Hold an app in the drawer → **Add to Sidebar** (or **Remove from Sidebar**); hold an app in the sidebar → **Move Up / Move Down / Remove from Sidebar**.
- **App Drawer**: every app in pages, **swipe** sideways. Like the TV home, **hold** an app for the glass menu: **Move**, **Add to Folder**, **Hide**, **Delete**; the app being moved jiggles: drag it (hold it at the screen edge to change page) or tap where it should go, then **Done**. Folders open as a glass platter; hold a folder to **Rename**, **Move** or **Remove Folder**.
- **No screensaver** in the car version.
- **Smooth on head units**: the MK Glass wallpaper is pre-blurred, so nothing is blurred while you swipe; only transform and opacity animate; the app list is re-read only when an app is installed or removed; the page ignores the system font size.
- Adapts to 1920×720, 1280×720, 1024×600 and portrait screens. Steering-wheel / rotary buttons that send arrow and OK keys work too (hold OK for the menu).
- On first start the app asks for **location** permission (allow it, for prayer times that follow the car). Without GPS, or until the first fix, it uses Sharjah (UAE Awqaf). To fix a place instead, set `latitude`, `longitude`, `city` (and `prayer`) in settings.

**Install**: copy `mk-car-launcher.apk` to a USB stick, open it with the head unit's file manager and allow installing from that source. If it says *"There was a problem parsing the package"*:
1. Check the file is complete (about 4.9 MB; a half-finished download won't open).
2. Allow installing for the app you open it with: Settings → Apps → (your file manager or browser) → *Install unknown apps* → Allow. On Android 8 and later, a file manager without this permission gets exactly this error.
3. Copy the APK from the USB stick to the head unit's internal storage and open it from there, or open it with another file manager (*Files by Google*, *X-plore*); or download it straight on the head unit with Chrome from the Releases page and open it from Chrome's downloads. Then press **Home** and choose *MK TV & Car Launcher* → **Always** (or Settings → Apps → Default apps → Home app). If the head unit has adb over Wi-Fi, the `tv.sh` install and settings commands work with `CAR=1` in front, e.g. `CAR=1 ./tv.sh install`, `CAR=1 ./tv.sh settings settings.json`.

## Phone (`mk-phone-launcher.apk`)

The matching home screen for your phone, in the same MK Glass look, with swipeable pages, a dock and folders:

| Folded | Unfolded | Widgets | App Library |
|---|---|---|---|
| ![Phone](docs/phone-home.jpg) | ![Unfolded](docs/phone-unfolded.jpg) | ![Widgets](docs/phone-widgets.jpg) | ![App Library](docs/phone-library.jpg) |

- **Home pages** you swipe through, with a glass **dock** at the bottom and a **Search** pill above it (the page dots show while you swipe). Every app sits on a page (new ones go to the last page) unless you remove it from the Home Screen. App icons are uniform: round or odd-shaped Android icons are made into full rounded squares.
- **Search**: swipe down on any home page (or tap Search): suggestions, apps as you type, and *Search the web*.
- **App Library** after the last page: boxes for Suggestions, Recently Added and each kind of app (Social, Entertainment, Utilities…); tap a box's small icons to see all of its apps; tap the search field for every app A to Z.
- **Arrange your apps**: hold an app for its menu (*Edit Home Screen*, *Remove from Home Screen*, *Delete App*), or hold and drag to start editing: everything jiggles, the other apps slide out of the way as you move, hold at the screen edge to change page (past the last page makes a new one), drag into or out of the dock. Hold an app over another app's icon to make a **folder** with both (over a folder's icon to add it in; apps only slide aside when you're between icons); in a folder, drag to reorder or out of the glass to take it out; a new folder opens straight away with its name ready to type, and in edit mode you tap any folder's name to rename it. Drag apps from the App Library onto a page. Tap **Done** (or an empty spot) to finish; empty pages go away.
- **Widgets**: in edit mode tap **Edit → Add Widget** for the gallery: **Clock & Date** (with the Hijri date and next prayer), **Prayer Times** (next prayer, or the full list), **Azkar** (tap for the next), **Qibla** (turns with the phone; tap for the full compass), **Places** (Home and Work from your Google Maps, nearest mosque and petrol), **Weather**; in small, medium, large or wide sizes. **Islamic** widgets, all MK Glass: the **M&D logo** (with the Hijri date; on the first page by default), **Hijri Calendar** (days to Ramadan, Eid, Arafah, Ashura), **Next Prayer** ring countdown, **Tasbih** (tap to count 33 / 33 / 34, with a daily total; hold for *Reset Counter*), **Verse of the Day** (tap for another), **Names of Allah** (one of the 99 each day, with its meaning), **Sunnah Reminders** (Monday/Thursday and White Days fasts, Friday Al-Kahf, Duha, the last third of the night, Dhul-Hijjah, Shawwal). Also **Dua of the Day**, **Hadith of the Day** (with sources), **Prayer Tracker** (tick off the five prayers, with a streak), **Quran Khatma** (+1 page / +1 juz towards 604 pages), **Iftar & Suhoor** countdown and **Moon Phase**.
- **Phone and other second icons**: apps that put two icons on the home screen from one package (Phone and Contacts on many phones) show both.
- **Arrange apps** (Edit → Customize): sort your pages A–Z, by most used or newest (Undo puts them back). **New apps** go into their A–Z place, or the last page if you prefer.
- **Your layout is kept**: updates keep your pages, folders and dock. A copy is also saved automatically to *Downloads › MK Launcher*; after a fresh install the launcher offers to restore it (also **Customize → Layout backup → Restore**).
- **Resize widgets**: in edit mode tap the corner handle of a widget for its next size, or hold it and pick Small / Medium / Large / Wide.
- **Place things anywhere**: drop an app or widget on an empty part of a page and it stays exactly there (nothing gets packed to the top). Drag widgets to the screen edge to move them to another page.
- **Other apps' widgets**: **Edit → Add App Widget** lists every widget on the phone (Gmail, Calendar, Spotify, weather...) with its preview. Android asks once to allow MK Launcher to add widgets, then the widget's own setup if it has one. They work live on the page, can be resized and moved, and a hold on one opens its menu. Drag them around like apps; the minus badge removes one.
- **Foldables**: the grid follows the screen as you fold, unfold or turn it: 4 columns on a phone or the folded screen, 6–8 unfolded, without reloading; apps that no longer fit move to the next page. Upright on phone-sized screens, any way round on big ones.
- **Prayer**: times for where you are (GPS), a soft silent banner before and at each prayer (also over other apps), Arabic or English (**Edit → Customize** in edit mode).
- **Smooth**: the MK Glass wallpaper is pre-blurred so nothing is blurred live; tiles move with transform only; finger movement is applied once per frame.

Honor, Huawei, Xiaomi and some other brands: with **gesture navigation** the Home animation is drawn by the phone's own launcher, so it shows for a moment before MK Launcher (a limit of those systems for every third-party launcher). Choose **three-button navigation** (Settings → System → System navigation) to go straight to MK Launcher, and in battery / app launch settings set MK Launcher to **manage manually** with background activity allowed, so the system doesn't stop it.

Install: open `mk-phone-launcher.apk` on the phone (allow installing from your browser or file manager) and open it: it asks to be your **Home app** (Android's own dialog, or the Home app settings if the phone has stopped showing it). *Not now* asks again a day later; it's also in **Edit → Customize → Home app**. It's a separate app from the car one, with its own layout. App widgets of other apps (e.g. Gmail's) aren't supported; the widgets are the launcher's own.

## What you need

- A Google TV or Android TV running Android 9 or newer.
- A Mac or Linux computer on the same network (for `adb`, used to install and to make it the Home screen).

## Install

1. **Get the tools** (adb, and JDK + Android SDK if you build yourself):
   ```bash
   tools/setup-sdk.sh
   ```
2. **Turn on debugging on the TV**: Settings → System → About → press OK on *Android TV OS build* 7 times. Then Settings → System → Developer options → **USB debugging** on. Note the TV's IP address (Settings → Network).
3. **Connect** and accept the prompt on the TV (tick *Always allow*):
   ```bash
   ./tv.sh connect 192.168.1.50
   ```
   If your TV shows *Wireless debugging* with a pairing code instead: `./tv.sh pair <tv-ip> <port> <code>`, then `./tv.sh connect <tv-ip> <port>`.
4. **Install** the APK from the Releases page (or build it, see below):
   ```bash
   ./tv.sh install mk-tv-launcher.apk
   ./tv.sh set-home
   ./tv.sh screensaver on
   ./tv.sh delay 2
   ```
5. **Optional, make it yours**: location and prayer method are detected automatically. To add a logo or world clocks, or to fix the place and method, copy `settings.example.json` to `settings.json`, edit it, then:
   ```bash
   ./tv.sh settings settings.json
   ```

## Your photos in the screensaver

In Google Photos, open an album → **Share** → **Create link**, then:

```bash
./tv.sh albums add https://photos.app.goo.gl/XXXXXXXX
```

The TV re-reads the albums every 6 hours. `./tv.sh albums list | remove <link> | clear` manage them. Set `"mixScenes": false` to show only your photos.

> Google stopped letting apps read albums through its API in March 2025, so this reads the album's public share page. It works today, but Google could change that page.

Prefer local files? `./tv.sh photos <folder>` pushes a folder of images instead.

## Settings

All keys are optional; anything left out uses the default in [`app/assets/config.js`](app/assets/config.js).

| Key | What it does |
|---|---|
| `latitude`, `longitude`, `city` | Fix the place instead of detecting it (detection is the default) |
| `timezone` | IANA zone; default `"auto"` uses the TV's own time-zone setting |
| `prayer` | Fix the method instead of the country's official one. A `prayer` block replaces the detected method entirely |
| `prayer.fajrAngle`, `prayer.ishaAngle` | Twilight angles (e.g. 18.2/18.2 UAE, 18/17 MWL, 19.5/17.5 Egypt) |
| `prayer.ishaMinutes` | Isha a fixed time after Maghrib (Umm al-Qura: 90) |
| `prayer.asrFactor` | 1 = Shafi'i/Maliki/Hanbali, 2 = Hanafi |
| `prayer.offsets` | Minutes added per prayer, to match your local authority |
| `logoText` | Text at the top of the screensaver, the TV home screen and the car home (default `"M&D"`); `&` is drawn in gold; `""` hides it |
| `worldClocks` | List of `{ "city", "zone" }` (IANA time zones) |
| `prayerAlert` | `enabled`, `minutesBefore`, `minutesAfter` (TV screensaver and car banner) |
| `nightAuto`, `nightLevel` | Car only: night mode from Maghrib to sunrise (default on), and how dark (1 eye comfort, 2 night) |
| `nightMode` | `enabled`, `dim` (0–1) |
| `reminders` | `kahf`, `whiteDays` |
| `azkar` | `morningFrom`, `generalFrom`, `eveningFrom` (hours) |
| `homeGlance` | TV home screen: the glance panel above the apps (default `true`; `false` shows the clock in the top capsule instead) |
| `homeOrder`, `homeExclude` | Starting app order, and apps never shown |
| `useAlbums`, `mixScenes`, `photoSeconds`, `albumRefreshHours`, `weatherMinutes` | Screensaver photos and refresh |

## Remote

| Where | Button | Does |
|---|---|---|
| Home | OK / hold OK | Open app or folder / options menu |
| Home | Up from the top row | Wi-Fi and Settings |
| Options menu | Left / Right, OK, Back | Choose, pick, close |
| Move | Arrows, OK | Move the app, done |
| Folder | Back | Close the folder |

## Going back to the stock home screen

```bash
./tv.sh restore
```

Without a computer: Settings → Apps → See all apps → Show system apps → **Google TV Home** → Enable (and **Setup**), then press Home. Remove the app from Settings → Apps → **MK TV & Car Launcher** → Uninstall.

## Build from source

```bash
tools/setup-sdk.sh
./build.sh          # out/mk-tv-launcher.apk and out/mk-car-launcher.apk (or ./build.sh tv / ./build.sh car)
./tv.sh install
```

No Gradle: `build.sh` uses `aapt2`, `javac`, `d8` and `apksigner` directly. With `BUNDLETOOL=path/to/bundletool-all.jar` it also builds each app as an Android App Bundle (`.aab`) for Google Play; every release has them next to the APKs, and [`docs/play-store/car.md`](docs/play-store/car.md) has the car app's Play listing text. The UI is plain HTML/CSS/JS in [`app/assets/`](app/assets) shown in a WebView (`home.html` and `screensaver.html` on TV, `car.html` in the car); the two APKs differ only in their manifest ([`app/AndroidManifest.xml`](app/AndroidManifest.xml), [`car/AndroidManifest.xml`](car/AndroidManifest.xml)), whose `flavor` picks the home screen; [`Bridge.java`](app/src/com/mk/homedash/Bridge.java) is the small Android side (apps, launching, network, location, albums).

Releases are built by GitHub Actions: every push builds both APKs (download them from the run's *Artifacts*); pushing a tag like `v2.0.0`, or a new `versionName` in `app/AndroidManifest.xml` reaching `main`, builds them, signs it with the key kept in the repository's encrypted secrets, and publishes the release. Your own local builds use a key created in `keystore/`, so uninstall a release before installing your own build (or the other way round).

Tested on a Sony BRAVIA 4K VH2 (Google TV, Android 12).

## Credits

See [CREDITS.md](CREDITS.md). MIT licensed, see [LICENSE](LICENSE).
