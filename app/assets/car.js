// Car home screen (car/AndroidManifest.xml), touch first, in English or Arabic. Swipe left from Home for
// Drive (a big Google map and Now Playing). Home: time, Wi-Fi, Cast,
// Settings, sidebar apps, an azkar widget (the travel dua when a trip starts), the Qibla compass, and prayer times for where the car is, with day / night modes.
// The App Drawer button opens every app in pages, with the TV home's options menu: Move, Add to
// Folder, Hide, Delete, folders with Rename and Remove.
// Smoothness: nothing is blurred live (the wallpaper is pre-blurred), only transform/opacity animate,
// and the app list is re-read only when an app was installed or removed.
(function () {
  // Android 9 screens whose WebView was never updated (Chrome before 73) don't have this one.
  if (!Object.fromEntries) Object.fromEntries = (l) => { const o = {}; for (const [k, v] of l) o[k] = v; return o; };
  const C = window.CONFIG;
  const D = window.DASH;
  const TV = window.TV || window.MOCK_TV;
  const $ = (id) => document.getElementById(id);
  const LONG_PRESS_MS = 480;
  // Saved through Android preferences (the page's localStorage can lose recent writes).
  const store = {
    get(k, d) { try { const v = JSON.parse(TV.getPref(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { TV.setPref(k, JSON.stringify(v)); } catch (e) {} },
  };
  // After several restarts in a row the launcher comes back without the map and the car readings.
  const SAFE = (() => { try { return !!TV.safeMode(); } catch (e) { return false; } })();
  const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const has = (cls) => document.body.classList.contains(cls);

  /* ---------------- language: English or Arabic ---------------- */
  const STR = {
    en: {
      apps: "Apps", moveHint: "Drag the app, or tap where it should go", done: "Done",
      move: "Move", addFolder: "Add to Folder", addSidebar: "Add to Sidebar", removeSidebar: "Remove from Sidebar",
      hide: "Hide", del: "Delete", showHidden: (n) => `Show ${n} hidden`, rename: "Rename", removeFolder: "Remove Folder",
      moveOut: "Move Out", newFolder: "New Folder", typeName: "Type a Name…", folderName: "Folder name",
      replace: (x) => `Replace ${x}`, moveUp: "Move Up", moveDown: "Move Down", moveLeft: "Move Left", moveRight: "Move Right",
      prayerTimes: (c) => `${c} Prayer Times`, prayerTimesNoCity: "Prayer Times",
      next: (name, mins) => `${name} in ${D.inMinutes(mins)}`,
      home: "Home", work: "Work", mosque: "Mosque", fuel: "Petrol", qibla: "Qibla",
      setHere: "Set to Current Location", typeAddress: "Type an Address", clear: "Clear",
      homeAddress: "Home address", workAddress: "Work address", noMaps: "Google Maps isn't installed",
      noFix: "Waiting for the car's GPS…", saved: (x) => `${x} saved`,
      qiblaTitle: "Qibla Direction", ahead: "Qibla is straight ahead", behind: "Qibla is behind you",
      turnRight: (d) => `Qibla ${d}° to your right`, turnLeft: (d) => `Qibla ${d}° to your left`,
      fromNorth: (d, c) => `Qibla ${d}° from North (${c})`, driveHint: "Drive a little and the compass turns with the car",
      makkah: (km) => `Makkah · ${km} km`,
      day: "Day", comfort: "Eye comfort", night: "Night", nightOn: "Night mode · tap ☀ for day", dayOn: "Day mode",
      travel: "Travel dua", lang: "ع",
      newPair: "New Pair", removePair: "Remove a Pair", pickTitle: "Choose two apps", cancel: "Cancel",
      pickFirst: "First app: on the left", pickSecond: "Second app: on the right", openSplit: "Open Side by Side",
      helperOn: "Turn On Split Helper", helperHint: "Not side by side? Turn on MK Split Screen in Accessibility",
      appMissing: "One of these apps isn't installed",
      helperGet: "Install mk-split-helper.apk from the Releases page, then turn it on here",
      mapsHome: "Use Google Maps Home", mapsWork: "Use Google Maps Work",
      openMaps: "Google Maps", offline: "No internet connection: the map shows when the car is online. Navigation still opens in Google Maps.",
      nothing: "Nothing playing", nowPlaying: "Now Playing",
      needHelper: "To see what's playing, install MK Car Helper (mk-split-helper.apk, version 1.1 or later). The buttons already work.",
      needAccess: "To see what's playing, allow MK Car Helper in Notification access. The buttons already work.", allow: "Allow",
      castTitle: "Cast from your phone",
      castText: "AirPlay and Google Cast need a receiver app on the head unit: Apple and Google don't let apps like this one receive casts by themselves. Install AirScreen (AirPlay, Google Cast, Miracast and DLNA) and the Cast button opens it. Already have one (ZLink, Autokit, EasyConnection…)? It opens that.",
      castGet: "Get AirScreen",
      endNav: "End", setPlaceFirst: (x) => `Hold ${x} to set its address once, then it navigates here`, arrived: "You have arrived",
      routeFail: "Couldn't find a route", keyBad: "The Google Maps key didn't work; the simple map is back",
      notifications: "Notifications", clearAll: "Clear", cast: "Cast", split: "Split", settings: "Settings",
      noNotifs: "No notifications", notifHelper: "To see your notifications here, install MK Car Helper (mk-split-helper.apk, 1.2 or later).",
      notifAccess: "To see your notifications here, allow MK Car Helper in Notification access.", now: "now",
      ago: (m) => (m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`), allowAll: "Brightness for all apps: allow",
      androidPanel: "Android panel", updates: "Updates", files: "File Transfer", xfOn: "On: your phone can open the car's files", xfOff: "Off",
      xfStep1: "Connect your phone to the <b>same Wi-Fi</b> as the car (your iPhone's hotspot works).",
      xfStep1Hot: (s, p) => `Join the car's Wi-Fi <b>${s}</b> (password <b>${p}</b>): scan the first code.`,
      xfStep2: "Scan the code with the <b>camera</b> and open the page.", xfStep3: "Browse the car's folders, <b>Upload here</b>, download, rename or delete.",
      xfNoWifi: "The car isn't on Wi-Fi. Connect it to your phone's hotspot, or create the car's own Wi-Fi.",
      xfStart: "Start", xfStop: "Stop sharing", xfHotOn: "Create car Wi-Fi", xfHotOff: "Stop car Wi-Fi",
      xfHotNote: "The car's own Wi-Fi has no internet; while it's on, the car may leave your hotspot.",
      xfStorage: "Allow storage access on this screen when Android asks, then the files appear.",
      xfReceived: (n, f, s) => `Received ${n} (${s}) in ${f}`, xfDeleted: (n) => `Deleted ${n}`,
      xfJoin: "Car Wi-Fi", xfOpen: "Open files", xfHotFail: "Couldn't create the car's Wi-Fi (turn on Location and try again)",
      places: "Places", mkSettings: "MK settings", androidSettings: "Android settings",
      csSpeed: "Speed warning", csPapers: "Car papers", csPlaces: "Saved places", csDriving: "While driving",
      csTrips: "Trips", csFuel: "Fuel cost", csShare: "Trips on my phone", csAbout: "About",
      cdTitle: "Prayer and travel cards over other apps", cdOn: "On: they appear in the launcher's style, over Maps too", cdOff: "Android shows them its own way. Allow MK Car Helper to display over other apps", cdWait: "Checking…", cdOld: "Needs the newest MK Car Helper", cdAllow: "Allow", cdTry: "Show one now",
      cdTryText: "This is how prayer times and the travel dua appear over other apps.", cdMissed: "A prayer or travel card couldn't appear in the launcher's style. Allow it in MK settings, While driving.",
      shIntro: "See your trips, their routes, fuel and monthly costs from your phone anywhere, even when the car is off.", shHow: ["Choose a password and scan the code with your phone.", "Trips are locked with your password on this screen before they are sent. Without the code and the password nobody can read them, not even us.", "The car sends new trips by itself while it has internet."],
      rmT: "Control from my phone", rmIntro: "On the same phone page: send a destination or a message, see where the car is parked and its health, change places and settings, music and volume. It needs a second password.",
      rmHow: ["Choose a control password that is different from the trips password.", "Destinations always ask you here first. Messages and settings wait until the car stops.", "The doors and the engine can't be controlled."],
      rmOn: "Turn on control", rmPass: "Choose a control password (8 characters or more)", rmShort: "The control password needs 8 characters or more", rmNew: "Change control password", rmOff: "Turn off control", rmLive: (t) => `On. Last contact ${t}`, rmWait: "On. Waiting for the internet",
      rmErr: { same: "Choose a password that is different from the other one.", offline: "No internet now. The car will try again.", setup: "The website's storage isn't switched on yet.", refused: "The website refused. Turn control off and on again.", failed: "Couldn't connect. The car will try again." },
      rmLog: "Commands from your phone", rmNone: "None yet", rmSt: { waiting: "Waiting", done: "Done", no: "Not now", late: "Arrived too late", refused: "Refused" },
      rmK: { dest: "Destination", msg: "Message", media: "Music", volume: "Volume", update: "Update", "set.fav": "Button", "set.favDel": "Button removed", "set.place": "Saved place", "set.placeDel": "Place removed", "set.limit": "Speed warning", "set.price": "Fuel price", "set.paper": "Car papers", "set.service": "Next service", "?": "Unknown command" },
      rmDest: "Destination from your phone", rmGo: "Go", rmNo: "Not now", rmMsg: "Message from your phone", rmOk: "OK", rmSaved: (n) => `${n} changed from your phone`, rmHome: "Go to the home screen to start",
      shOn: "Turn on", shPass: "Choose a password (6 characters or more)", shShort: "The password needs 6 characters or more", shScan: "Scan with your phone, then enter your password", shBusy: "Sending…", shLast: (t) => `Last sent ${t}`, shNever: "Nothing sent yet",
      shNow: "Send now", shNew: "Change password", shStop: "Turn off and delete", shSure: "Tap again to delete the online copy", shGone: "The online copy will be deleted when the car has internet", shForgot: "Forgot the password? Choose a new one here. The code stays the same.",
      shErr: { same: "Choose a password that is different from the control password.", offline: "No internet now. It will be sent later.", setup: "The website's storage isn't switched on yet.", refused: "The website refused the update. Turn this off and on again.", failed: "Couldn't send. The car will try again." },
      shRoutes: "Keep each trip's route", shRoutesHint: "The way of every trip, drawn on a map. Kept for 13 months, on this screen and in your locked online copy.",
      safeMode: "Safe mode: the launcher had several errors, so the map and car readings are off for 2 minutes. The reason is in MK settings, About.",
      abKill: "Something on this screen keeps closing the launcher or MK Car Helper. In the screen's own settings, look for background apps, auto clean or memory clean, and allow both apps.",
      abErr: "Launcher report", abErrHelper: "MK Car Helper report", abErrHint: "Kept on this screen only. Take a photo of it to get help.",
      trNow: "This trip", trNone: "No trips yet. They're counted from the GPS as you drive: a trip ends after the car stands still for 5 minutes.",
      trToday: "Today", trMonth: "This month", trLast: "Recent trips", trClear: "Clear history", trCleared: "Trip history cleared",
      trAvg: "avg", trMax: "max", trTrips: (n) => (n === 1 ? "1 trip" : `${n} trips`), trCost: (c) => `about ${c}`,
      trHint: "Trip distances come from the GPS, so they can differ a little from the car's trip meter. Costs use your fuel log.",
      fuAdd: "Add fill-up", fuPaid: (c) => `Amount paid (${c})`, fuLitres: "Litres (optional: worked out from the month's price)", fuNone: "No fill-ups yet. Add one each time you fill the tank to see your consumption and cost per km.",
      fuUse: "Consumption", fuPerKm: "Cost per km", fuNeed: "Needs two full fill-ups with the odometer set, or the OBD adapter",
      fuType: "Fuel", fuTypes: { 98: "98", 95: "95", 91: "91", diesel: "Diesel" }, fuCost: "Fuel cost", fuDriven: "Driven", fuPrice: (m) => `Price per litre, ${m}`, fuSet: "Set price", fuChange: "Change price", fuNoPrice: "No price set", fuNoLitres: "Fuel used isn't known yet",
      fuAsk: (t, c, m) => `Price of a litre of ${t} in ${m} (${c})`, fuFills: "average of your fill-ups", fuPaidAll: (v) => `Paid at the pump: ${v}`, fuMonths: "Month by month", fuLog: "Fill-ups", fuAbout: "about", fuNow: (m) => `${m} has started. Set its petrol price in MK settings, Fuel cost.`,
      fuRule: "Each month is worked out only from its own price: the litres used on that month's trips, times that month's price.",
      fuDel: "Delete", fuCurrency: "Currency", fuHint: "Fill the tank to full each time for accurate figures. The km come from the odometer in Car papers (or the OBD adapter).",
      fuOdo: (n) => `at ${n} km`, fuL: (n) => `${n} L`,
      abTitle: "MK Launcher", abBy: "Made by Koussa", abMore: "More apps from us", abMoreSub: "Free on Google Play. If you like this launcher, you'll like these too.",
      abMushaf: "Mushaf", abMushafSub: "The Madinah Mushaf (Hafs, 604 pages) with reciters and bookmarks", abAzkar: "Islamic Azkar", abAzkarSub: "Hisn al-Muslim azkar, prayer times and home-screen widgets",
      abGet: "Get it on Google Play", abOpen: "Open", abSite: "All our apps: koussa.net", abShare: "Please download and share our apps; it helps us keep making them free.",
      spOff: "Off", spHint: "A beep (and the speed, spoken) when the car goes faster than this, even with Maps or another app in front. It uses the GPS speed.",
      spCustom: "Other…", spCustomPrompt: "Speed warning (km/h)", spVoice: "Say the speed", spOn: (n) => `Warning above ${n} km/h`,
      ppReg: "Mulkiah (registration)", ppIns: "Insurance", ppInsp: "Inspection", ppService: "Next service",
      svAt: "Next service at", svOdo: "Odometer now", svSet: "Set", svAtPrompt: "Next service at (km)", svOdoPrompt: "Odometer now (km, as on the dashboard)",
      svLeft: (n) => `${n} km left`, svOver: (n) => `Overdue by ${n} km`, svFromCar: "Read from the car (OBD)", svFromGps: "Your reading plus the distance counted by GPS",
      svNeedOdo: "Set the odometer once so the launcher can count the km", svDue: (n) => `Service due in ${n} km`, svDueOver: (n) => (n === "0" ? "Service is due now" : `Service is overdue by ${n} km`),
      ppHint: "Set the expiry dates. The launcher reminds you 30, 14, 7, 3 and 1 days before, and every day after a date has passed. The service reminder counts kilometres: at 1,000, 500 and 200 km before, and every day once it's due.",
      ppNone: "Not set", ppLeft: (d) => (d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`), ppPast: (d) => (d === 1 ? "1 day ago" : `${d} days ago`), ppClear: "Clear",
      ppDue: (x, d) => (d < 0 ? `${x} expired ${-d} day${d === -1 ? "" : "s"} ago` : d === 0 ? `${x} expires today` : `${x} expires in ${d} day${d === 1 ? "" : "s"}`),
      plHint: "Places you go often. They're under Places on the Drive screen.", plHere: "Add where the car is", plAddr: "Add an address",
      plName: "Name for this place", plAddrPrompt: "Address", plNone: "No saved places yet.", plDel: "Remove",
      csMap: "Map", mpSrc: "Map on the second page", mpMk: "MK map", mpGoogle: "Google map", mpAreas: "Maps without internet", mpHint: "Downloaded areas give the map, search and routes without internet. Use Wi-Fi: the files are large.", mpGet: "Download", mpStop: "Stop", mpDel: "Delete", mpNew: "Update",
      mpHave: "On this screen", mpNoList: "Connect to the internet once to see the areas.", mpErr: "The download stopped. Check the internet and try again; it goes on from where it was.", mpSpace: "Not enough free space on this screen.", mpCredit: "© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap · routes: OSRM, BRouter · search: Photon. Live traffic: TomTom, with your key.",
      mkNearest: "Nearest ones", mkPickFind: "Search the map", mkPickMap: "Choose on the map", mkPickFor: (x) => `Choose the place for ${x}`, mkPickHow: "Tap a place on the map, or hold your finger on any point.", mkSaveFor: (x, list) => (list ? "Save to Places" : `Save as ${x}`), mkCleared: (x) => `${x} cleared`, mkAddPlace: "Add a place", mkButtons: "Buttons under the map", mkNotSet: "Not set",
      trTitle: "Live traffic", trHow: "Needs your own free TomTom key: make an account at developer.tomtom.com and copy the key. Easiest from your phone: Control Center → File Transfer → Car settings.", trHave: "On, from TomTom, when there's internet. While navigating, the route and arrival time count the traffic too. The traffic light button on the map turns it on or off.", trEnter: "Enter the key", trCheck: "Checking the key…", trOn: "Traffic is on", trOff: "Traffic is off", trLate: (m) => `+${m} min traffic`, trClear: "no delays", trNoRoute: "Your TomTom key has no routes: arrival time is without traffic. Allow Routing API for it at developer.tomtom.com", trBadKey: "TomTom didn't accept the traffic key", trLimit: "The free TomTom traffic for now is used up", trNoNet: "Couldn't reach TomTom. Connect to the internet and try again",
      noNext: (x) => `${x} has no next right now`, noPrev: (x) => `${x} has no previous right now`,
      mkFind: "Search", mkFindAsk: "Search for a place or street", mkNone: "Nothing found. Check the name, or connect to the internet.", mkWait: "Searching…", mkRouting: "Finding the route…", mkNoRoute: "No route online. Download the area in MK settings → Map to get one without internet", mkGo: "Go", mkSave: "Save", mkSaved: "Saved to your places", mkPoint: "Place on the map", mkNet: "No internet here. Tap to download the map", mkFail: "This screen can't run the MK map, so the Google map is back", mkThen: "Then", mkOff: "offline", mkSaveAs: "Name for this place",
      mkKinds: { mosque: "Mosque", worship: "Place of worship", fuel: "Petrol station", road: "Street", restaurant: "Restaurant", cafe: "Café", fast_food: "Fast food", hospital: "Hospital", clinic: "Clinic", pharmacy: "Pharmacy", mall: "Mall", hotel: "Hotel", school: "School", bank: "Bank", supermarket: "Supermarket", parking: "Parking", city: "City", town: "Town", suburb: "Area", neighbourhood: "Area", village: "Village", building: "Building", airport: "Airport", beach: "Beach", park: "Park", charging: "Charging station", charging_station: "Charging station", police: "Police", station: "Station", bus_station: "Bus station", university: "University", attraction: "Attraction", car_repair: "Car repair", company: "Company", clothes: "Clothes", convenience: "Grocery" },
      plApp: "Navigate with", plGoogle: "Google Maps", plWaze: "Waze", noWaze: "Waze isn't installed", plEdit: "Edit places",
      dlLock: "Lock settings while driving", dlHint: "Above 10 km/h: no app menus, moving or removing apps, settings or edits. The map, its search and your places always work. Everything works again when the car stops.",
      dlOn: "On", dlOff: "Off", notWhileDriving: "Not while driving",
      obdTitle: "Car status", obSpeed: "Speed", obRpm: "Engine RPM", obCoolant: "Engine temp", obOil: "Oil temp", obBattery: "Battery",
      obFuel: "Fuel", obLoad: "Engine load", obIntake: "Intake air", obAmbient: "Outside air", obThrottle: "Throttle", obRuntime: "Engine on",
      obSinceCleared: "Since cleared", obOdometer: "Odometer", obMin: "min",
      obCodes: "Fault codes", obMilOn: "Check engine light on", obMilOff: "Check engine light off", obNoCodes: "No fault codes",
      obChecked: (m) => (m < 1 ? "Checked just now" : `Checked ${m} min ago`), obNotChecked: "Not checked yet",
      obStored: "Stored", obPending: "Pending", obScan: "Check now", obClear: "Clear codes", obClearAgain: "Tap again to clear",
      obClearStop: "Stop the car to clear codes", obClearNote: "Clearing turns the light off; a code comes back if the fault is still there. This doesn't replace a mechanic's check.",
      obCleared: "Fault codes cleared", obClearFail: "The car didn't clear the codes (turn the ignition on, engine off)",
      odHome: "Overview", odIssues: "Issues", odLive: "Readings", odAdapterTab: "Adapter",
      odOk: "Your car looks healthy", odOkSub: "No fault codes, and every reading is normal.", odStop: "Stop safely",
      odSoon: (n) => (n === 1 ? "1 thing to fix soon" : `${n} things to fix soon`), odLater: (n) => (n === 1 ? "1 minor thing, nothing urgent" : `${n} minor things, nothing urgent`),
      odSee: "See what's wrong", odDrive: "Can I keep driving?", odMeans: "What it means", odCauses: "Common causes", odTodo: "What to do",
      odMech: (c) => `Show your mechanic this code: ${c}`, odPendingNote: "Pending: the car noticed this once. It becomes a stored code (and may light the check-engine lamp) if it happens again.",
      odLiveTag: "From the live readings", odNone: "Nothing to fix. The car is checked for new fault codes every 30 seconds.", odType: "Connection", odClassic: "Bluetooth", odBleType: "Bluetooth LE",
      odVin: "VIN", odStatus: "Status", odElm: "Adapter chip", odLog: "Connection log", odTips: "If it doesn't connect",
      stLink: "Step 1 of 3: opening Bluetooth to the adapter…", stAdapter: "Step 2 of 3: the adapter is connected, checking it answers…", stCar: "Step 3 of 3: the adapter works, looking for the car…",
      tipsLink: ["Turn the ignition on (or start the engine): most adapters only wake up then; its light should be on.", "Close any other OBD app, and make sure your phone isn't connected to the adapter: it talks to one device at a time.", "Some head units have their own OBD app in their Bluetooth app that grabs the adapter: turn that off.", "Some head units can only hold one Bluetooth connection: disconnect your phone from the screen for a moment and see if the adapter connects.", "Still nothing: unplug the adapter for 10 seconds, plug it back in, and in Bluetooth settings remove it and pair it again (PIN 1234 or 0000)."],
      tipsAdapter: ["Unplug the adapter for 10 seconds and plug it back in.", "Some very cheap clones don't answer properly: another adapter may be needed."],
      tipsCar: ["Turn the ignition fully on or start the engine.", "Check the adapter is pushed all the way into the OBD port.", "Cars older than 2001 (petrol) or 2004 (diesel) may not support OBD2."], odAlso: (n) => `and ${n} more`,
      obAdapter: "Adapter", obChange: "Change adapter", obConnect: "Connect", obDisconnect: "Disconnect", obVoiceOn: "Spoken alerts: on", obVoiceOff: "Spoken alerts: off",
      obNoHelper: "Car status needs MK Car Helper 1.4 or newer. Install it from Updates and switch on MK Split Screen in Accessibility.",
      obOldHelper: "Update MK Car Helper to 1.4 for car status.", obUpdates: "Updates",
      obWaiting: "Waiting for MK Car Helper…", obNoBt: "This screen has no Bluetooth.", obBtOff: "Bluetooth is off.", obBtOn: "Turn on Bluetooth",
      obPerm: "MK Car Helper needs permission to use Bluetooth.", obAllow: "Allow",
      obPick: "Choose your OBD2 adapter", obPickHint: "Plug the ELM327 Bluetooth adapter into the OBD port (usually under the steering wheel, on the left), start the car, then pair it in Bluetooth settings (PIN 1234 or 0000). Pick the Bluetooth version, not Wi-Fi: Wi-Fi adapters cut this screen off the internet.",
      obNoPaired: "No paired devices yet.", obBtSettings: "Bluetooth settings",
      obBle: "Bluetooth LE adapter (no pairing)", obBleHint: "Some adapters (often sold for iPhone) don't pair in Bluetooth settings. Find them here: the adapter must be plugged in with the car on.",
      obBleFind: "Find Bluetooth LE adapter", obBleAgain: "Search again", obBleScanning: "Searching…", obBleNone: "No Bluetooth LE adapter found. Check it's plugged in and the car is on, then search again.",
      obBleLocation: "Turn on Location in Android settings: Android needs it to search for Bluetooth LE devices.", obBlePerm: "Allow MK Car Helper to find nearby devices, then search again.",
      obBleOld: "Update MK Car Helper to 1.5 to use Bluetooth LE adapters.", obBleNo: "This screen has no Bluetooth LE.",
      obConnecting: (d) => `Connecting to ${d}…`, obNoEcu: "The adapter is connected, but the car isn't answering. Turn the ignition on.",
      obError: "Can't reach the adapter. Trying again…", obPaused: "Disconnected", obLive: (d) => `Live from ${d}`,
      obReadOnly: "Car status only reads the car. The one thing it sends is “clear fault codes”, when you ask.",
    },
    ar: {
      apps: "التطبيقات", moveHint: "اسحب التطبيق أو اضغط حيث تريد نقله", done: "تم",
      move: "نقل", addFolder: "إضافة إلى مجلد", addSidebar: "إضافة إلى الشريط", removeSidebar: "إزالة من الشريط",
      hide: "إخفاء", del: "حذف", showHidden: (n) => `إظهار المخفي (${n})`, rename: "إعادة تسمية", removeFolder: "إلغاء المجلد",
      moveOut: "إخراج من المجلد", newFolder: "مجلد جديد", typeName: "كتابة اسم…", folderName: "اسم المجلد",
      replace: (x) => `استبدال ${x}`, moveUp: "نقل للأعلى", moveDown: "نقل للأسفل", moveLeft: "نقل لليسار", moveRight: "نقل لليمين",
      prayerTimes: (c) => `مواقيت الصلاة · ${c}`, prayerTimesNoCity: "مواقيت الصلاة",
      next: (name, mins) => { const h = Math.floor(mins / 60), m = mins % 60; return `${name} بعد ${h ? h + " س " : ""}${m} د`; },
      home: "المنزل", work: "العمل", mosque: "مسجد", fuel: "محطة وقود", qibla: "القبلة",
      setHere: "تعيين الموقع الحالي", typeAddress: "كتابة العنوان", clear: "مسح",
      homeAddress: "عنوان المنزل", workAddress: "عنوان العمل", noMaps: "خرائط Google غير مثبتة",
      noFix: "بانتظار موقع السيارة…", saved: (x) => `تم حفظ ${x}`,
      qiblaTitle: "اتجاه القبلة", ahead: "القبلة أمامك", behind: "القبلة خلفك",
      turnRight: (d) => `القبلة ${d}° إلى يمينك`, turnLeft: (d) => `القبلة ${d}° إلى يسارك`,
      fromNorth: (d) => `القبلة ${d}° من الشمال`, driveHint: "تحرّك قليلاً لتدور البوصلة مع اتجاه السيارة",
      makkah: (km) => `مكة المكرمة · ${km} كم`,
      day: "نهار", comfort: "راحة العين", night: "ليل", nightOn: "الوضع الليلي · اضغط ☀ للنهار", dayOn: "الوضع النهاري",
      travel: "دعاء السفر", lang: "EN",
      newPair: "زوج جديد", removePair: "حذف زوج", pickTitle: "اختر تطبيقين", cancel: "إلغاء",
      pickFirst: "التطبيق الأول: على اليسار", pickSecond: "التطبيق الثاني: على اليمين", openSplit: "فتح جنباً إلى جنب",
      helperOn: "تشغيل مساعد تقسيم الشاشة", helperHint: "لم تنقسم الشاشة؟ شغّل MK Split Screen من إعدادات تسهيل الاستخدام",
      appMissing: "أحد التطبيقين غير مثبت",
      helperGet: "ثبّت mk-split-helper.apk من صفحة الإصدارات ثم شغّله من هنا",
      mapsHome: "المنزل من خرائط Google", mapsWork: "العمل من خرائط Google",
      openMaps: "خرائط Google", offline: "لا يوجد اتصال بالإنترنت: تظهر الخريطة عند اتصال السيارة. الملاحة تعمل في خرائط Google.",
      nothing: "لا يوجد تشغيل", nowPlaying: "قيد التشغيل",
      needHelper: "لعرض ما يتم تشغيله، ثبّت MK Car Helper (‏mk-split-helper.apk الإصدار 1.1 أو أحدث). الأزرار تعمل الآن.",
      needAccess: "لعرض ما يتم تشغيله، اسمح لـ MK Car Helper في الوصول إلى الإشعارات. الأزرار تعمل الآن.", allow: "سماح",
      castTitle: "البث من هاتفك",
      castText: "يحتاج AirPlay وGoogle Cast إلى تطبيق استقبال على شاشة السيارة، فلا تسمح Apple وGoogle لتطبيقات مثل هذا بالاستقبال بنفسها. ثبّت AirScreen ‏(AirPlay وGoogle Cast وMiracast وDLNA) وسيفتحه زر البث. إن كان لديك تطبيق آخر (ZLink أو Autokit أو EasyConnection…) فسيفتحه.",
      castGet: "تنزيل AirScreen",
      endNav: "إنهاء", setPlaceFirst: (x) => `اضغط مطولاً على ${x} لتعيين العنوان مرة واحدة، ثم يبدأ التوجيه هنا`, arrived: "وصلت إلى وجهتك",
      routeFail: "تعذّر إيجاد طريق", keyBad: "مفتاح خرائط Google لم يعمل؛ عادت الخريطة البسيطة",
      notifications: "الإشعارات", clearAll: "مسح", cast: "بث", split: "تقسيم", settings: "الإعدادات",
      noNotifs: "لا توجد إشعارات", notifHelper: "لعرض إشعاراتك هنا، ثبّت MK Car Helper ‏(mk-split-helper.apk الإصدار 1.2 أو أحدث).",
      notifAccess: "لعرض إشعاراتك هنا، اسمح لـ MK Car Helper في الوصول إلى الإشعارات.", now: "الآن",
      ago: (m) => (m < 60 ? `قبل ${m} د` : `قبل ${Math.floor(m / 60)} س`), allowAll: "سطوع لكل التطبيقات: سماح",
      androidPanel: "لوحة Android", updates: "التحديثات", files: "نقل الملفات", xfOn: "يعمل: يمكن لهاتفك فتح ملفات السيارة", xfOff: "متوقف",
      xfStep1: "صِل هاتفك <b>بنفس شبكة Wi-Fi</b> المتصلة بها السيارة (نقطة اتصال الآيفون تعمل).",
      xfStep1Hot: (s, p) => `اتصل بشبكة السيارة <b>${s}</b> (كلمة المرور <b>${p}</b>): امسح الرمز الأول.`,
      xfStep2: "امسح الرمز <b>بالكاميرا</b> وافتح الصفحة.", xfStep3: "تصفّح مجلدات السيارة، <b>ارفع هنا</b>، نزّل، أعد التسمية أو احذف.",
      xfNoWifi: "السيارة غير متصلة بشبكة Wi-Fi. صِلها بنقطة اتصال هاتفك، أو أنشئ شبكة السيارة.",
      xfStart: "تشغيل", xfStop: "إيقاف المشاركة", xfHotOn: "إنشاء شبكة السيارة", xfHotOff: "إيقاف شبكة السيارة",
      xfHotNote: "شبكة السيارة بلا إنترنت، وقد تنفصل السيارة عن نقطة الاتصال أثناء تشغيلها.",
      xfStorage: "اسمح بالوصول إلى التخزين عندما يطلب Android، ثم تظهر الملفات.",
      xfReceived: (n, f, s) => `تم استلام ${n} (${s}) في ${f}`, xfDeleted: (n) => `تم حذف ${n}`,
      xfJoin: "شبكة السيارة", xfOpen: "فتح الملفات", xfHotFail: "تعذّر إنشاء شبكة السيارة (شغّل الموقع وحاول مجدداً)",
      places: "الأماكن", mkSettings: "إعدادات MK", androidSettings: "إعدادات أندرويد",
      csSpeed: "تنبيه السرعة", csPapers: "أوراق السيارة", csPlaces: "الأماكن المحفوظة", csDriving: "أثناء القيادة",
      csTrips: "الرحلات", csFuel: "تكلفة الوقود", csShare: "الرحلات على هاتفي", csAbout: "حول",
      cdTitle: "بطاقات الصلاة والسفر فوق التطبيقات", cdOn: "تعمل: تظهر بتصميم اللانشر، حتى فوق الخرائط", cdOff: "يعرضها أندرويد بطريقته. اسمح لـ MK Car Helper بالظهور فوق التطبيقات الأخرى", cdWait: "جارٍ التحقق…", cdOld: "يحتاج أحدث إصدار من MK Car Helper", cdAllow: "سماح", cdTry: "اعرض واحدة الآن",
      cdTryText: "هكذا تظهر مواقيت الصلاة ودعاء السفر فوق التطبيقات الأخرى.", cdMissed: "تعذر عرض بطاقة الصلاة أو السفر بتصميم اللانشر. اسمح بها من إعدادات MK، أثناء القيادة.",
      shIntro: "شاهد رحلاتك ومساراتها والوقود والتكلفة الشهرية من هاتفك في أي مكان، حتى والسيارة مطفأة.", shHow: ["اختر كلمة مرور وامسح الرمز بهاتفك.", "تُقفل الرحلات بكلمة مرورك على هذه الشاشة قبل إرسالها. لا يستطيع أحد قراءتها دون الرمز وكلمة المرور، ولا حتى نحن.", "ترسل السيارة الرحلات الجديدة تلقائيًا عند توفر الإنترنت."],
      rmT: "التحكم من هاتفي", rmIntro: "من صفحة الهاتف نفسها: أرسل وجهة أو رسالة، واعرف مكان وقوف السيارة وحالتها، وغيّر الأماكن والإعدادات والصوت. تحتاج إلى كلمة مرور ثانية.",
      rmHow: ["اختر كلمة مرور للتحكم مختلفة عن كلمة مرور الرحلات.", "الوجهات تسألك هنا أولًا دائمًا. الرسائل والإعدادات تنتظر حتى تتوقف السيارة.", "لا يمكن التحكم بالأبواب أو المحرك."],
      rmOn: "تشغيل التحكم", rmPass: "اختر كلمة مرور للتحكم (8 أحرف أو أكثر)", rmShort: "كلمة مرور التحكم تحتاج 8 أحرف أو أكثر", rmNew: "تغيير كلمة مرور التحكم", rmOff: "إيقاف التحكم", rmLive: (t) => `يعمل. آخر اتصال ${t}`, rmWait: "يعمل. بانتظار الإنترنت",
      rmErr: { same: "اختر كلمة مرور مختلفة عن الأخرى.", offline: "لا يوجد إنترنت الآن. ستحاول السيارة مرة أخرى.", setup: "لم يُفعّل التخزين في الموقع بعد.", refused: "رفض الموقع. أوقف التحكم ثم شغّله من جديد.", failed: "تعذر الاتصال. ستحاول السيارة مرة أخرى." },
      rmLog: "الأوامر من هاتفك", rmNone: "لا يوجد بعد", rmSt: { waiting: "بالانتظار", done: "تم", no: "ليس الآن", late: "وصل متأخرًا", refused: "مرفوض" },
      rmK: { dest: "وجهة", msg: "رسالة", media: "الموسيقى", volume: "الصوت", update: "تحديث", "set.fav": "زر", "set.favDel": "حذف زر", "set.place": "مكان محفوظ", "set.placeDel": "حذف مكان", "set.limit": "تنبيه السرعة", "set.price": "سعر الوقود", "set.paper": "أوراق السيارة", "set.service": "الصيانة القادمة", "?": "أمر غير معروف" },
      rmDest: "وجهة من هاتفك", rmGo: "انطلق", rmNo: "ليس الآن", rmMsg: "رسالة من هاتفك", rmOk: "حسنًا", rmSaved: (n) => `تغيّر من هاتفك: ${n}`, rmHome: "افتح الشاشة الرئيسية للبدء",
      shOn: "تشغيل", shPass: "اختر كلمة مرور (6 أحرف أو أكثر)", shShort: "كلمة المرور تحتاج 6 أحرف أو أكثر", shScan: "امسح الرمز بهاتفك ثم أدخل كلمة المرور", shBusy: "جارٍ الإرسال…", shLast: (t) => `آخر إرسال ${t}`, shNever: "لم يُرسل شيء بعد",
      shNow: "أرسل الآن", shNew: "تغيير كلمة المرور", shStop: "إيقاف وحذف", shSure: "اضغط مرة أخرى لحذف النسخة من الإنترنت", shGone: "ستُحذف النسخة من الإنترنت عند توفر الاتصال", shForgot: "نسيت كلمة المرور؟ اختر كلمة جديدة هنا. يبقى الرمز كما هو.",
      shErr: { same: "اختر كلمة مرور مختلفة عن كلمة مرور التحكم.", offline: "لا يوجد إنترنت الآن. ستُرسل لاحقًا.", setup: "لم يُفعّل التخزين في الموقع بعد.", refused: "رفض الموقع التحديث. أوقف هذه الميزة ثم شغّلها من جديد.", failed: "تعذر الإرسال. ستحاول السيارة مرة أخرى." },
      shRoutes: "حفظ مسار كل رحلة", shRoutesHint: "مسار كل رحلة مرسومًا على الخريطة. يُحفظ 13 شهرًا على هذه الشاشة وفي نسختك المقفلة على الإنترنت.",
      safeMode: "الوضع الآمن: حدثت عدة أخطاء في اللانشر، لذلك أُوقفت الخريطة وقراءات السيارة لدقيقتين. السبب في إعدادات MK، حول.",
      abKill: "شيء في هذه الشاشة يغلق اللانشر أو MK Car Helper باستمرار. ابحث في إعدادات الشاشة نفسها عن تطبيقات الخلفية أو التنظيف التلقائي أو تنظيف الذاكرة، واسمح للتطبيقين.",
      abErr: "تقرير اللانشر", abErrHelper: "تقرير MK Car Helper", abErrHint: "محفوظة على هذه الشاشة فقط. صوّرها للحصول على المساعدة.",
      trNow: "هذه الرحلة", trNone: "لا توجد رحلات بعد. تُحسب من GPS أثناء القيادة، وتنتهي الرحلة بعد توقف السيارة 5 دقائق.",
      trToday: "اليوم", trMonth: "هذا الشهر", trLast: "الرحلات الأخيرة", trClear: "مسح السجل", trCleared: "تم مسح سجل الرحلات",
      trAvg: "متوسط", trMax: "أقصى", trTrips: (n) => (n === 1 ? "رحلة واحدة" : `${n} رحلات`), trCost: (c) => `حوالي ${c}`,
      trHint: "مسافات الرحلات من GPS، لذا قد تختلف قليلاً عن عداد الرحلة في السيارة. التكلفة من سجل الوقود.",
      fuAdd: "إضافة تعبئة", fuPaid: (c) => `المبلغ المدفوع (${c})`, fuLitres: "اللترات (اختياري: تُحسب من سعر الشهر)", fuNone: "لا توجد تعبئات بعد. أضف تعبئة كلما ملأت الخزان لترى الاستهلاك والتكلفة لكل كم.",
      fuUse: "الاستهلاك", fuPerKm: "التكلفة لكل كم", fuNeed: "يحتاج تعبئتين كاملتين مع ضبط عداد المسافة، أو جهاز OBD",
      fuType: "الوقود", fuTypes: { 98: "98", 95: "95", 91: "91", diesel: "ديزل" }, fuCost: "تكلفة الوقود", fuDriven: "المسافة", fuPrice: (m) => `سعر اللتر، ${m}`, fuSet: "تحديد السعر", fuChange: "تغيير السعر", fuNoPrice: "لم يُحدد السعر", fuNoLitres: "الوقود المستهلك غير معروف بعد",
      fuAsk: (t, c, m) => `سعر لتر ${t} في ${m} (${c})`, fuFills: "متوسط تعبئاتك", fuPaidAll: (v) => `المدفوع في المحطة: ${v}`, fuMonths: "شهرًا بشهر", fuLog: "التعبئات", fuAbout: "حوالي", fuNow: (m) => `بدأ شهر ${m}. حدد سعر الوقود من إعدادات MK، تكلفة الوقود.`,
      fuRule: "يُحسب كل شهر بسعره فقط: لترات رحلات ذلك الشهر × سعر ذلك الشهر.",
      fuDel: "حذف", fuCurrency: "العملة", fuHint: "املأ الخزان بالكامل كل مرة لأرقام دقيقة. الكيلومترات من عداد المسافة في أوراق السيارة (أو جهاز OBD).",
      fuOdo: (n) => `عند ${n} كم`, fuL: (n) => `${n} لتر`,
      abTitle: "MK Launcher", abBy: "من تطوير Koussa", abMore: "تطبيقات أخرى من تطويرنا", abMoreSub: "مجانية على Google Play. إذا أعجبك هذا المشغّل فستعجبك هذه أيضاً.",
      abMushaf: "المصحف", abMushafSub: "مصحف المدينة (حفص، 604 صفحات) مع القرّاء والعلامات", abAzkar: "أذكار إسلامية", abAzkarSub: "أذكار حصن المسلم ومواقيت الصلاة وأدوات الشاشة الرئيسية",
      abGet: "حمّله من Google Play", abOpen: "فتح", abSite: "كل تطبيقاتنا: koussa.net", abShare: "حمّل تطبيقاتنا وشاركها، فهذا يساعدنا على الاستمرار في تقديمها مجاناً.",
      spOff: "إيقاف", spHint: "صفّارة (ونطق السرعة) عندما تتجاوز السيارة هذه السرعة، حتى والخرائط أو أي تطبيق آخر في المقدمة. تعتمد على سرعة GPS.",
      spCustom: "أخرى…", spCustomPrompt: "تنبيه السرعة (كم/س)", spVoice: "نطق السرعة", spOn: (n) => `تنبيه فوق ${n} كم/س`,
      ppReg: "الملكية", ppIns: "التأمين", ppInsp: "الفحص الدوري", ppService: "الصيانة القادمة",
      svAt: "الصيانة القادمة عند", svOdo: "عداد المسافة الآن", svSet: "تعيين", svAtPrompt: "الصيانة القادمة عند (كم)", svOdoPrompt: "عداد المسافة الآن (كم، كما في لوحة العدادات)",
      svLeft: (n) => `باقي ${n} كم`, svOver: (n) => `متأخرة ${n} كم`, svFromCar: "من السيارة (OBD)", svFromGps: "قراءتك مضافًا إليها المسافة المحسوبة بالـ GPS",
      svNeedOdo: "عيّن عداد المسافة مرة واحدة ليحسب المشغّل الكيلومترات", svDue: (n) => `الصيانة بعد ${n} كم`, svDueOver: (n) => (n === "0" ? "حان موعد الصيانة" : `الصيانة متأخرة ${n} كم`),
      ppHint: "حدّد تواريخ الانتهاء. يذكّرك المشغّل قبلها بـ 30 و14 و7 و3 أيام ويوم واحد، وكل يوم بعد انتهائها. تذكير الصيانة بالكيلومترات: قبلها بـ 1000 و500 و200 كم، وكل يوم بعد موعدها.",
      ppNone: "غير محدد", ppLeft: (d) => (d === 0 ? "اليوم" : d === 1 ? "غدًا" : `بعد ${d} يوم`), ppPast: (d) => `قبل ${d} يوم`, ppClear: "مسح",
      ppDue: (x, d) => (d < 0 ? `انتهت ${x} قبل ${-d} يوم` : d === 0 ? `تنتهي ${x} اليوم` : `تنتهي ${x} بعد ${d} يوم`),
      plHint: "أماكن تذهب إليها كثيرًا. تجدها في «الأماكن» بشاشة القيادة.", plHere: "أضف موقع السيارة الآن", plAddr: "أضف عنوانًا",
      plName: "اسم هذا المكان", plAddrPrompt: "العنوان", plNone: "لا توجد أماكن محفوظة بعد.", plDel: "حذف",
      csMap: "الخريطة", mpSrc: "الخريطة في الصفحة الثانية", mpMk: "خريطة MK", mpGoogle: "خريطة Google", mpAreas: "خرائط بدون إنترنت", mpHint: "المناطق المحمّلة تعطيك الخريطة والبحث والمسارات بدون إنترنت. استخدم Wi-Fi لأن الملفات كبيرة.", mpGet: "تحميل", mpStop: "إيقاف", mpDel: "حذف", mpNew: "تحديث",
      mpHave: "موجودة على الشاشة", mpNoList: "اتصل بالإنترنت مرة واحدة لعرض المناطق.", mpErr: "توقف التحميل. تحقق من الإنترنت وحاول مجددًا، وسيكمل من حيث توقف.", mpSpace: "لا توجد مساحة كافية على الشاشة.", mpCredit: "© مساهمو OpenStreetMap · OpenMapTiles · OpenFreeMap · المسارات: OSRM وBRouter · البحث: Photon. حركة المرور: TomTom بمفتاحك.",
      mkNearest: "الأقرب إليك", mkPickFind: "ابحث في الخريطة", mkPickMap: "اختر من الخريطة", mkPickFor: (x) => `اختر مكان ${x}`, mkPickHow: "اضغط على مكان في الخريطة، أو أبقِ إصبعك على أي نقطة.", mkSaveFor: (x, list) => (list ? "حفظ في الأماكن" : `حفظ باسم ${x}`), mkCleared: (x) => `تم مسح ${x}`, mkAddPlace: "إضافة مكان", mkButtons: "الأزرار أسفل الخريطة", mkNotSet: "غير محدد",
      trTitle: "حركة المرور المباشرة", trHow: "تحتاج مفتاح TomTom مجانيًا خاصًا بك: أنشئ حسابًا في developer.tomtom.com وانسخ المفتاح. الأسهل من هاتفك: مركز التحكم ← نقل الملفات ← Car settings.", trHave: "تعمل من TomTom عند توفر الإنترنت. وأثناء التوجيه يُحسب الازدحام في المسار ووقت الوصول. زر إشارة المرور على الخريطة يشغلها أو يوقفها.", trEnter: "أدخل المفتاح", trCheck: "جارٍ التحقق من المفتاح…", trOn: "حركة المرور ظاهرة", trOff: "حركة المرور مخفية", trLate: (m) => `+${m} د ازدحام`, trClear: "لا تأخير", trNoRoute: "مفتاح TomTom لا يشمل المسارات: وقت الوصول بدون حركة المرور. فعّل Routing API له في developer.tomtom.com", trBadKey: "لم يقبل TomTom مفتاح حركة المرور", trLimit: "انتهى الحد المجاني من TomTom حاليًا", trNoNet: "تعذّر الوصول إلى TomTom. اتصل بالإنترنت وحاول مرة أخرى",
      noNext: (x) => `لا يوجد تالٍ في ${x} الآن`, noPrev: (x) => `لا يوجد سابق في ${x} الآن`,
      mkFind: "بحث", mkFindAsk: "ابحث عن مكان أو شارع", mkNone: "لا توجد نتائج. تحقق من الاسم أو اتصل بالإنترنت.", mkWait: "جارٍ البحث…", mkRouting: "جارٍ حساب المسار…", mkNoRoute: "تعذّر حساب المسار عبر الإنترنت. حمّل المنطقة من إعدادات MK ← الخريطة ليعمل بدونه", mkGo: "انطلق", mkSave: "حفظ", mkSaved: "حُفظ في أماكنك", mkPoint: "مكان على الخريطة", mkNet: "لا يوجد إنترنت هنا. اضغط لتحميل الخريطة", mkFail: "هذه الشاشة لا تستطيع تشغيل خريطة MK، لذلك عادت خريطة Google", mkThen: "ثم", mkOff: "بدون إنترنت", mkSaveAs: "اسم هذا المكان",
      mkKinds: { mosque: "مسجد", worship: "دار عبادة", fuel: "محطة وقود", road: "شارع", restaurant: "مطعم", cafe: "مقهى", fast_food: "وجبات سريعة", hospital: "مستشفى", clinic: "عيادة", pharmacy: "صيدلية", mall: "مركز تسوق", hotel: "فندق", school: "مدرسة", bank: "بنك", supermarket: "سوبرماركت", parking: "موقف سيارات", city: "مدينة", town: "مدينة", suburb: "منطقة", neighbourhood: "منطقة", village: "قرية", building: "مبنى", airport: "مطار", beach: "شاطئ", park: "حديقة", charging: "محطة شحن", charging_station: "محطة شحن", police: "شرطة", station: "محطة", bus_station: "محطة حافلات", university: "جامعة", attraction: "معلم سياحي", car_repair: "تصليح سيارات", company: "شركة", clothes: "ملابس", convenience: "بقالة" },
      plApp: "التوجيه عبر", plGoogle: "خرائط Google", plWaze: "Waze", noWaze: "تطبيق Waze غير مثبّت", plEdit: "تعديل الأماكن",
      dlLock: "قفل الإعدادات أثناء القيادة", dlHint: "فوق 10 كم/س: لا قوائم للتطبيقات ولا نقل أو حذف ولا إعدادات أو تعديل. الخريطة والبحث وأماكنك تعمل دائمًا. يعود كل شيء عند توقف السيارة.",
      dlOn: "يعمل", dlOff: "متوقف", notWhileDriving: "غير متاح أثناء القيادة",
      obdTitle: "حالة السيارة", obSpeed: "السرعة", obRpm: "دورات المحرك", obCoolant: "حرارة المحرك", obOil: "حرارة الزيت", obBattery: "البطارية",
      obFuel: "الوقود", obLoad: "حمل المحرك", obIntake: "هواء السحب", obAmbient: "حرارة الجو", obThrottle: "دواسة الوقود", obRuntime: "منذ تشغيل المحرك",
      obSinceCleared: "منذ المسح", obOdometer: "عداد المسافة", obMin: "دقيقة",
      obCodes: "الأعطال", obMilOn: "لمبة فحص المحرك مضاءة", obMilOff: "لمبة فحص المحرك مطفأة", obNoCodes: "لا توجد رموز أعطال",
      obChecked: (m) => (m < 1 ? "تم الفحص الآن" : `تم الفحص قبل ${m} دقيقة`), obNotChecked: "لم يتم الفحص بعد",
      obStored: "مخزّن", obPending: "معلّق", obScan: "افحص الآن", obClear: "مسح الرموز", obClearAgain: "اضغط مرة أخرى للمسح",
      obClearStop: "أوقف السيارة لمسح الرموز", obClearNote: "المسح يطفئ اللمبة، ويعود الرمز إذا كان العطل ما زال موجودًا. هذا لا يغني عن فحص الفني.",
      obCleared: "تم مسح رموز الأعطال", obClearFail: "لم تمسح السيارة الرموز (شغّل الكهرباء والمحرك مطفأ)",
      odHome: "نظرة عامة", odIssues: "المشاكل", odLive: "القراءات", odAdapterTab: "القطعة",
      odOk: "سيارتك بحالة جيدة", odOkSub: "لا توجد رموز أعطال، وكل القراءات طبيعية.", odStop: "توقف بأمان",
      odSoon: (n) => (n === 1 ? "مشكلة تحتاج إصلاحًا قريبًا" : n === 2 ? "مشكلتان تحتاجان إصلاحًا قريبًا" : `${n} مشاكل تحتاج إصلاحًا قريبًا`),
      odLater: (n) => (n === 1 ? "ملاحظة بسيطة، لا شيء عاجل" : `${n} ملاحظات بسيطة، لا شيء عاجل`),
      odSee: "اعرف ما المشكلة", odDrive: "هل أستطيع الاستمرار في القيادة؟", odMeans: "ماذا يعني", odCauses: "الأسباب الشائعة", odTodo: "ماذا تفعل",
      odMech: (c) => `أعطِ الميكانيكي هذا الرمز: ${c}`, odPendingNote: "معلّق: لاحظت السيارة هذا مرة واحدة، ويصبح رمزًا مخزّنًا (وقد تضيء لمبة المحرك) إذا تكرر.",
      odLiveTag: "من القراءات المباشرة", odNone: "لا شيء يحتاج إصلاحًا. تُفحص السيارة بحثًا عن أعطال جديدة كل 30 ثانية.", odType: "الاتصال", odClassic: "بلوتوث", odBleType: "بلوتوث LE",
      odVin: "رقم الشاصي", odStatus: "الحالة", odElm: "شريحة القطعة", odLog: "سجل الاتصال", odTips: "إذا لم يتصل",
      stLink: "الخطوة 1 من 3: فتح البلوتوث مع القطعة…", stAdapter: "الخطوة 2 من 3: القطعة متصلة، جارٍ التأكد أنها تستجيب…", stCar: "الخطوة 3 من 3: القطعة تعمل، جارٍ البحث عن السيارة…",
      tipsLink: ["شغّل كهرباء السيارة (أو المحرك): أغلب القطع لا تعمل إلا عندها، ويجب أن يضيء ضوؤها.", "أغلق أي تطبيق OBD آخر وتأكد أن هاتفك غير متصل بالقطعة: فهي تتصل بجهاز واحد فقط.", "بعض الشاشات فيها تطبيق OBD خاص داخل تطبيق البلوتوث يحجز القطعة: أوقفه.", "بعض الشاشات لا تحتمل إلا اتصال بلوتوث واحدًا: افصل هاتفك عن الشاشة قليلًا وجرّب هل تتصل القطعة.", "إذا لم ينجح: افصل القطعة 10 ثوانٍ ثم أعد تركيبها، واحذفها من إعدادات البلوتوث واقرنها من جديد (الرمز 1234 أو 0000)."],
      tipsAdapter: ["افصل القطعة 10 ثوانٍ ثم أعد تركيبها.", "بعض القطع المقلّدة الرخيصة جدًا لا تستجيب جيدًا، وقد تحتاج قطعة أخرى."],
      tipsCar: ["شغّل كهرباء السيارة بالكامل أو المحرك.", "تأكد أن القطعة مركّبة بالكامل في منفذ OBD.", "السيارات الأقدم من 2001 (بنزين) أو 2004 (ديزل) قد لا تدعم OBD2."], odAlso: (n) => (n === 1 ? "ومشكلة أخرى" : `و${n} مشاكل أخرى`),
      obAdapter: "القطعة", obChange: "تغيير القطعة", obConnect: "اتصال", obDisconnect: "قطع الاتصال", obVoiceOn: "التنبيه الصوتي: يعمل", obVoiceOff: "التنبيه الصوتي: متوقف",
      obNoHelper: "حالة السيارة تحتاج MK Car Helper 1.4 أو أحدث. ثبّته من التحديثات وفعّل MK Split Screen في إمكانية الوصول.",
      obOldHelper: "حدّث MK Car Helper إلى 1.4 لعرض حالة السيارة.", obUpdates: "التحديثات",
      obWaiting: "بانتظار MK Car Helper…", obNoBt: "هذه الشاشة لا تدعم البلوتوث.", obBtOff: "البلوتوث مطفأ.", obBtOn: "شغّل البلوتوث",
      obPerm: "يحتاج MK Car Helper إذنًا لاستخدام البلوتوث.", obAllow: "سماح",
      obPick: "اختر قطعة OBD2", obPickHint: "ركّب قطعة ELM327 بلوتوث في منفذ OBD (غالبًا تحت المقود على اليسار)، وشغّل السيارة، ثم اقرنها من إعدادات البلوتوث (الرمز 1234 أو 0000). اختر نسخة البلوتوث وليس Wi-Fi، لأن نسخة Wi-Fi تقطع الإنترنت عن الشاشة.",
      obNoPaired: "لا توجد أجهزة مقترنة بعد.", obBtSettings: "إعدادات البلوتوث",
      obBle: "قطعة بلوتوث LE (بدون اقتران)", obBleHint: "بعض القطع (غالبًا المخصصة للآيفون) لا تقترن من إعدادات البلوتوث. ابحث عنها هنا: يجب أن تكون القطعة مركّبة والسيارة تعمل.",
      obBleFind: "البحث عن قطعة بلوتوث LE", obBleAgain: "ابحث مجددًا", obBleScanning: "جارٍ البحث…", obBleNone: "لم يتم العثور على قطعة بلوتوث LE. تأكد أنها مركّبة والسيارة تعمل، ثم ابحث مجددًا.",
      obBleLocation: "شغّل الموقع من إعدادات أندرويد: يحتاجه أندرويد للبحث عن أجهزة بلوتوث LE.", obBlePerm: "اسمح لـ MK Car Helper بالعثور على الأجهزة القريبة، ثم ابحث مجددًا.",
      obBleOld: "حدّث MK Car Helper إلى 1.5 لاستخدام قطع بلوتوث LE.", obBleNo: "هذه الشاشة لا تدعم بلوتوث LE.",
      obConnecting: (d) => `جارٍ الاتصال بـ ${d}…`, obNoEcu: "القطعة متصلة لكن السيارة لا تستجيب. شغّل كهرباء السيارة.",
      obError: "تعذّر الوصول إلى القطعة. جارٍ إعادة المحاولة…", obPaused: "غير متصل", obLive: (d) => `مباشر من ${d}`,
      obReadOnly: "حالة السيارة تقرأ فقط. الأمر الوحيد الذي ترسله هو «مسح رموز الأعطال» عندما تطلبه.",
    },
  };
  let lang = store.get("car.lang", /^ar/.test(navigator.language || "") ? "ar" : "en");
  const T = (k, ...args) => { const v = STR[lang][k]; return typeof v === "function" ? v(...args) : v; };
  const ampm = (d) => (lang === "ar" ? (d.getHours() < 12 ? "ص" : "م") : D.ampm(d));

  /* ---------------- scaling ---------------- */
  // Designed 720 units tall on a landscape screen of any width (1920x720, 1280x720, 1024x600...),
  // 720 units wide on a portrait one (the dock moves to the bottom).
  let S = 1, SW = 1920, SH = 720;
  function fit() {
    // Android WebView reports innerWidth in device pixels; clientWidth is the real CSS width.
    const W = document.documentElement.clientWidth || innerWidth;
    const H = document.documentElement.clientHeight || innerHeight;
    const portrait = H > W;
    S = portrait ? W / 720 : H / 720;
    SW = Math.round(W / S); SH = Math.round(H / S);
    document.body.classList.toggle("portrait", portrait);
    document.body.classList.toggle("narrow", !portrait && SW < 1500);
    const el = $("stage");
    el.style.width = SW + "px";
    el.style.height = SH + "px";
    el.style.transform = `scale(${S})`;
    measure();
    fitDock();
    renderGrid();
    if (openItem) renderFolder();
    fitAzkarText();
    placeAlert();
    if (has("picker-open")) placePicker();
  }
  addEventListener("resize", fit);
  // The prayer banner sits over the azkar card, so the clock and prayer list stay in view.
  function placeAlert() {
    const az = $("azkar"), main = $("main"), el = $("alert");
    const chip = screen === 1 && !$("dvCar").hidden && !document.body.classList.contains("portrait") ? 320 : 0; // on Drive, beside the car chip
    const left = main.offsetLeft + az.offsetLeft + chip, room = az.offsetWidth - chip, w = Math.min(640, room - 40);
    el.style.width = w + "px";
    el.style.left = left + (room - w) / 2 + "px";
    el.style.top = main.offsetTop + az.offsetTop + 20 + "px";
  }

  /* ---------------- dock: time, Wi-Fi, recent apps ---------------- */
  function wifiIcon(net) {
    if (net.type === "ethernet") {
      return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 3h10v4h3v8h-4v6H8v-6H4V7h3z"/></svg>';
    }
    if (net.type !== "wifi") {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1.2" fill="currentColor"/><path d="M3 3l18 18"/></svg>';
    }
    // Arcs light up with signal strength (0-4).
    const on = (n) => (net.level >= n ? "currentColor" : "rgba(127,127,127,.45)");
    return `<svg viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round">
      <path d="M2 8.5a15 15 0 0 1 20 0" stroke="${on(4)}"/><path d="M5.5 12a10 10 0 0 1 13 0" stroke="${on(3)}"/>
      <path d="M9 15.5a5 5 0 0 1 6 0" stroke="${on(2)}"/><circle cx="12" cy="19" r="1.6" fill="${on(1)}" stroke="none"/></svg>`;
  }
  let netKey = "";
  function updateNetwork() {
    let net = { type: "none", level: 0 };
    try { net = JSON.parse(TV.network()); } catch (e) {}
    const key = net.type + net.level;
    if (key !== netKey) { netKey = key; $("dkWifi").innerHTML = wifiIcon(net); }
  }

  // Sidebar apps: the ones you keep there (hold an app in the drawer → Add to Sidebar), up to
  // C.dockMax. Until you choose, the first apps of the home order.
  let dockKey = "";
  function dockPkgs() {
    const saved = store.get("car.dock", null);
    if (saved) return saved;
    return items.filter((it) => it.type === "app").slice(0, 3).map((it) => it.app.pkg);
  }
  const inDock = (pkg) => dockPkgs().includes(pkg);
  function setDock(pkgs) {
    store.set("car.dock", pkgs.slice(0, C.dockMax));
    renderDock();
  }
  function renderDock() {
    const byPkg = Object.fromEntries(installed.map((a) => [a.pkg, a]));
    const shown = dockPkgs().filter((p) => byPkg[p]).map((p) => byPkg[p]).slice(0, C.dockMax);
    const key = shown.map((a) => a.pkg).join();
    if (key === dockKey) return;
    dockKey = key;
    $("dkRecents").innerHTML = shown.map((a) =>
      `<button class="recent${a.small ? " small" : ""}" data-pkg="${escapeHtml(a.pkg)}" aria-label="${escapeHtml(a.label)}">${a.icon ? `<img src="${a.icon}" alt="" decoding="async">` : ""}</button>`).join("");
    fitDock();
  }
  // A full sidebar (four apps and every button) gets a little tighter instead of running off the screen.
  function fitDock() {
    const d = $("dock");
    d.classList.remove("tight");
    if (has("portrait")) return;
    if (d.scrollHeight > d.clientHeight + 1) d.classList.add("tight");
  }
  // Opening a navigation app (from the drawer, sidebar or favorites) starts a trip: travel dua.
  const NAV_APPS = new Set([
    "com.google.android.apps.maps", "com.google.android.apps.mapslite", "com.waze", "com.here.app.maps",
    "com.sygic.aura", "net.osmand", "net.osmand.plus", "ru.yandex.yandexnavi", "ru.yandex.yandexmaps",
    "app.organicmaps", "com.mapswithme.maps.pro", "com.tomtom.gplay.navapp", "com.baidu.BaiduMap", "com.autonavi.minimap",
  ]);
  function launch(a) {
    if (a.pkg === MK_CAR) return openObd();
    if (a.pkg === MK_MAP) return openMapApp();
    TV.launch(a.pkg);
    if (NAV_APPS.has(a.pkg) || a.category === 6) startTrip();
  }

  /* ---------------- apps, folders and their saved layout ---------------- */
  // layout (saved): entries are an app package, or a folder {id, name, apps: [packages]}.
  // items (shown): {type: "app", app} or {type: "folder", f, apps: [app]} — hidden/uninstalled apps left out.
  let installed = [], layout = [], items = [], appsStamp = -1;
  // Car status is part of the launcher, but it sits with the apps so it opens like one.
  const MK_CAR = "mk.carstatus";
  const MK_CAR_ICON = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3442"/><stop offset="1" stop-color="#11151c"/></linearGradient><linearGradient id="a" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#30D158"/><stop offset=".6" stop-color="#0A84FF"/><stop offset="1" stop-color="#64D2FF"/></linearGradient></defs><rect width="192" height="192" fill="url(#g)"/><path d="M46 132a58 58 0 1 1 100 0" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="15" stroke-linecap="round"/><path d="M46 132a58 58 0 0 1 82-77" fill="none" stroke="url(#a)" stroke-width="15" stroke-linecap="round"/><path d="M96 112l28-34" stroke="#fff" stroke-width="9" stroke-linecap="round"/><circle cx="96" cy="112" r="11" fill="#fff"/></svg>');
  const MK_MAP = "mk.map";
  const MK_MAP_ICON = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f9e78"/><stop offset="1" stop-color="#14604a"/></linearGradient></defs><rect width="192" height="192" rx="44" fill="url(#g)"/><path d="M-6 142C44 132 58 96 96 92s62-26 102-58" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="22"/><path d="M-6 142C44 132 58 96 96 92s62-26 102-58" fill="none" stroke="#ffd873" stroke-width="8" stroke-dasharray="1 17" stroke-linecap="round"/><path d="M96 34l38 100-38-22-38 22z" fill="#fff"/></svg>');
  const mkApps = () => [{ pkg: MK_CAR, label: T("obdTitle"), icon: MK_CAR_ICON, system: true, mk: true }, ...(typeof TV !== "undefined" && TV.route && !SAFE ? [{ pkg: MK_MAP, label: T("mpMk"), icon: MK_MAP_ICON, system: true, mk: true }] : [])];
  function loadApps(reread = true) {
    if (reread) {
      try { appsStamp = TV.appsStamp(); } catch (e) {}
      try { installed = JSON.parse(TV.apps()) || []; } catch (e) { installed = []; }
      installed = installed.filter((a) => a.pkg !== MK_CAR && a.pkg !== MK_MAP).concat(mkApps());
    }
    const hidden = new Set(store.get("home.hidden", []));
    const exclude = new Set(C.homeExclude);
    const visible = installed.filter((a) => !exclude.has(a.package || a.pkg) && !hidden.has(a.pkg));
    const byPkg = Object.fromEntries(visible.map((a) => [a.pkg, a]));
    layout = store.get("home.layout", null) || C.homeOrder.slice();
    const used = new Set();
    items = [];
    for (const e of layout) {
      if (typeof e === "string") {
        if (byPkg[e] && !used.has(e)) { used.add(e); items.push({ type: "app", app: byPkg[e] }); }
      } else if (e && Array.isArray(e.apps)) {
        const apps = e.apps.filter((p) => byPkg[p] && !used.has(p)).map((p) => byPkg[p]);
        apps.forEach((a) => used.add(a.pkg));
        if (apps.length) items.push({ type: "folder", f: e, apps });
      }
    }
    visible.filter((a) => !used.has(a.pkg)).sort((a, b) => a.label.localeCompare(b.label))
      .forEach((a) => items.push({ type: "app", app: a }));
  }
  // Save what is on screen, then rebuild from the saved layout (empty folders disappear).
  // Changes made here don't need the installed apps read again.
  function commit(reread = false) {
    layout = items.map((it) => (it.type === "app" ? it.app.pkg : it.f));
    store.set("home.layout", layout);
    const openId = openItem && openItem.f.id;
    loadApps(reread);
    renderGrid();
    renderDock();
    if (openId) {
      openItem = items.find((it) => it.type === "folder" && it.f.id === openId) || null;
      if (openItem) renderFolder(); else closeFolder();
    }
  }

  const CATEGORY_NAMES = {
    en: { 0: "Games", 1: "Music", 2: "Entertainment", 3: "Photos", 4: "Social", 5: "News", 6: "Navigation", 7: "Productivity" },
    ar: { 0: "ألعاب", 1: "موسيقى", 2: "ترفيه", 3: "صور", 4: "تواصل", 5: "أخبار", 6: "ملاحة", 7: "إنتاجية" },
  };
  function folderNameFor(apps) {
    const vendor = (p) => p.split(".").slice(0, 2).join(".");
    if (apps.every((a) => vendor(a.pkg) === "com.google")) return "Google";
    return CATEGORY_NAMES[lang][apps[0].category] || (lang === "ar" ? "مجلد" : "Folder");
  }

  /* ---------------- app drawer pages ---------------- */
  const G = { vw: 0, vh: 0, cols: 5, rows: 2, per: 10, icon: 116, cellW: 174, cellH: 160, pages: 1 };
  function measure() {
    const vp = $("viewport");
    G.vw = vp.offsetWidth; G.vh = vp.offsetHeight;
    G.rows = Math.max(1, Math.min(5, Math.floor(G.vh / 240)));
    G.icon = Math.round(Math.max(80, Math.min(118, (G.vh / G.rows) * 0.56)));
    G.cellW = Math.round(G.icon * 1.5);
    G.cellH = G.icon + 10 + 26;
    G.cols = Math.max(2, Math.min(10, Math.floor(G.vw / (G.icon * 1.6))));
    G.per = G.cols * G.rows;
    document.documentElement.style.setProperty("--icon", G.icon + "px");
  }

  function artHtml(a) {
    if (!a.icon) return `<div class="art"></div>`;
    // Older apps without an adaptive icon: shown smaller on the grey square, not stretched.
    return `<div class="art${a.small ? " small" : ""}"><img src="${a.icon}" alt="" decoding="async"></div>`;
  }
  function tileHtml(it, i) {
    if (it.type === "app") return `<div class="app" data-i="${i}">${artHtml(it.app)}<div class="name">${escapeHtml(it.app.label)}</div></div>`;
    const minis = it.apps.slice(0, 9).map((a) => `<div class="mini">${a.icon ? `<img src="${a.icon}" alt="" decoding="async">` : ""}</div>`).join("");
    return `<div class="app folder" data-i="${i}"><div class="art"><div class="minis">${minis}</div></div><div class="name">${escapeHtml(it.f.name)}</div></div>`;
  }

  let page = 0;
  function renderGrid() {
    G.pages = Math.max(1, Math.ceil(items.length / G.per));
    let html = "";
    for (let p = 0; p < G.pages; p++) {
      const tiles = items.slice(p * G.per, (p + 1) * G.per).map((it, k) => tileHtml(it, p * G.per + k)).join("");
      html += `<div class="page" style="left:${p * G.vw}px;width:${G.vw}px;` +
        `grid-template-columns:repeat(${G.cols},${G.cellW}px);grid-template-rows:repeat(${G.rows},${G.cellH}px)">${tiles}</div>`;
    }
    $("pages").innerHTML = html;
    $("dots").innerHTML = Array.from({ length: G.pages }, (_, p) => `<button class="dot" data-p="${p}"></button>`).join("");
    $("dots").classList.toggle("one", G.pages < 2);
    view.main.idx = Math.min(view.main.idx, Math.max(0, items.length - 1));
    goPage(Math.min(page, G.pages - 1), false);
    renderFocus();
  }
  function setTrack(offset) {
    $("pages").style.transform = `translate3d(${Math.round(-page * G.vw + offset)}px,0,0)`;
  }
  function goPage(p, glide = true) {
    page = Math.max(0, Math.min(G.pages - 1, p));
    $("pages").classList.toggle("glide", glide);
    setTrack(0);
    [...$("dots").children].forEach((d, i) => d.classList.toggle("on", i === page));
  }

  /* ---------------- drawer open / close ---------------- */
  let fullTimer = null;
  function openDrawer() {
    if (has("drawer-open")) return;
    clearTimeout(fullTimer);
    document.body.classList.remove("drawer-shut");
    document.body.classList.add("drawer-open");
    // Once the drawer covers it, the home page stops being painted at all.
    fullTimer = setTimeout(() => document.body.classList.add("drawer-full"), 360);
    ctx = "main";
    zone = "grid";
    renderFocus();
  }
  function closeDrawer(instant = false) {
    if (!has("drawer-open")) return;
    clearTimeout(fullTimer);
    if (zone === "move") endMove();
    if (openItem) closeFolder();
    if (!$("pop").hidden) closePop();
    document.body.classList.remove("drawer-full");
    document.body.classList.toggle("drawer-shut", instant);
    document.body.classList.remove("drawer-open");
    zone = "grid";
    renderFocus();
  }

  /* ---------------- folder ---------------- */
  let openItem = null, fcols = 4;
  const folderList = () => openItem.apps.map((a) => ({ type: "app", app: a }));
  function renderFolder() {
    // A glass platter over the drawer, up to three rows tall; more rows scroll.
    const main = $("main");
    fcols = Math.max(2, Math.min(G.cols - 1, Math.ceil(Math.sqrt(openItem.apps.length * 1.6))));
    const w = Math.min(main.offsetWidth - 60, fcols * G.cellW + (fcols + 1) * 30 + 40);
    const h = Math.min(main.offsetHeight - 30, 104 + Math.min(3, Math.ceil(openItem.apps.length / fcols)) * (G.cellH + 22) + 34);
    const pl = document.querySelector(".fd-platter");
    pl.style.width = w + "px";
    pl.style.height = h + "px";
    pl.style.left = main.offsetLeft + (main.offsetWidth - w) / 2 + "px";
    pl.style.top = main.offsetTop + (main.offsetHeight - h) / 2 + "px";
    $("fdTitle").textContent = openItem.f.name;
    const g = $("fdGrid");
    g.style.gridTemplateColumns = `repeat(${fcols},${G.cellW}px)`;
    g.style.gridAutoRows = G.cellH + "px";
    g.innerHTML = folderList().map(tileHtml).join("");
    view.folder.idx = Math.min(view.folder.idx, Math.max(0, openItem.apps.length - 1));
    renderFocus();
  }
  function openFolder(it) {
    openItem = it;
    ctx = "folder";
    view.folder.idx = 0;
    renderFolder();
    $("fdScroll").scrollTop = 0;
    document.body.classList.add("folder-open");
  }
  function closeFolder() {
    ctx = "main";
    openItem = null;
    document.body.classList.remove("folder-open");
    renderFocus();
  }

  /* ---------------- focus (keys) and move ---------------- */
  // ctx: which grid ("main" drawer pages or the open "folder").
  // zone: "grid" | "dock" | "pop" (options menu) | "move" | "prompt" (rename dialog open)
  let ctx = "main", zone = "grid", popIdx = 0, popActions = [], dockIdx = 0;
  const view = { main: { idx: 0 }, folder: { idx: 0 } };
  const cur = () => view[ctx];
  const list = () => (ctx === "main" ? items : folderList());
  const tileEl = (c, i) => (c === "main" ? $("pages") : $("fdGrid")).querySelector(`.app[data-i="${i}"]`);
  const dockEls = () => [$("dkWifi"), ...$("dkRecents").children, $("dkSplit"), $("dkSettings"), $("dkDrawer")];
  let lastFocus = null, lastMoving = null;

  function renderFocus() {
    const el = has("drawer-open") ? tileEl(ctx, cur().idx) : null;
    const focus = el && (zone === "grid" || zone === "pop" || zone === "prompt") ? el : null;
    const moving = el && zone === "move" ? el : null;
    if (lastFocus !== focus) { if (lastFocus) lastFocus.classList.remove("focused"); if (focus) focus.classList.add("focused"); lastFocus = focus; }
    if (lastMoving !== moving) { if (lastMoving) lastMoving.classList.remove("moving"); if (moving) moving.classList.add("moving"); lastMoving = moving; }
    dockEls().forEach((d, i) => d.classList.toggle("focused", zone === "dock" && i === dockIdx));
    [...$("popItems").children].forEach((b, i) => b.classList.toggle("focused", i === popIdx));
    $("moveBar").hidden = zone !== "move";
    if (has("keys") && el) {
      if (ctx === "main" && Math.floor(cur().idx / G.per) !== page) goPage(Math.floor(cur().idx / G.per));
      if (ctx === "folder") el.scrollIntoView({ block: "nearest" });
    }
  }

  function moveFocus(dir) {
    const n = list().length;
    if (!n) return;
    const v = cur();
    if (ctx === "folder") {
      const col = v.idx % fcols;
      if (dir === "left" && col > 0) v.idx--;
      else if (dir === "right" && col < fcols - 1 && v.idx + 1 < n) v.idx++;
      else if (dir === "down" && v.idx + fcols < n) v.idx += fcols;
      else if (dir === "up" && v.idx - fcols >= 0) v.idx -= fcols;
      return;
    }
    const p = Math.floor(v.idx / G.per), k = v.idx % G.per, col = k % G.cols, row = Math.floor(k / G.cols);
    if (dir === "left") {
      if (col > 0) v.idx--;
      else if (p > 0) v.idx = (p - 1) * G.per + row * G.cols + G.cols - 1;
      else { zone = "dock"; dockIdx = dockEls().length - 1; }
    } else if (dir === "right") {
      if (col < G.cols - 1 && v.idx + 1 < n) v.idx++;
      else if (p < G.pages - 1) v.idx = Math.min(n - 1, (p + 1) * G.per + row * G.cols);
    } else if (dir === "down") {
      if (row < G.rows - 1 && v.idx + G.cols < n) v.idx += G.cols;
      else if (row < G.rows - 1 && Math.floor((n - 1 - p * G.per) / G.cols) > row) v.idx = n - 1;
    } else if (dir === "up" && row > 0) v.idx -= G.cols;
  }

  // Move mode: shift the app/folder being moved to another place within its grid.
  function moveTo(to) {
    const arr = ctx === "main" ? items : openItem.apps;
    const v = cur(), n = arr.length;
    to = Math.max(0, Math.min(n - 1, to));
    if (to === v.idx) return;
    const [x] = arr.splice(v.idx, 1);
    arr.splice(to, 0, x);
    v.idx = to;
    if (ctx === "main") {
      renderGrid();
      goPage(Math.floor(to / G.per));
    } else {
      // Keep any hidden apps in the folder after the visible ones.
      const shown = new Set(openItem.apps.map((a) => a.pkg));
      openItem.f.apps = openItem.apps.map((a) => a.pkg).concat(openItem.f.apps.filter((p) => !shown.has(p)));
      renderFolder();
    }
    renderFocus();
  }
  function moveByKey(dir) {
    const cols = ctx === "main" ? G.cols : fcols;
    const d = { left: -1, right: 1, up: -cols, down: cols }[dir];
    if (d) moveTo(cur().idx + d);
  }
  function endMove() {
    zone = "grid";
    renderFocus();
    commit();
  }

  /* ---------------- options menu (hold an app) ---------------- */
  const ICON = {
    move: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7l-4 5 4 5M17 7l4 5-4 5M3 12h18"/></svg>',
    hide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6 0 10 7 10 7a17.6 17.6 0 0 1-3.2 3.9M6.6 6.6C3.9 8.4 2 12 2 12s4 7 10 7a9.9 9.9 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
    show: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    rename: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg>',
    ungroup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/><path d="M14 4h6v6M10 20H4v-6"/></svg>',
    keyboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M9 15.5h6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="6" height="18" rx="2"/><path d="M15 12h6M18 9v6"/></svg>',
    unpin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="6" height="18" rx="2"/><path d="M15 12h6"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    split: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2.5" y="4" width="8.5" height="16" rx="2.2"/><rect x="13" y="4" width="8.5" height="16" rx="2.2"/></svg>',
    access: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="4.5" r="2.2"/><path d="M4 8.5l8 1.5 8-1.5.4 1.8-5.4 1.4V15l2 6.2-1.8.6L13 16h-2l-2.2 5.8-1.8-.6L9 15v-3.3L3.6 10.3z"/></svg>',
    mapsPin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
    apps: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="5" r="2.2"/><circle cx="12" cy="5" r="2.2"/><circle cx="19" cy="5" r="2.2"/><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="12" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/></svg>',
  };

  // Above the app (below when there's no room); beside a sidebar app on a landscape screen.
  let popAnchor = null;
  function placePop() {
    const el = popAnchor || tileEl(ctx, cur().idx);
    if (!el) return;
    const pop = $("pop"), st = $("stage").getBoundingClientRect();
    const r = (el.querySelector(".art") || el).getBoundingClientRect();
    const side = !!popAnchor && !!popAnchor.closest("#dock") && !has("portrait");
    pop.classList.toggle("side", side);
    if (side) {
      const cy = (r.top + r.height / 2 - st.top) / S, h = pop.offsetHeight;
      const top = Math.max(14, Math.min(SH - 14 - h, cy - h / 2));
      pop.classList.remove("below");
      // Beside the sidebar: to its right, or to its left when the sidebar is on the right (Arabic).
      pop.style.left = (has("rtl") ? (r.left - st.left) / S - 24 - pop.offsetWidth : (r.right - st.left) / S + 24) + "px";
      pop.style.top = top + "px";
      const tail = pop.querySelector(".pop-tail");
      tail.style.left = "";
      tail.style.top = Math.max(24, Math.min(h - 24, cy - top)) + "px";
      return;
    }
    pop.querySelector(".pop-tail").style.top = "";
    const cx = (r.left + r.width / 2 - st.left) / S;
    const top = (r.top - st.top) / S, bottom = (r.bottom - st.top) / S;
    const w = pop.offsetWidth, h = pop.offsetHeight;
    const left = Math.max(20, Math.min(SW - 20 - w, cx - w / 2));
    const below = top - 24 - h < 10;
    pop.classList.toggle("below", below);
    pop.style.left = left + "px";
    pop.style.top = (below ? bottom + 24 : top - 24 - h) + "px";
    pop.querySelector(".pop-tail").style.left = Math.max(30, Math.min(w - 30, cx - left)) + "px";
  }
  function showPop(actions, anchor = null) {
    popActions = actions;
    popAnchor = anchor;
    $("popItems").innerHTML = actions.map(([t, icon, , cls]) =>
      `<button class="pop-item ${cls || ""}">${icon}<span>${escapeHtml(t)}</span></button>`).join("");
    popIdx = 0;
    zone = "pop";
    document.body.classList.add("popping");
    renderFocus();
    placePop();
    $("pop").hidden = false;
  }
  function closePop() {
    $("pop").hidden = true;
    document.body.classList.remove("popping");
    if (zone === "pop") zone = "grid";
    renderFocus();
  }
  function startMove() {
    closePop();
    zone = "move";
    renderFocus();
  }
  function hideApp(a) {
    store.set("home.hidden", store.get("home.hidden", []).concat(a.pkg));
    closePop();
    commit();
  }
  function showHidden() {
    store.set("home.hidden", []);
    closePop();
    commit();
  }
  function del(a) {
    closePop();
    TV.uninstall(a.pkg); // the system asks to confirm; the list updates when we're back
  }

  function openPop() {
    if (lockedNow()) return;
    const it = list()[cur().idx];
    if (!it) return;
    const hiddenCount = store.get("home.hidden", []).length;
    const actions = [];
    if (it.type === "folder") {
      actions.push([T("rename"), ICON.rename, () => startRename(it)]);
      actions.push([T("move"), ICON.move, startMove]);
      actions.push([T("removeFolder"), ICON.ungroup, () => ungroup(it)]);
    } else if (ctx === "main") {
      const a = it.app;
      actions.push([T("move"), ICON.move, startMove]);
      actions.push([T("addFolder"), ICON.folder, () => folderChoices(a)]);
      actions.push(sidebarAction(a));
      actions.push([T("hide"), ICON.hide, () => hideApp(a)]);
      if (!a.system) actions.push([T("del"), ICON.trash, () => del(a), "danger"]);
    } else {
      const a = it.app;
      actions.push([T("move"), ICON.move, startMove]);
      actions.push([T("moveOut"), ICON.out, () => moveOut(a)]);
      actions.push(sidebarAction(a));
      actions.push([T("hide"), ICON.hide, () => hideApp(a)]);
      if (!a.system) actions.push([T("del"), ICON.trash, () => del(a), "danger"]);
    }
    if (hiddenCount && it.type === "app") actions.push([T("showHidden", hiddenCount), ICON.show, showHidden]);
    showPop(actions);
  }

  // Sidebar: add (replacing one when it's full) or remove; reorder from the sidebar itself.
  function sidebarAction(a) {
    if (inDock(a.pkg)) return [T("removeSidebar"), ICON.unpin, () => { setDock(dockPkgs().filter((p) => p !== a.pkg)); closePop(); }];
    return [T("addSidebar"), ICON.pin, () => {
      const pkgs = dockPkgs();
      if (pkgs.length < C.dockMax) { setDock(pkgs.concat(a.pkg)); return closePop(); }
      const byPkg = Object.fromEntries(installed.map((x) => [x.pkg, x]));
      showPop(pkgs.map((p, i) => [T("replace", byPkg[p] ? byPkg[p].label : p), ICON.pin, () => {
        const next = pkgs.slice(); next[i] = a.pkg; setDock(next); closePop();
      }]));
    }];
  }
  function dockMenu(btn) {
    if (lockedNow()) return;
    const pkgs = dockPkgs(), i = pkgs.indexOf(btn.dataset.pkg);
    if (i < 0) return;
    const swap = (j) => { const next = pkgs.slice(); [next[i], next[j]] = [next[j], next[i]]; setDock(next); closePop(); };
    const portrait = has("portrait"), actions = [];
    // On a portrait screen the sidebar runs along the bottom (right to left in Arabic).
    const back = portrait ? (lang === "ar" ? ["moveRight", ICON.right] : ["moveLeft", ICON.left]) : ["moveUp", ICON.up];
    const fwd = portrait ? (lang === "ar" ? ["moveLeft", ICON.left] : ["moveRight", ICON.right]) : ["moveDown", ICON.down];
    if (i > 0) actions.push([T(back[0]), back[1], () => swap(i - 1)]);
    if (i < pkgs.length - 1) actions.push([T(fwd[0]), fwd[1], () => swap(i + 1)]);
    actions.push([T("removeSidebar"), ICON.unpin, () => { setDock(pkgs.filter((p) => p !== btn.dataset.pkg)); closePop(); }, "danger"]);
    showPop(actions, btn);
  }

  // "Add to Folder": a new folder in this app's place, or any existing folder.
  function folderChoices(a) {
    const folders = items.filter((x) => x.type === "folder");
    showPop([
      [T("newFolder"), ICON.plus, () => newFolder(a)],
      ...folders.map((f) => [f.f.name, ICON.folder, () => addToFolder(a, f)]),
    ]);
  }
  function newFolder(a) {
    const i = items.findIndex((x) => x.type === "app" && x.app.pkg === a.pkg);
    const f = { id: "f" + Date.now().toString(36), name: folderNameFor([a]), apps: [a.pkg] };
    items[i] = { type: "folder", f, apps: [a] };
    closePop();
    commit();
  }
  function addToFolder(a, folder) {
    items = items.filter((x) => !(x.type === "app" && x.app.pkg === a.pkg));
    folder.f.apps = folder.f.apps.filter((p) => p !== a.pkg).concat(a.pkg);
    view.main.idx = Math.max(0, items.indexOf(folder));
    closePop();
    commit();
  }
  function moveOut(a) {
    const folder = openItem;
    folder.f.apps = folder.f.apps.filter((p) => p !== a.pkg);
    items.splice(items.indexOf(folder) + 1, 0, { type: "app", app: a });
    closePop();
    commit();
  }
  function ungroup(folder) {
    items.splice(items.indexOf(folder), 1, ...folder.apps.map((a) => ({ type: "app", app: a })));
    closePop();
    commit();
  }

  // Rename: one-tap names in the menu, or "Type a Name…" for the keyboard.
  const NAME_IDEAS = {
    en: ["Navigation", "Music", "Islamic", "Phone", "Entertainment", "Tools"],
    ar: ["الملاحة", "الموسيقى", "إسلامي", "الهاتف", "الترفيه", "أدوات"],
  };
  function startRename(folder) {
    const rename = (name) => { folder.f.name = name; closePop(); commit(); };
    showPop([
      [T("typeName"), ICON.keyboard, () => {
        closePop();
        zone = "prompt"; // the native dialog has the keys until it closes
        window.onPrompt = (text) => {
          zone = "grid";
          if (text && text.trim()) { folder.f.name = text.trim().slice(0, 24); commit(); } else renderFocus();
        };
        TV.promptText(T("folderName"), folder.f.name);
      }],
      ...NAME_IDEAS[lang].filter((n) => n !== folder.f.name).map((n) => [n, ICON.rename, () => rename(n)]),
    ]);
  }

  /* ---------------- touch ---------------- */
  // Tap opens, hold opens the menu, swipe sideways turns the page. In move mode, drag the
  // jiggling app (hold it at an edge to change page) or tap where it should go.
  let press = null, edgeTimer = null, frame = 0, pending = null;
  const keysOff = () => document.body.classList.remove("keys");

  function nearestTile(c, x, y, skip) {
    let best = null, bestD = Infinity;
    const root = c === "main" ? $("pages").children[page] : $("fdGrid");
    if (!root) return null;
    for (const el of root.querySelectorAll(".app")) {
      if (el === skip) continue;
      const r = el.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      if (d < bestD) { bestD = d; best = el; }
    }
    return best;
  }

  function onDown(e, c) {
    if (e.button > 0 || zone === "prompt" || press) return;
    keysOff();
    const el = e.target.closest(".app");
    const i = el ? +el.dataset.i : -1;
    press = { c, el, i, x0: e.clientX, y0: e.clientY, t0: performance.now(), mode: null, long: false, id: e.pointerId };
    if (zone === "move") {
      if (el && c === ctx && i === cur().idx) { press.mode = "drag"; el.classList.add("lifted"); }
      return;
    }
    if (!el) return;
    el.classList.add("pressed");
    press.timer = setTimeout(() => {
      if (!press || press.el !== el || press.mode) return;
      press.long = true;
      el.classList.remove("pressed");
      ctx = c; cur().idx = i;
      openPop();
    }, LONG_PRESS_MS);
  }

  // Finger movement is applied once per frame.
  function onMove(e) {
    if (!press || e.pointerId !== press.id) return;
    pending = e;
    if (!frame) frame = requestAnimationFrame(applyMove);
  }
  function applyMove() {
    frame = 0;
    const e = pending;
    if (!press || !e) return;
    const dx = (e.clientX - press.x0) / S, dy = (e.clientY - press.y0) / S;
    if (press.mode === "drag") {
      press.el.style.transform = `translate3d(${dx}px,${dy}px,0) scale(1.12)`;
      dragEdge(e);
      return;
    }
    if (!press.mode && Math.hypot(dx, dy) > 10) {
      clearTimeout(press.timer);
      if (press.el) press.el.classList.remove("pressed");
      if (press.long) return;
      press.mode = press.c === "main" && Math.abs(dx) > Math.abs(dy) ? "swipe" : "scroll";
      if (press.mode === "swipe") { $("pages").classList.remove("glide"); press.x0 = e.clientX; }
      return;
    }
    if (press.mode === "swipe") {
      const atEnd = (page === 0 && dx > 0) || (page === G.pages - 1 && dx < 0);
      setTrack(atEnd ? dx / 3 : dx);
      press.vx = (e.clientX - (press.lx || press.x0)) / Math.max(1, performance.now() - (press.lt || press.t0));
      press.lx = e.clientX; press.lt = performance.now();
    }
  }

  function onUp(e) {
    if (!press || e.pointerId !== press.id) return;
    const p = press;
    press = null;
    cancelAnimationFrame(frame); frame = 0;
    clearTimeout(p.timer);
    clearTimeout(edgeTimer); edgeTimer = null;
    if (p.el) p.el.classList.remove("pressed");
    const dx = (e.clientX - p.x0) / S;
    if (p.mode === "swipe") {
      const v = (p.vx || 0) / S; // stage units per ms
      let to = page;
      if ((dx < -G.vw * 0.18 || v < -0.35) && page < G.pages - 1) to++;
      else if ((dx > G.vw * 0.18 || v > 0.35) && page > 0) to--;
      goPage(to);
      return;
    }
    if (p.mode === "drag") {
      p.el.classList.remove("lifted");
      p.el.style.transform = "";
      const target = nearestTile(p.c, e.clientX, e.clientY, p.el);
      if (target && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 20 * S) moveTo(+target.dataset.i);
      return;
    }
    if (p.long || p.mode || e.type === "pointercancel") return;
    if (zone === "move") {
      // Tap a place (or an app) in the same grid to move the jiggling app there.
      if (p.c !== ctx) return;
      const target = p.el || nearestTile(p.c, e.clientX, e.clientY);
      if (target) moveTo(+target.dataset.i);
      return;
    }
    if (!p.el) return;
    ctx = p.c; cur().idx = p.i;
    activate();
  }

  // Holding the dragged app at the left/right edge turns the page and takes it along.
  function dragEdge(e) {
    if (press.c !== "main") return;
    const r = $("viewport").getBoundingClientRect();
    const edge = 70 * S;
    const dir = e.clientX < r.left + edge ? -1 : e.clientX > r.right - edge ? 1 : 0;
    if (!dir) { clearTimeout(edgeTimer); edgeTimer = null; return; }
    if (edgeTimer) return;
    edgeTimer = setTimeout(() => {
      edgeTimer = null;
      const to = page + dir;
      if (!press || press.mode !== "drag" || to < 0 || to * G.per >= items.length + (dir > 0 ? G.per : 0)) return;
      press = null;
      moveTo(dir > 0 ? Math.min(items.length - 1, to * G.per) : to * G.per + G.per - 1);
    }, 600);
  }

  function activate() {
    const it = list()[cur().idx];
    if (!it) return;
    if (it.type === "folder") openFolder(it);
    else launch(it.app);
  }

  function bindGrid(el, c) {
    el.addEventListener("pointerdown", (e) => onDown(e, c));
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  }
  bindGrid($("viewport"), "main");
  bindGrid($("fdGrid"), "folder");
  // A finger lifted outside the grid (slid onto the dock) still ends the press.
  addEventListener("pointerup", (e) => press && onUp(e));

  $("folder").addEventListener("pointerdown", (e) => {
    if (e.target === $("folder") && zone !== "prompt") { if (zone === "move") endMove(); closeFolder(); }
  });
  $("scrim").addEventListener("pointerdown", (e) => { e.preventDefault(); closePop(); });
  $("popItems").addEventListener("click", (e) => {
    const b = e.target.closest(".pop-item");
    if (!b) return;
    const a = popActions[[...$("popItems").children].indexOf(b)];
    if (a) a[2]();
  });
  $("moveDone").addEventListener("click", endMove);
  $("dots").addEventListener("click", (e) => { const d = e.target.closest(".dot"); if (d) goPage(+d.dataset.p); });
  $("drClose").addEventListener("click", () => closeDrawer());

  // Dock
  // Sidebar apps: tap opens, hold for Move Up / Move Down / Remove.
  let dockHold = null, dockHeld = false;
  $("dkRecents").addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".recent");
    if (!b || zone === "prompt") return;
    dockHeld = false;
    clearTimeout(dockHold);
    dockHold = setTimeout(() => { dockHeld = true; if (zone === "move") endMove(); dockMenu(b); }, LONG_PRESS_MS);
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) $("dkRecents").addEventListener(ev, () => clearTimeout(dockHold));
  $("dkRecents").addEventListener("click", (e) => {
    const b = e.target.closest(".recent");
    if (!b || dockHeld) return;
    const a = installed.find((x) => x.pkg === b.dataset.pkg);
    if (a) launch(a);
  });
  $("dkWifi").addEventListener("click", () => TV.openWifiSettings());
  $("dkSettings").addEventListener("click", () => settingsMenu($("dkSettings")));
  $("dkDrawer").addEventListener("click", () => (has("drawer-open") ? closeDrawer() : openDrawer()));
  // Tap the azkar card for the next dhikr (or to leave the travel dua).
  $("azkar").addEventListener("click", () => {
    if (travelUntil > Date.now()) { travelUntil = 0; restoreAzkarTitle(); showDhikr(); return; }
    azIndex++;
    showDhikr();
  });

  /* ---------------- keys: steering-wheel buttons, rotary knob, keyboard ---------------- */
  const KEYS = {
    37: "left", 38: "up", 39: "right", 40: "down", 13: "ok", 23: "ok", 66: "ok",
    27: "back", 8: "back", 4: "back", 82: "options", 93: "options",
  };
  const NAMED = { ArrowLeft: "left", ArrowUp: "up", ArrowRight: "right", ArrowDown: "down", Enter: "ok", Escape: "back", GoBack: "back", ContextMenu: "options" };
  let okDownAt = 0, longTimer = null, longFired = false;

  document.addEventListener("keydown", (e) => {
    if (zone === "prompt") return;
    const k = NAMED[e.key] || KEYS[e.keyCode];
    if (!k) return;
    e.preventDefault();
    document.body.classList.add("keys");
    if (k === "ok") {
      // Holding OK opens the menu, like holding a finger on the icon.
      if (okDownAt) {
        if (!longFired && zone === "grid" && has("drawer-open") && Date.now() - okDownAt > 300) { clearTimeout(longTimer); longFired = true; openPop(); }
        return;
      }
      okDownAt = Date.now();
      longFired = false;
      if (zone === "grid" && has("drawer-open")) longTimer = setTimeout(() => { longFired = true; openPop(); }, LONG_PRESS_MS + 150);
      return;
    }
    handle(k);
  });
  document.addEventListener("keyup", (e) => {
    if (zone === "prompt") return;
    const k = NAMED[e.key] || KEYS[e.keyCode];
    if (k !== "ok") return;
    e.preventDefault();
    if (!okDownAt) return; // release of a press we didn't see start (e.g. Enter that closed rename)
    clearTimeout(longTimer);
    const wasLong = longFired;
    okDownAt = 0;
    longFired = false;
    if (!wasLong) handle("ok");
  });

  function handle(k) {
    if (zone === "grid" && !has("drawer-open")) zone = "dock"; // home: the keys move along the dock
    if (zone === "grid") {
      if (k === "ok") activate();
      else if (k === "options") openPop();
      else if (k === "back") {
        if (ctx === "folder") return closeFolder();
        return closeDrawer();
      } else moveFocus(k);
    } else if (zone === "dock") {
      const els = dockEls(), portrait = has("portrait");
      const prev = portrait ? "left" : "up", next = portrait ? "right" : "down", out = portrait ? "up" : "right";
      if (k === prev) dockIdx = Math.max(0, dockIdx - 1);
      else if (k === next) dockIdx = Math.min(els.length - 1, dockIdx + 1);
      else if ((k === out || k === "back") && has("drawer-open")) zone = "grid";
      else if (k === "back") dockIdx = els.length - 1;
      else if (k === "ok" && els[dockIdx]) { const el = els[dockIdx]; el.click(); if (el === $("dkDrawer") && has("drawer-open")) zone = "grid"; }
    } else if (zone === "pop") {
      if (k === "left" || k === "up") popIdx = Math.max(0, popIdx - 1);
      else if (k === "right" || k === "down") popIdx = Math.min(popActions.length - 1, popIdx + 1);
      else if (k === "back") return closePop();
      else if (k === "ok") return popActions[popIdx][2]();
    } else if (zone === "move") {
      if (k === "ok" || k === "back" || k === "options") return endMove();
      moveByKey(k);
    }
    renderFocus();
  }

  /* ---------------- time and Sharjah prayer times ---------------- */
  const DATE_OPTS = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
  let dateFmt = new Intl.DateTimeFormat("en-GB", DATE_OPTS);
  let hijriFmt;
  try { hijriFmt = new Intl.DateTimeFormat("ar-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric" }); } catch (e) {}
  let today = null, tomorrow = null, lastDay = -1, lastMinute = -1;
  const now = () => new Date(Date.now() + (C.previewShiftMinutes || 0) * 60000);

  function tick() {
    const t = now();
    if (t.getDate() !== lastDay) {
      lastDay = t.getDate();
      today = prayerTimes(t, C);
      const n = new Date(t); n.setDate(n.getDate() + 1);
      tomorrow = prayerTimes(n, C);
      $("pDate").textContent = dateFmt.format(t);
      $("pHijri").textContent = hijriFmt ? hijriFmt.format(t) : "";
      $("prList").innerHTML = D.PRAYERS.map(([k, en, ar]) =>
        `<li data-k="${k}"><span class="en">${en}</span><span class="ar">${ar}</span><span class="tm">${D.hm(today[k])} <small>${ampm(today[k])}</small></span></li>`).join("");
      renderPlace();
      scheduleAlerts(t);
      lastMinute = -1;
    }
    renderAzProgress();
    checkAzkarPeriod(t);
    if (t.getMinutes() === lastMinute) return; // everything below changes once a minute
    lastMinute = t.getMinutes();
    $("clock").textContent = $("pTime").textContent = D.hm(t);
    $("clockAmpm").textContent = $("pAmpm").textContent = ampm(t);
    const next = D.nextPrayer(t, today, tomorrow);
    for (const li of $("prList").children) {
      const k = li.dataset.k;
      li.classList.toggle("next", k === next.key);
      li.classList.toggle("past", today[k] <= t && k !== next.key);
    }
    $("prNext").textContent = T("next", lang === "ar" ? PRAYER_AR[next.key] : next.name, next.minutes);
    renderAlert(t);
    autoNight(t);
    $("chips").innerHTML = D.dayReminders(t, today, C).map((c) => `<div class="chip">${c}</div>`).join("");
    updateNetwork();
  }

  /* ---------------- prayer times follow the car ---------------- */
  const PIN = '<svg class="pin" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>';
  function renderPlace() {
    $("prLabel").innerHTML = (C.location === "gps" && C.located ? PIN : "") + escapeHtml(C.city ? T("prayerTimes", C.city) : T("prayerTimesNoCity"));
  }
  // New GPS positions are saved by the app; check once a minute and recompute when the car has moved.
  function checkCarLocation() {
    if (C.location !== "gps") return;
    let loc = null;
    try { loc = JSON.parse(TV.carLocation()); } catch (e) {}
    if (loc && window.applyCarLocation(C, loc)) { lastDay = -1; tick(); }
  }

  /* ---------------- silent prayer banner ---------------- */
  // On the home screen: a soft glass banner, no sound. In other apps: the same words as a silent
  // notification banner, scheduled with the system (PrayerAlert.java).
  const MOSQUE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5c.3 1.6 1.3 2.6 2.6 3.4C16.4 7 17.5 8.5 17.5 10.5V11h-11v-.5c0-2 1.1-3.5 2.9-4.6 1.3-.8 2.3-1.8 2.6-3.4zM5 12.5h14V21h-4.5v-4a2.5 2.5 0 0 0-5 0v4H5zM2 9.5a1 1 0 0 1 2 0V21H2zm18 0a1 1 0 0 1 2 0V21h-2z"/></svg>';
  const PRAYER_AR = { fajr: "الفجر", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء" };
  const arMinutes = (n) => n === 1 ? "دقيقة واحدة" : n === 2 ? "دقيقتان"
    : `${D.toArabicDigits(n)} ${n <= 10 ? "دقائق" : "دقيقة"}`;
  // [Arabic line, second line]: English, or the time in Arabic for the Arabic interface.
  const at2 = (t) => (lang === "ar" ? `الساعة ${D.hm(t)} ${ampm(t)}` : null);
  const soonText = (k, en, mins, t) => [`باقٍ ${arMinutes(mins)} على صلاة ${PRAYER_AR[k]}`, at2(t) || `${en} in ${mins} minute${mins === 1 ? "" : "s"} · ${D.hm(t)} ${D.ampm(t)}`];
  const nowText = (k, en, t) => [`حان الآن موعد صلاة ${PRAYER_AR[k]}`, at2(t) || `It's time for ${en} prayer · ${D.hm(t)} ${D.ampm(t)}`];
  let alertKey = "", alertShut = "";
  // The X on a notice: the prayer banner stays closed until the next prayer's.
  const CLOSE_X = '<button class="nx" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  function renderAlert(t) {
    const pa = C.prayerAlert, el = $("alert");
    let lines = null, mode = "", key = "", pk = "";
    for (const [k, en] of D.PRAYERS) {
      if (!PRAYER_AR[k]) continue;
      const at = today[k], diff = at - t;
      if (diff > 0 && diff <= pa.minutesBefore * 60000) {
        const mins = Math.ceil(diff / 60000);
        lines = soonText(k, en, mins, at); mode = "soon"; key = k + mins; pk = k;
      } else if (diff <= 0 && -diff < pa.minutesAfter * 60000) {
        lines = nowText(k, en, at); mode = "now"; key = k + "now"; pk = k;
      }
    }
    if (pk && alertShut && pk + lastDay !== alertShut) alertShut = "";
    if (!pa.enabled || !lines || (alertShut && pk + lastDay === alertShut)) { el.hidden = true; alertKey = ""; return; }
    if (key === alertKey) return;
    alertKey = key;
    el.classList.toggle("now", mode === "now");
    placeAlert();
    el.innerHTML = `<div class="al-icon">${MOSQUE}</div><div class="al-text"><div class="al-ar" dir="rtl">${lines[0]}</div><div class="al-en">${lines[1]}</div></div>${CLOSE_X}`;
    el.dataset.p = pk + lastDay;
    el.hidden = false;
  }
  function scheduleAlerts(t) {
    const pa = C.prayerAlert;
    if (!pa.enabled) { try { TV.schedulePrayerAlerts("[]"); } catch (e) {} return; }
    const list = [];
    for (const day of [today, tomorrow]) {
      for (const [k, en] of D.PRAYERS) {
        if (!PRAYER_AR[k]) continue;
        const at = day[k];
        const soon = soonText(k, en, pa.minutesBefore, at), now = nowText(k, en, at);
        list.push({ at: +at - pa.minutesBefore * 60000, title: soon[0], text: soon[1], minutes: pa.minutesBefore });
        list.push({ at: +at, title: now[0], text: now[1], minutes: pa.minutesAfter });
      }
    }
    try { TV.schedulePrayerAlerts(JSON.stringify(list.filter((a) => a.at > +t))); } catch (e) {}
  }

  /* ---------------- azkar widget ---------------- */
  // Morning, general or evening azkar by the time of day; each dhikr stays long enough to read.
  let azPeriod = null, azIndex = 0, azTimer = null, azStart = 0, azDwell = 0;
  function periodFor(t) {
    const h = t.getHours(), a = C.azkar;
    if (h >= a.morningFrom && h < a.generalFrom) return "morning";
    if (h >= a.generalFrom && h < a.eveningFrom) return "general";
    return "evening";
  }
  function checkAzkarPeriod(t) {
    const p = periodFor(t);
    if (p === azPeriod) return;
    azPeriod = p; azIndex = 0;
    const set = AZKAR[p];
    $("azTitle").textContent = set.title;
    $("azSub").textContent = set.subtitle;
    showDhikr(false);
  }
  function restoreAzkarTitle() {
    const set = AZKAR[azPeriod];
    $("azTitle").textContent = set.title;
    $("azSub").textContent = set.subtitle;
  }
  const REPEAT_AR = { 1: "مرة واحدة", 2: "مرتان", 3: "ثلاث مرات", 4: "أربع مرات", 7: "سبع مرات", 10: "عشر مرات", 100: "مائة مرة" };
  function showDhikr(animate = true) {
    if (travelUntil > Date.now()) return renderTravel();
    $("azkar").classList.remove("travel");
    const list = AZKAR[azPeriod].items;
    azIndex = (azIndex + list.length) % list.length;
    const item = list[azIndex];
    const body = $("azBody");
    const apply = () => {
      body.textContent = item.t;
      $("azRepeat").textContent = item.n > 1 ? REPEAT_AR[item.n] || `${item.n} مرات` : "";
      $("azCount").textContent = `${azIndex + 1} / ${list.length}`;
      fitAzkarText();
      body.classList.remove("fade");
    };
    if (animate) { body.classList.add("fade"); setTimeout(apply, 450); } else apply();
    azDwell = Math.min(75, Math.max(14, 6 + item.t.length * 0.09)) * 1000;
    azStart = Date.now();
    renderAzProgress();
    clearTimeout(azTimer);
    azTimer = setTimeout(() => { azIndex++; showDhikr(); }, azDwell);
  }
  // Moved once a second, not animated continuously, so the screen rests between updates.
  function renderAzProgress() {
    const pct = azDwell ? Math.min(1, (Date.now() - azStart) / azDwell) : 0;
    $("azBar").style.transform = `scaleX(${pct.toFixed(3)})`;
  }
  function fitAzkarText() {
    const body = $("azBody");
    if (!body.textContent) return;
    let size = 44;
    body.style.fontSize = size + "px";
    while (size > 22 && body.scrollHeight > body.clientHeight + 2) {
      size -= 2;
      body.style.fontSize = size + "px";
    }
  }

  /* ---------------- day / eye comfort / night ---------------- */
  // Day (normal), eye comfort (warmer, dimmer) or night (warmest, darkest): the page gets a warm dark
  // layer and the backlight is lowered while the home screen is in front (some head units ignore
  // that; the layer still works). Night comes on by itself at Maghrib and day at sunrise; a tap on
  // the buttons wins until the next sunrise or Maghrib.
  const BRIGHTNESS = [-1, 0.35, 0.08];
  let comfort = 0;
  function setComfort(level, save = true) {
    comfort = Math.max(0, Math.min(2, level));
    document.body.classList.remove("comfort-1", "comfort-2");
    if (comfort) document.body.classList.add("comfort-" + comfort);
    [...$("modeSeg").children].forEach((b) => b.classList.toggle("on", +b.dataset.m === comfort));
    try { TV.setBrightness(BRIGHTNESS[comfort]); } catch (e) {}
    if (save) store.set("car.comfort", comfort);
  }
  $("modeSeg").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) { e.stopPropagation(); setComfort(+b.dataset.m); }
  });
  function autoNight(t) {
    if (!C.nightAuto || !today) return;
    const period = t >= today.maghrib || t < today.sunrise ? "night" : "day";
    const last = store.get("car.period", null);
    if (last === period) return;
    store.set("car.period", period);
    setComfort(period === "night" ? C.nightLevel : 0);
    if (last) toast(T(period === "night" ? "nightOn" : "dayOn")); // not on the very first start
  }

  /* ---------------- favorite places, in Google Maps only ---------------- */
  // Home and Work: navigate to the places saved as Home and Work in your Google Maps (hold to use
  // another place instead: where the car is now, or a typed address).
  // Mosque and petrol: the nearest ones around the car. Each opens Google Maps and starts a trip.
  const near = () => `${C.latitude},${C.longitude}`;
  function maps(uri) {
    let ok = false;
    try { ok = TV.openMaps(uri); } catch (e) {}
    if (!ok) return toast(T("noMaps"));
    startTrip();
  }
  const favs = () => store.get("car.favs", {});
  function setFav(f, place) {
    const all = favs();
    if (place) all[f] = place; else delete all[f];
    store.set("car.favs", all);
    renderFavs();
  }
  function renderFavs() {
    const all = favs();
    document.querySelectorAll(".dv-fav").forEach((b) => b.classList.toggle("custom", !!all[b.dataset.f]));
  }
  function favTap(b) {
    const f = b.dataset.f;
    if (f === "qibla") return openQibla();
    if (f === "places") return placesMenu(b);
    // On the launcher's own map: to the place saved for this button; without one, the nearest
    // mosques or petrol stations, or how to choose Home or Work.
    if (ownOn()) {
      const q = favs()[f];
      if (q) return navTo(Object.assign({ name: T(f), fav: f }, q));
      if (f === "mosque" || f === "fuel") return ownThen(() => ownNear(f));
      return favMenu(b);
    }
    if (f === "mosque") return maps(`geo:${near()}?q=${encodeURIComponent("mosque")}`);
    if (f === "fuel") return maps(`geo:${near()}?q=${encodeURIComponent("petrol station")}`);
    const p = favs()[f];
    // With the live map: navigate in the widget to the address set for Home / Work (Google
    // doesn't share the places saved in your account with other apps; hold the button to set it).
    if (mapS.api === "ready") {
      if (p) { setScreen(1); return navigate(p.addr ? p.addr : { lat: p.lat, lng: p.lon }, T(f)); }
      toast(T("setPlaceFirst", T(f)));
      return favMenu(b);
    }
    // Directions in Google Maps to the places saved as Home and Work in your account (its
    // directions link understands those two labels; a plain search for "Home" doesn't).
    if (!p) {
      // Google Maps' own Home / Work shortcuts (as when you hold its icon) go to the places saved
      // in your account; the launcher, as Home app, may start them.
      let ok = false;
      try { ok = TV.mapsShortcut(f); } catch (e) {}
      if (ok) return startTrip();
      return maps(`https://www.google.com/maps/dir/?api=1&destination=${f === "home" ? "Home" : "Work"}&travelmode=driving&dir_action=navigate`);
    }
    maps("google.navigation:q=" + (p.addr ? encodeURIComponent(p.addr) : `${p.lat},${p.lon}`));
  }
  function favMenu(b) {
    const f = b.dataset.f;
    const mk = ownOn();
    if (f === "qibla" || f === "places" || (!mk && f !== "home" && f !== "work")) return;
    const saved = favs()[f];
    if (!mk && lockedNow()) return; // the own map and its buttons also work while driving (the owner's choice)
    const actions = [];
    if (mk) {
      if (f === "mosque" || f === "fuel") actions.push([T("mkNearest"), b.querySelector("svg").outerHTML, () => { closePop(); ownThen(() => ownNear(f)); }]);
      actions.push([T("mkPickFind"), ICON.keyboard, () => { closePop(); ownPick(f, true); }]);
      actions.push([T("mkPickMap"), ICON.mapsPin, () => { closePop(); ownPick(f); }]);
    }
    actions.push([T("setHere"), ICON.pin, () => {
      closePop();
      if (C.location !== "gps" || !C.located) return toast(T("noFix"));
      setFav(f, { lat: +C.latitude.toFixed(6), lon: +C.longitude.toFixed(6) });
      toast(T("saved", T(f)));
    }]);
    if (mk) {
      if (saved) actions.push([T("clear"), ICON.trash, () => { closePop(); setFav(f, null); toast(T("mkCleared", T(f))); }]);
      return showPop(actions, b);
    }
    actions.push([T("typeAddress"), ICON.keyboard, () => {
      closePop();
      zone = "prompt";
      window.onPrompt = (text) => {
        zone = "grid";
        if (text && text.trim()) { setFav(f, { addr: text.trim() }); toast(T("saved", T(f))); }
      };
      TV.promptText(T(f + "Address"), (favs()[f] || {}).addr || "");
    }]);
    if (favs()[f]) actions.push([T(f === "home" ? "mapsHome" : "mapsWork"), ICON.mapsPin, () => { setFav(f, null); closePop(); }]);
    showPop(actions, b);
  }
  // On the Drive screen's map: tap to go; hold Home or Work to use another place.
  let favHold = null, favHeld = false;
  const bar = document.querySelector(".dv-bar");
  bar.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".dv-fav");
    if (!b) return;
    favHeld = false;
    clearTimeout(favHold);
    favHold = setTimeout(() => { favHeld = true; favMenu(b); }, LONG_PRESS_MS);
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) bar.addEventListener(ev, () => clearTimeout(favHold));
  bar.addEventListener("click", (e) => {
    const b = e.target.closest(".dv-fav");
    if (b && !favHeld) favTap(b);
  });
  $("qiblaBtn").addEventListener("click", (e) => { e.stopPropagation(); openQibla(); });

  /* ---------------- Qibla compass ---------------- */
  // The direction of the Kaaba from the car. The dial turns with the car: from the head unit's
  // compass when it has one, otherwise from the GPS direction of travel once the car is moving;
  // standing still without a compass, north is up.
  const KAABA = [21.4225, 39.8262], rad = Math.PI / 180;
  function qiblaBearing(lat, lon) {
    const f1 = lat * rad, f2 = KAABA[0] * rad, dl = (KAABA[1] - lon) * rad;
    const b = Math.atan2(Math.sin(dl), Math.cos(f1) * Math.tan(f2) - Math.sin(f1) * Math.cos(dl)) / rad;
    return (b + 360) % 360;
  }
  function makkahKm(lat, lon) {
    const f1 = lat * rad, f2 = KAABA[0] * rad, df = f2 - f1, dl = (KAABA[1] - lon) * rad;
    const a = Math.sin(df / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
    return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }
  const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  let compass = null, compassAt = 0, qbTimer = null, roseAngle = 0;
  function onOrientation(e) {
    if (e.alpha == null || (e.type === "deviceorientation" && !e.absolute)) return;
    compass = (360 - e.alpha) % 360;
    compassAt = Date.now();
  }
  function heading() {
    if (Date.now() - compassAt < 2000) return compass;
    let m = null;
    try { m = JSON.parse(TV.carMotion()); } catch (e) {}
    if (m && m.bearing >= 0 && m.speed > 2 && Date.now() - m.at < 10000) return m.bearing; // moving > 7 km/h
    return null;
  }
  function updateQibla() {
    const q = qiblaBearing(C.latitude, C.longitude), h = heading();
    // Turn the dial the short way round, so it never spins a full circle at north.
    const target = h == null ? 0 : -h;
    roseAngle += ((target - roseAngle) % 360 + 540) % 360 - 180;
    $("qbRose").style.transform = `rotate(${roseAngle.toFixed(1)}deg)`;
    $("qbKaaba").setAttribute("transform", `rotate(${q.toFixed(1)} 100 100)`);
    const deg = Math.round(q);
    if (h == null) {
      $("qbMain").textContent = T("fromNorth", deg, COMPASS[Math.round(q / 45) % 8]);
      $("qbSub").textContent = T("driveHint");
    } else {
      const d = Math.round(((q - h) % 360 + 540) % 360 - 180);
      $("qbMain").textContent = Math.abs(d) <= 10 ? T("ahead") : Math.abs(d) >= 160 ? T("behind")
        : d > 0 ? T("turnRight", d) : T("turnLeft", -d);
      $("qbSub").textContent = T("makkah", makkahKm(C.latitude, C.longitude).toLocaleString("en"));
    }
  }
  function openQibla() {
    if (!$("qbTicks").childElementCount) {
      let ticks = "";
      for (let a = 0; a < 360; a += 10) ticks += `<line x1="100" y1="${a % 90 ? 12 : 10}" x2="100" y2="${a % 90 ? 18 : 22}" transform="rotate(${a} 100 100)"/>`;
      $("qbTicks").innerHTML = ticks;
    }
    addEventListener("deviceorientationabsolute", onOrientation);
    addEventListener("deviceorientation", onOrientation);
    document.body.classList.add("qibla-open");
    updateQibla();
    clearInterval(qbTimer);
    qbTimer = setInterval(updateQibla, 500);
  }
  function closeQibla() {
    document.body.classList.remove("qibla-open");
    clearInterval(qbTimer);
    removeEventListener("deviceorientationabsolute", onOrientation);
    removeEventListener("deviceorientation", onOrientation);
  }
  $("qbClose").addEventListener("click", closeQibla);
  $("qibla").addEventListener("pointerdown", (e) => { if (e.target === $("qibla")) closeQibla(); });

  /* ---------------- travel dua ---------------- */
  // When a trip starts (a navigation app opened from here), the azkar card shows the travel dua for
  // 15 minutes (tap it to go back to the azkar), and a silent banner shows it over the map. At most
  // once an hour, so short stops don't repeat it.
  const TRAVEL_DUA = "اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، ﴿سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ ۝ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ﴾، " +
    "اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ، " +
    "اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ، وَالْخَلِيفَةُ فِي الأَهْلِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ وَعْثَاءِ السَّفَرِ، وَكَآبَةِ الْمَنْظَرِ، وَسُوءِ الْمُنْقَلَبِ فِي الْمَالِ وَالأَهْلِ";
  const TRAVEL_MS = 15 * 60000;
  let travelUntil = 0;
  function startTrip() {
    if (Date.now() - store.get("car.duaAt", 0) < 60 * 60000) return;
    store.set("car.duaAt", Date.now());
    travelUntil = Date.now() + TRAVEL_MS;
    showDhikr(false);
    try { TV.notifyTravelDua("دعاء السفر", TRAVEL_DUA); } catch (e) {}
  }
  function renderTravel() {
    $("azkar").classList.add("travel");
    $("azTitle").textContent = "دعاء السفر";
    $("azSub").textContent = T("travel");
    $("azCount").textContent = "";
    $("azRepeat").textContent = "";
    $("azBody").textContent = TRAVEL_DUA;
    $("azBody").classList.remove("fade");
    fitAzkarText();
    azStart = travelUntil - TRAVEL_MS;
    azDwell = TRAVEL_MS;
    renderAzProgress();
    clearTimeout(azTimer);
    azTimer = setTimeout(() => { travelUntil = 0; azPeriod = null; checkAzkarPeriod(now()); }, Math.max(0, travelUntil - Date.now()));
  }

  /* ---------------- split screen: two apps side by side ---------------- */
  // The Split button in the sidebar lists your saved pairs (e.g. Google Maps + YouTube); "New Pair"
  // picks two apps. Android opens them side by side, the first on the left.
  const MAX_PAIRS = 6;
  const pairs = () => store.get("car.pairs", []);
  const appByPkg = (p) => installed.find((a) => a.pkg === p);
  const pairName = ([a, b]) => `${(appByPkg(a) || { label: a }).label} + ${(appByPkg(b) || { label: b }).label}`;
  function splitMenu() {
    const list = pairs().filter(([a, b]) => appByPkg(a) && appByPkg(b));
    const actions = list.map((p) => [pairName(p), ICON.split, () => { closePop(); openPair(p); }]);
    actions.push([T("newPair"), ICON.plus, () => { closePop(); openPicker(); }]);
    if (list.length) actions.push([T("removePair"), ICON.trash, () => showPop(list.map((p) => [pairName(p), ICON.trash, () => {
      store.set("car.pairs", pairs().filter((x) => x.join() !== p.join()));
      closePop();
    }, "danger"]), $("dkSplit")), "danger"]);
    let helper = true;
    try { helper = TV.splitHelperOn(); } catch (e) {}
    // The helper is a separate small app (some head units refuse apps with an accessibility service).
    if (!helper) actions.push([T("helperOn"), ICON.access, () => {
      closePop();
      let installed = false;
      try { installed = TV.splitHelperInstalled(); } catch (e) {}
      if (installed) TV.openAccessibilitySettings(); else toast(T("helperGet"));
    }]);
    showPop(actions, $("dkSplit"));
  }
  function openPair([a, b]) {
    let r = "missing";
    try { r = TV.launchSplit(a, b); } catch (e) {}
    if (r === "missing") return toast(T("appMissing"));
    if (r === "tried") setTimeout(() => toast(T("helperHint")), 2500);
    const nav = (p) => { const x = appByPkg(p); return x && (NAV_APPS.has(p) || x.category === 6); };
    if (nav(a) || nav(b)) startTrip();
  }

  // Picker: tap two apps (1 = left, 2 = right), then Open Side by Side; the pair is saved.
  let picked = [];
  function openPicker() {
    picked = [];
    const all = [];
    for (const it of items) (it.type === "app" ? [it.app] : it.apps).forEach((a) => { if (!a.mk) all.push(a); });
    $("pkGrid").innerHTML = all.map((a) => `<button class="pk-app" data-pkg="${escapeHtml(a.pkg)}">` +
      `${artHtml(a)}<div class="name">${escapeHtml(a.label)}</div><span class="pk-badge"></span></button>`).join("");
    placePicker();
    renderPicked();
    document.body.classList.add("picker-open");
  }
  // Over the home area, kept inside the screen; again whenever the window changes size (coming back
  // from a split pair, the launcher can still be in its narrow half when the picker opens).
  function placePicker() {
    const main = $("main"), pl = document.querySelector("#picker .pk-panel");
    const left = Math.max(10, main.offsetLeft + 20), top = Math.max(10, main.offsetTop + 10);
    pl.style.left = left + "px";
    pl.style.top = top + "px";
    pl.style.width = Math.max(320, Math.min(main.offsetWidth - 40, SW - left - 10)) + "px";
    pl.style.height = Math.max(300, Math.min(main.offsetHeight - 20, SH - top - 10)) + "px";
  }
  function closePicker() { document.body.classList.remove("picker-open"); }
  function renderPicked() {
    document.querySelectorAll(".pk-app").forEach((b) => {
      const i = picked.indexOf(b.dataset.pkg);
      b.classList.toggle("sel", i >= 0);
      b.querySelector(".pk-badge").textContent = i >= 0 ? i + 1 : "";
    });
    $("pkSub").textContent = T(picked.length ? "pickSecond" : "pickFirst");
    $("pkGo").disabled = picked.length < 2;
  }
  $("pkGrid").addEventListener("click", (e) => {
    const b = e.target.closest(".pk-app");
    if (!b) return;
    const p = b.dataset.pkg, i = picked.indexOf(p);
    if (i >= 0) picked.splice(i, 1);
    else if (picked.length < 2) picked.push(p);
    else picked[1] = p;
    renderPicked();
  });
  $("pkCancel").addEventListener("click", closePicker);
  $("picker").addEventListener("pointerdown", (e) => { if (e.target === $("picker")) closePicker(); });
  $("pkGo").addEventListener("click", () => {
    if (picked.length < 2) return;
    const p = picked.slice();
    store.set("car.pairs", [p].concat(pairs().filter((x) => x.join() !== p.join())).slice(0, MAX_PAIRS));
    closePicker();
    openPair(p);
  });
  $("dkSplit").addEventListener("click", () => { if (zone === "move") endMove(); splitMenu(); });

  /* ---------------- Drive screen: swipe left from Home ---------------- */
  // A big Google map around the car (60%) with Google Maps shortcuts, and Now Playing for whatever
  // plays in any app. Swipe right (or tap the dots, or press Home) to go back.
  let screen = 0;
  function setScreen(n) {
    screen = n;
    if (n !== 1) mapFull(false);
    document.body.classList.toggle("drive", n === 1);
    placeAlert();
    [...$("screenDots").children].forEach((b, i) => b.classList.toggle("on", i === n));
    $("home").style.transform = $("drive").style.transform = "";
    if (n === 1) { showMap(); renderMedia(); try { TV.mediaCommand("state", 0); } catch (e) {} }
  }
  $("screenDots").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setScreen(+b.dataset.s); });
  // Swipe with the finger: both screens follow it, then settle.
  let sw = null;
  for (const el of [$("home"), $("drive")]) {
    el.addEventListener("pointerdown", (e) => {
      if (has("drawer-open") || has("mapfull") || e.button > 0) return;
      if (e.target.closest("#mkPanel, #mkmap")) return; // the map itself is moved by the finger
      sw = { x0: e.clientX, y0: e.clientY, id: e.pointerId, on: false, t0: performance.now() };
    });
  }
  addEventListener("pointermove", (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = (e.clientX - sw.x0) / S, dy = (e.clientY - sw.y0) / S;
    if (!sw.on) {
      if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      sw.on = true;
      document.body.classList.add("swiping");
    }
    const w = $("main").offsetWidth + 28, base = screen === 1 ? -w : 0;
    let x = base + dx;
    if (x > 0) x /= 3; if (x < -w) x = -w + (x + w) / 3;
    $("home").style.transform = `translate3d(${x}px,0,0)`;
    $("drive").style.transform = `translate3d(${x + w}px,0,0)`;
  }, { passive: true });
  const swipeEnd = (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const s0 = sw;
    sw = null;
    if (!s0.on) return;
    document.body.classList.remove("swiping");
    const dx = (e.clientX - s0.x0) / S, fast = Math.abs(dx) / Math.max(1, performance.now() - s0.t0) > 0.5;
    const to = (dx < -140 || (fast && dx < 0)) ? 1 : (dx > 140 || (fast && dx > 0)) ? 0 : screen;
    setScreen(to);
    // The finger lifted on a button: that's not a tap.
    addEventListener("click", eatClick, true);
    setTimeout(() => removeEventListener("click", eatClick, true), 350);
  };
  const eatClick = (c) => { c.stopPropagation(); c.preventDefault(); };
  addEventListener("pointerup", swipeEnd);
  addEventListener("pointercancel", swipeEnd);

  // The map: Google's embedded map around the car, loaded when the Drive screen is first shown and
  // moved to the car again when it has gone a few hundred metres (or on the recenter button).
  // The map. With a Google Maps key (Control Center → File Transfer → Car settings): Google's live
  // map, satellite with the traffic layer, following the car smoothly and turned to the direction
  // of travel, and navigation in the widget (route, next turn, distance, arrival, rerouting).
  // Without a key: Google's embedded map around the car, reloaded only now and then.
  const mapS = { heading: 0, loadedAt: null, front: "mapA", api: null, gmap: null, traffic: null, centers: {} };
  function carPos() {
    let m = null;
    try { m = JSON.parse(TV.carMotion()); } catch (e) {}
    const live = m && m.lat && Date.now() - m.at < 15000;
    return { lat: live ? m.lat : C.latitude, lon: live ? m.lon : C.longitude, speed: live ? m.speed : 0, bearing: live ? m.bearing : -1 };
  }
  const distM = (a, b) => Math.hypot((b.lon - a.lon) * 111320 * Math.cos(a.lat * Math.PI / 180), (b.lat - a.lat) * 110540);
  function sizeMap() {
    const r = $("dvMap").getBoundingClientRect();
    $("dvMaps").style.setProperty("--map-d", Math.ceil(Math.hypot(r.width, r.height) / S) + 40 + "px"); // turns freely
  }
  function turn(p) {
    if (p.speed > 2 && p.bearing >= 0) mapS.heading += ((p.bearing - mapS.heading) % 360 + 540) % 360 - 180;
    $("dvMaps").style.transform = `rotate(${(-mapS.heading).toFixed(1)}deg)`;
  }
  const mapsKey = () => String(store.get("car.mapsKey", "") || "").trim();
  function loadApi() {
    if (mapS.api || !mapsKey()) return;
    mapS.api = "loading";
    window.mkMapsReady = () => {
      mapS.api = "ready";
      const p = carPos();
      mapS.gmap = new google.maps.Map($("gmap"), {
        center: { lat: p.lat, lng: p.lon }, zoom: 17, mapTypeId: "hybrid", disableDefaultUI: true, gestureHandling: "none",
        keyboardShortcuts: false, clickableIcons: false, backgroundColor: "#2b3a2e",
      });
      mapS.traffic = new google.maps.TrafficLayer();
      mapS.traffic.setMap(mapS.gmap);
      document.body.classList.add("gmaps");
      showMap(true);
    };
    window.gm_authFailure = () => { // a wrong or unpermitted key
      document.body.classList.remove("gmaps");
      mapS.api = "failed";
      toast(T("keyBad"));
      showMap(true);
    };
    const sc = document.createElement("script");
    sc.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(mapsKey())}&callback=mkMapsReady&language=${lang}&v=weekly`;
    sc.async = true;
    sc.onerror = () => { mapS.api = null; };
    document.head.appendChild(sc);
  }
  function showMap(force = false) {
    if (SAFE) return;
    const p = carPos();
    if (ownOn()) return ownShow(p);
    sizeMap();
    turn(p);
    loadApi();
    if (mapS.api === "ready") {
      const kmh = p.speed * 3.6, z = nav ? 17 : kmh < 40 ? 17 : kmh < 90 ? 16 : 15;
      if (mapS.gmap.getZoom() !== z) mapS.gmap.setZoom(z);
      mapS.gmap.panTo({ lat: p.lat, lng: p.lon });
      if (nav) navTick(p);
      return;
    }
    // Embedded map: it can't be moved from here, so the whole picture slides under the car as it
    // drives (the frames are twice the map's size); a new one when the car has gone 700 m off it.
    slideFrames(p);
    const c = mapS.loadedAt;
    if (!force && c && (distM(c, p) < 700 || Date.now() - c.at < 20000)) return;
    const next = mapS.front === "mapA" ? "mapB" : "mapA", el = $(next);
    const at = { lat: p.lat, lon: p.lon, at: Date.now() };
    mapS.loadedAt = at;
    el.onload = () => { mapS.centers[next] = at; slideFrames(carPos(), next); $(mapS.front).classList.remove("on"); el.classList.add("on"); mapS.front = next; };
    el.src = `https://maps.google.com/maps?q=${p.lat.toFixed(5)},${p.lon.toFixed(5)}&t=h&layer=t&z=16&hl=${lang}&output=embed`;
  }
  // Pixels per degree at zoom 16 (256 px tiles): the map moves by the car's offset from its centre.
  const PX_DEG = 65536 * 256 / 360;
  function slideFrames(p, instant) {
    for (const id of ["mapA", "mapB"]) {
      const c = mapS.centers[id], el = $(id);
      if (!c) continue;
      const k = Math.cos(c.lat * Math.PI / 180);
      const lat2y = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
      const dx = (p.lon - c.lon) * PX_DEG, dy = (lat2y(p.lat) - lat2y(c.lat)) * PX_DEG;
      if (Math.hypot(dx, dy) > 3000 * Math.max(k, 0.5)) continue;
      el.style.transition = id === instant ? "opacity .5s" : "";
      el.style.transform = `translate(${(-dx).toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }
  }

  // Navigation in the widget (Google Maps API): the route on the map, the next turn on top, time,
  // distance and arrival below; a new route when the car leaves it.
  let nav = null, dirSvc = null, dirView = null;
  const strip = (h) => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent || ""; };
  const fmtDist = (m) => (m >= 1000 ? (m / 1000).toFixed(m >= 10000 ? 0 : 1) + (lang === "ar" ? " كم" : " km") : Math.round(m / 10) * 10 + (lang === "ar" ? " م" : " m"));
  function navigate(dest, name) {
    if (mapS.api !== "ready") return false;
    dirSvc = dirSvc || new google.maps.DirectionsService();
    dirView = dirView || new google.maps.DirectionsRenderer({ map: mapS.gmap, preserveViewport: true,
      polylineOptions: { strokeColor: "#4285F4", strokeWeight: 9, strokeOpacity: 0.95 } });
    const p = carPos();
    dirSvc.route({ origin: { lat: p.lat, lng: p.lon }, destination: dest, travelMode: "DRIVING",
      drivingOptions: { departureTime: new Date(), trafficModel: "bestguess" } }, (res, status) => {
      if (status !== "OK") { toast(T("routeFail")); return; }
      dirView.setMap(mapS.gmap);
      dirView.setDirections(res);
      const leg = res.routes[0].legs[0];
      nav = { dest, name, leg, steps: leg.steps, idx: 0, path: res.routes[0].overview_path, routedAt: Date.now() };
      document.body.classList.add("navigating");
      $("nvTop").hidden = $("nvBot").hidden = false;
      startTrip();
      navTick(carPos());
    });
    return true;
  }
  function endNav() {
    nav = null;
    if (dirView) dirView.setMap(null);
    document.body.classList.remove("navigating");
    $("nvTop").hidden = $("nvBot").hidden = true;
  }
  function navTick(p) {
    const here = { lat: p.lat, lon: p.lon }, ll = (x) => ({ lat: x.lat(), lon: x.lng() });
    // Past the end of a step: on to the next one.
    while (nav.idx < nav.steps.length - 1 && distM(here, ll(nav.steps[nav.idx].end_location)) < 35) nav.idx++;
    const st = nav.steps[nav.idx], toTurn = distM(here, ll(st.end_location));
    const next = nav.steps[Math.min(nav.idx + 1, nav.steps.length - 1)];
    let left = toTurn, secs = st.duration.value * Math.min(1, toTurn / Math.max(1, st.distance.value));
    for (let i = nav.idx + 1; i < nav.steps.length; i++) { left += nav.steps[i].distance.value; secs += nav.steps[i].duration.value; }
    if (distM(here, ll(nav.leg.end_location)) < 60) { toast(T("arrived")); return endNav(); }
    $("nvDist").textContent = fmtDist(toTurn);
    $("nvText").textContent = strip(nav.idx < nav.steps.length - 1 ? next.instructions : st.instructions);
    const at = new Date(Date.now() + secs * 1000);
    $("nvEta").innerHTML = `${escapeHtml(D.hm(at) + " " + ampm(at))}<small>${Math.round(secs / 60)} ${lang === "ar" ? "د" : "min"} · ${fmtDist(left)}</small>`;
    // Off the route (no route point within 150 m): route again, at most every 30 s.
    const onRoute = nav.path.some((q) => distM(here, ll(q)) < 150);
    if (!onRoute && Date.now() - nav.routedAt > 30000) { nav.routedAt = Date.now(); navigate(nav.dest, nav.name); }
  }
  $("nvEnd").addEventListener("click", () => (own.route ? ownEnd() : endNav()));
  $("nvApp").addEventListener("click", () => {
    if (own.route) return maps(`google.navigation:q=${own.dest.lat},${own.dest.lon}`);
    if (!nav) return;
    const d = nav.leg.end_location;
    maps(`google.navigation:q=${d.lat()},${d.lng()}`);
  });
  addEventListener("online", () => { if (own.map) { own.map.again(); showMap(); } else if (screen === 1) showMap(true); });
  $("dvCenter").addEventListener("click", () => { if (ownReady()) { ownClose(); return own.map.follow(); } mapS.heading = 0; showMap(true); });
  const openGoogle = () => { let ok = false; try { ok = TV.openMaps(`geo:${near()}`); } catch (e) {} if (!ok) toast(T("noMaps")); };
  $("dvTap").addEventListener("click", openGoogle);
  $("dvGo").addEventListener("click", openGoogle);

  /* ---------------- The launcher's own map (car/assets/map, OwnMap.java) ---------------- */
  // OpenStreetMap in the widget: moved by hand, follows the car, search, nearest mosque and petrol,
  // routes with turns on screen (no voice), all also without internet in a downloaded area. If the
  // screen can't run it, the Google map above comes back by itself.
  const own = { map: null, state: "", route: null, dest: null, req: 0, find: 0, off: 0, asked: 0, again: 0 };
  const ownOn = () => !SAFE && own.state !== "failed" && typeof TV !== "undefined" && !!TV.route && store.get("car.mapSrc", "mk") === "mk";
  const ownReady = () => ownOn() && own.state === "ready";
  const isNight = () => store.get("car.period", "day") === "night";
  function ownFail(why) {
    try { console.log("own map: " + why); } catch (e) {}
    own.state = "failed"; own.map = null;
    store.set("car.mapSrc", "google");
    store.set("car.mapTry", 0);
    if (own.route) ownEnd();
    ownClose();
    $("mkNote").hidden = true;
    document.body.classList.remove("mkmap", "mkfree");
    toast(T("mkFail"), 8000);
    if (screen === 1) showMap(true);
  }
  function ownStart(p) {
    own.state = "loading";
    // Opened four times without lasting six seconds: the map itself must be closing the page.
    const tries = store.get("car.mapTry", 0) + 1;
    if (tries > 4) return ownFail("closed the page");
    store.set("car.mapTry", tries);
    const add = (l, done) => { if (!l.length) return done(); const s = document.createElement("script"); s.src = "map/" + l[0]; s.onload = () => add(l.slice(1), done); s.onerror = () => ownFail("missing " + l[0]); document.head.appendChild(s); };
    add(["maplibre.js", "mknav.js", "mkmap.js"], () => {
      if (own.state !== "loading") return;
      if (!MkMap.supported()) return ownFail("no WebGL");
      document.body.classList.add("mkmap");
      try {
        own.map = MkMap({ el: $("mkmap"), lang, night: isNight(), at: p, onFail: ownFail,
          onReady() {
            own.state = "ready";
            setTimeout(() => store.set("car.mapTry", 0), 6000);
            // Closed in the middle of a trip (some screens close apps): on with it.
            trafficShow();
            const last = store.get("car.mkNav", null);
            if (last && Date.now() - last.at < 3 * 3600000 && distM(carPos(), last.dest) > 150) ownGo(last.dest, true);
            showMap(true);
          },
          onFollow(b) { document.body.classList.toggle("mkfree", !b); },
          onTap(q) { if (!q) return ownFor ? undefined : ownClose(); ownPlace(q); },
          onTraffic: trafficError,
          onMissing() { $("mkNote").textContent = T("mkNet"); $("mkNote").hidden = false; },
          room: () => ({ top: own.route ? 120 : 40, bottom: 110, right: 100, left: $("mkPanel").hidden ? 40 : Math.min(500, $("dvMap").offsetWidth * 0.55) }) });
      } catch (e) { ownFail(e); }
    });
  }
  function ownShow(p) {
    if (!own.state) return ownStart(p);
    if (own.state !== "ready") return;
    own.map.look(isNight(), lang);
    own.map.size();
    trafficTick();
    if (own.map.missing) { if (Date.now() - own.again > 20000) { own.again = Date.now(); own.map.again(); } } else $("mkNote").hidden = true;
    $("mkNorth").firstElementChild.style.transform = `rotate(${own.map.map.getBearing() * -1}deg)`;
    if (!own.route) return own.map.move(p);
    const r = own.route, moving = p.speed > 2, f = MkNav.follow(r, p.lat, p.lon, moving ? p.bearing : -1);
    if (f.left < 40 && f.off < 80) { toast(T("arrived")); return ownEnd(); }
    // Off the way for three looks (6 s): a new one from here.
    own.off = f.off > 50 ? own.off + 1 : 0;
    if (own.off >= 3 && moving && Date.now() - own.asked > 12000) ownRoute(p);
    ownFresh(p);
    const on = f.off < 30, late = r.live ? Math.round(MkNav.delay(r, f.along) / 60) : 0;
    own.map.move(on ? { lat: f.at[1], lon: f.at[0], speed: p.speed, bearing: p.bearing } : p, { nav: true, near: f.toTurn, dir: on ? f.dir : undefined });
    if (on) own.map.ahead(f.at, f.i);
    const s = f.step, q = r.pts[Math.min(r.pts.length - 1, s.i + 1)];
    if (!s.road && s.t !== "arrive" && f.toTurn < 2500) s.road = own.map.road((r.pts[s.i][0] + q[0]) / 2, (r.pts[s.i][1] + q[1]) / 2);
    $("nvIcon").innerHTML = MkNav.icon(s.t);
    $("nvDist").textContent = fmtDist(f.toTurn);
    $("nvText").textContent = s.t === "arrive" && own.dest.n ? `${MkNav.text(s, lang)} · ${own.dest.n}` : MkNav.text(s, lang, s.road || s.name);
    $("nvThen").innerHTML = f.then && f.then.at - s.at < 300 ? `${escapeHtml(T("mkThen"))} ${MkNav.icon(f.then.t)}` : "";
    const at = new Date(Date.now() + f.secs * 1000);
    $("nvEta").innerHTML = `${escapeHtml(D.hm(at) + " " + ampm(at))}<small>${Math.max(1, Math.round(f.secs / 60))} ${lang === "ar" ? "د" : "min"} · ${fmtDist(f.left)}${r.offline ? " · " + escapeHtml(T("mkOff")) : ""}${r.live ? ` · <i class="${late ? late > 9 ? "bad" : "slow" : "ok"}">${escapeHtml(late ? T("trLate", late) : T("trClear"))}</i>` : ""}</small>`;
  }
  function ownRoute(p) {
    own.asked = Date.now();
    own.req++;
    const req = own.req, to = own.dest, dir = p.speed > 2 && p.bearing >= 0 ? Math.round(p.bearing) % 360 : -1;
    // Online first (asked here, not in Java: see OwnMap.route), then the downloaded roads.
    let over = false;
    const roads = () => { if (over) return; over = true; if (req === own.req) TV.route(req, p.lat, p.lon, dir, to.lat, to.lon); };
    if (navigator.onLine === false) return roads();
    const live = trafficOn();
    setTimeout(roads, (mapState().packs.some((x) => x.have) ? 6000 : 15000) + (live ? 6000 : 0));
    const at = (q) => `${q.lon.toFixed(6)},${q.lat.toFixed(6)}`;
    if (live) return void ownLive(p, to, dir).then((o) => { if (over) return; if (!o) return plain(); over = true; window.onRoute(req, o); });
    plain();
    function plain() { fetch(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${at(p)};${at(to)}?overview=full&geometries=geojson&steps=true${dir >= 0 ? `&bearings=${dir},70;` : ""}`)
      .then((r) => r.json())
      .then((o) => { if (o.code !== "Ok") return roads(); if (!over) { over = true; window.onRoute(req, { osrm: o }); } })
      .catch(roads); }
  }
  // The way with live traffic, from TomTom with the owner's key: the quickest now, its slow parts
  // and the time they cost. null when it can't be had: then the usual ways.
  function ownLive(p, to, dir) {
    const get = fetch(`https://api.tomtom.com/routing/1/calculateRoute/${p.lat.toFixed(6)},${p.lon.toFixed(6)}:${to.lat.toFixed(6)},${to.lon.toFixed(6)}/json?key=${encodeURIComponent(trafficKey().key)}&traffic=true&travelMode=car&routeType=fastest&instructionsType=coded&language=${lang === "ar" ? "ar" : "en-GB"}&sectionType=traffic${dir >= 0 ? `&vehicleHeading=${dir}` : ""}`)
      .then((r) => { if (r.ok) return r.json(); console.log("live route: " + r.status); if ((r.status === 401 || r.status === 403) && !own.told) { own.told = true; toast(T("trNoRoute"), 8000); } return null; })
      .then((o) => { const raw = { tt: o }; return o && MkNav.parse(raw) ? raw : null; })
      .catch((e) => { console.log("live route: " + e); return null; });
    return Promise.race([get, new Promise((r) => setTimeout(r, 6000, null))]);
  }
  // Every 3 minutes on the way: the traffic now, and a quicker way if there is one.
  function ownFresh(p) {
    if ((!own.route.live && own.told) || !trafficOn() || navigator.onLine === false || Date.now() - own.asked < 180000) return;
    own.asked = Date.now();
    const req = ++own.req;
    ownLive(p, own.dest, p.speed > 2 && p.bearing >= 0 ? Math.round(p.bearing) % 360 : -1).then((o) => { if (o) window.onRoute(req, o); });
  }
  function ownGo(q, stay) {
    if (!stay) setScreen(1);
    ownClose();
    if (own.route) ownEnd();
    own.dest = { lat: q.lat, lon: q.lon, n: placeName(q) };
    toast(T("mkRouting"));
    ownRoute(carPos());
  }
  window.onRoute = (req, raw) => {
    if (req !== own.req || !own.dest || !ownReady()) return;
    let r = null;
    try { r = MkNav.parse(raw); } catch (e) { console.log("route: " + e); }
    if (!r) { if (!own.route) { own.dest = null; store.set("car.mkNav", null); toast(T(raw.error === "net" ? "mkNoRoute" : "routeFail"), 6000); } return; }
    const first = !own.route;
    own.route = r; own.off = 0;
    own.map.route(r.pts, r.jams, r.live);
    own.map.pins([{ lat: own.dest.lat, lon: own.dest.lon }]);
    if (!first) return showMap(true);
    store.set("car.mkNav", { dest: own.dest, at: Date.now() });
    document.body.classList.add("navigating");
    $("nvTop").hidden = $("nvBot").hidden = false;
    startTrip();
    showMap(true);
    // The whole way for a moment, then behind the car.
    own.map.fit(r.pts);
    setTimeout(() => { if (own.route === r && own.map) own.map.follow(); }, 4000);
  };
  function ownEnd() {
    own.route = own.dest = null; own.req++;
    store.set("car.mkNav", null);
    document.body.classList.remove("navigating");
    $("nvTop").hidden = $("nvBot").hidden = true;
    $("nvIcon").innerHTML = $("nvThen").innerHTML = "";
    if (own.map) { own.map.route([]); own.map.pins([]); own.map.move(carPos(), { force: true }); }
  }
  const placeName = (q) => q.name || (lang === "ar" ? q.ar || q.n : q.n || q.ar) || "";
  const placeKind = (q) => T("mkKinds")[q.k] || (q.k && lang !== "ar" ? String(q.k).replace(/_/g, " ").replace(/^./, (x) => x.toUpperCase()) : "");
  const placeFar = (q) => fmtDist(distM(carPos(), q));
  let ownList = [], ownAt = null, ownFor = null;
  function ownClose() {
    own.find++;
    ownFor = null;
    if ($("mkPanel").hidden) return;
    $("mkPanel").hidden = true;
    if (own.map) own.map.pins(own.dest && own.route ? [own.dest] : []);
  }
  function ownPanel(title, body, card) {
    $("mkPanel").className = "mk-panel" + (card ? " card" : "");
    $("mkPanel").innerHTML = `<div class="mk-head"><b>${escapeHtml(title)}</b><button data-mk="close" aria-label="Close">✕</button></div>${body}`;
    $("mkPanel").hidden = false;
  }
  function ownAsk(title, q, kind, icon) {
    const p = carPos(), req = ++own.find;
    ownPanel(title, `<div class="mk-none">${escapeHtml(T("mkWait"))}</div>`);
    window.onPlaces = (id, l) => {
      if (id !== own.find || $("mkPanel").hidden) return;
      ownList = l;
      if (!l.length) return ownPanel(title, `<div class="mk-none">${escapeHtml(T("mkNone"))}</div>`);
      ownPanel(title, `<div class="mk-list">${l.map((x, i) => `<button class="mk-row" data-mk="pick" data-i="${i}"><span><b>${escapeHtml(placeName(x) || placeKind(x) || T("mkPoint"))}</b><small>${escapeHtml([placeName(x) ? placeKind(x) : "", x.town].filter(Boolean).join(" · "))}</small></span><em>${placeFar(x)}</em></button>`).join("")}</div>`);
      const top = l.slice(0, kind ? 8 : 6);
      own.map.pins(top.map((x) => ({ lat: x.lat, lon: x.lon, icon, place: x })));
      if (kind) own.map.fit(top.map((x) => [x.lon, x.lat]).concat([[p.lon, p.lat]])); else own.map.fit([[l[0].lon, l[0].lat], [l[0].lon, l[0].lat]]);
    };
    TV.places(req, q, kind, p.lat, p.lon, lang);
  }
  // When the map is there (it loads the first time it's shown), do this.
  function ownThen(f) {
    setScreen(1);
    if (ownReady()) return f();
    let n = 0;
    const t = setInterval(() => { if (ownReady()) { clearInterval(t); f(); } else if (!ownOn() || ++n > 100) clearInterval(t); }, 300);
  }
  // Choose the place for a button (home, work, mosque, fuel) or for the Places list: by name, or
  // with the finger on the map. The place's card then has "Save as …".
  function ownPick(f, byName) {
    ownThen(() => {
      if (byName) return askText(T("mkFindAsk"), "", (s) => { if (s) ownFind(s, f); });
      ownClose();
      ownPanel(T("mkPickFor", T(f)), `<div class="mk-sub">${escapeHtml(T("mkPickHow"))}</div>`, true);
      ownFor = f;
    });
  }
  const latlon = (q) => ({ lat: +q.lat.toFixed(6), lon: +q.lon.toFixed(6) });
  function ownSave(f, q) {
    const done = () => { ownFor = null; toast(f === "places" ? T("mkSaved") : T("saved", T(f))); if (own.map && !$("mkPanel").hidden) ownPlace(q); };
    if (f !== "places") { setFav(f, Object.assign({ n: placeName(q) }, latlon(q))); return done(); }
    askText(T("mkSaveAs"), placeName(q), (n) => { if (!n) return; store.set("car.places", places().concat(Object.assign({ name: n.slice(0, 30) }, latlon(q)))); done(); });
  }
  const ownNear = (k) => { ownFor = null; ownAsk(T(k), "", k, k); };
  function ownFind(q, fav) {
    if (q) { ownAsk(q, q, "", "pin"); ownFor = fav || null; return; }
    askText(T("mkFindAsk"), "", (s) => { if (s) ownFind(s); });
  }
  function ownPlace(q) {
    ownAt = q;
    const name = placeName(q) || placeKind(q) || T("mkPoint"), sub = [placeName(q) ? placeKind(q) : "", q.town, placeFar(q)].filter(Boolean).join(" · ");
    const keep = ownFor, act = (a, t, main, x) => `<button${main ? ' class="main"' : ""} data-mk="${a}" ${x || ""}>${escapeHtml(t)}</button>`, choose = ["home", "work", "mosque", "fuel", "places"].includes(keep);
    ownPanel(name, `<div class="mk-sub">${escapeHtml(sub)}</div><div class="mk-acts">${choose ? act("saveAs", T("mkSaveFor", T(keep), keep === "places"), true, `data-f="${keep}"`) + act("go", T("mkGo")) : act("go", T("mkGo"), true) + act("save", T("mkSave"))}</div>`, true);
    ownFor = keep;
    if (!own.route) { own.map.pins([{ lat: q.lat, lon: q.lon, icon: q.k === "mosque" || q.k === "fuel" ? q.k : "pin", place: q }]); }
  }
  $("mkFind").addEventListener("click", () => ownFind());
  $("mkNote").addEventListener("click", () => openSettings("map"));
  $("dvMap").addEventListener("click", (e) => {
    const b = e.target.closest("[data-mk]");
    if (!b || !ownReady()) return;
    const a = b.dataset.mk;
    if (a === "in" || a === "out") return own.map.zoom(a === "in" ? 1 : -1);
    if (a === "north") { b.classList.toggle("on", own.map.north(!own.map.north())); return void setTimeout(() => showMap(), 350); }
    if (a === "close") return ownClose();
    if (a === "find") return ownFind(); // here too: the bar with Search is hidden on the way somewhere
    if (a === "full") return mapFull();
    if (a === "traffic") return trafficTap();
    if (a === "trafficKey") return trafficAsk();
    if (a === "pick") {
      const q = ownList[+b.dataset.i];
      if (!q) return;
      // The address typed for Home or Work, found once: remembered as that place.
      const old = ownFor && ownFor.addr;
      if (old) {
        if (ownFor.fav) setFav(ownFor.fav, Object.assign({ n: placeName(q) }, latlon(q)));
        else store.set("car.places", places().map((x) => (x.addr === old && x.lat == null ? Object.assign({ name: x.name }, latlon(q)) : x)));
        toast(T("saved", ownFor.fav ? T(ownFor.fav) : ownFor.name));
        ownFor = null;
      }
      ownPlace(q);
      return own.route ? undefined : own.map.fit([[q.lon, q.lat], [q.lon, q.lat]]);
    }
    if (!ownAt) return;
    if (a === "go") return ownGo(ownAt);
    if (a === "saveAs") { return ownSave(b.dataset.f, ownAt); }
    if (a === "save") {
      const list = ownAt.k === "mosque" ? ["places", "mosque", "home", "work"] : ownAt.k === "fuel" ? ["places", "fuel", "home", "work"] : ["home", "work", "places"];
      const el = $("mkPanel").querySelector(".mk-acts");
      el.className = "mk-acts many";
      el.innerHTML = list.map((f) => `<button data-mk="saveAs" data-f="${f}">${escapeHtml(T("mkSaveFor", T(f), f === "places"))}</button>`).join("");
    }
  });
  /* The map over the whole screen, like an app: its button, or MK map in Apps. Back or Home closes it. */
  function mapFull(on = !has("mapfull")) {
    if (on === has("mapfull")) return;
    document.body.classList.toggle("mapfull", on);
    if (on) mapClock();
    dispatchEvent(new Event("resize"));
    if (own.map) { own.map.size(); showMap(true); }
  }
  const mapClock = () => { const n = new Date(); $("mkClock").textContent = D.hm(n) + " " + ampm(n); };
  setInterval(() => { if (has("mapfull") && !paused) mapClock(); }, 5000);
  function openMapApp() {
    closeDrawer(true);
    if (!ownOn()) return openSettings("map"); // Google's map is chosen: here it can be changed back
    setScreen(1);
    mapFull(true);
  }

  /* Live traffic: OpenStreetMap has none, so TomTom's pictures of the roads (green to red), with the
     owner's own free key (kept in the car). Fresh ones every 3 minutes while the map is on screen. */
  const TRAFFIC = [
    (k) => `https://api.tomtom.com/traffic/map/4/tile/flow/relative/{z}/{x}/{y}.png?tileSize=512&key=${k}`,
    (k) => `https://api.tomtom.com/maps/orbis/traffic/flow/raster/tile/{z}/{x}/{y}?apiVersion=2&style=light&tileSize=512&key=${k}`,
  ];
  const trafficKey = () => { const t = store.get("car.traffic", null); return t && t.key ? t : null; };
  const trafficOn = () => !!trafficKey() && store.get("car.trafficOn", true);
  let trafficAt = 0, trafficNote = 0;
  function trafficShow() {
    const t = trafficKey(), on = trafficOn();
    document.body.classList.toggle("mktraffic", on);
    $("mkOsm").textContent = "© OpenStreetMap" + (on ? " · Traffic © TomTom" : "");
    trafficAt = Date.now();
    if (ownReady()) own.map.traffic(on && navigator.onLine !== false ? (TRAFFIC[t.v] || TRAFFIC[0])(encodeURIComponent(t.key)) : "");
  }
  const trafficTick = () => { if (trafficOn() && Date.now() - trafficAt > 180000) trafficShow(); };
  const trafficTry = (k, v) => {
    const p = carPos(), n = 4096, x = Math.floor((p.lon + 180) / 360 * n), r = p.lat * Math.PI / 180, y = Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n);
    return fetch(TRAFFIC[v](encodeURIComponent(k)).replace("{z}", 12).replace("{x}", x).replace("{y}", y)).then((a) => (a.ok ? 200 : a.status), () => 0);
  };
  // A picture didn't come: why (the map isn't told), at most every half hour. 403: the key was
  // refused; 429: the free pictures are used up. Anything else passes.
  function trafficError() {
    const t = trafficKey();
    if (!t || Date.now() - trafficNote < 30 * 60000) return;
    trafficNote = Date.now();
    trafficTry(t.key, t.v).then((code) => { if (code === 401 || code === 403 || code === 429) toast(T(code === 429 ? "trLimit" : "trBadKey"), 7000); });
  }
  function trafficTap() {
    if (trafficKey()) { store.set("car.trafficOn", !trafficOn()); trafficShow(); if (own.route && !own.route.offline) ownRoute(carPos()); return toast(T(trafficOn() ? "trOn" : "trOff")); }
    if (lockedNow()) return;
    ownPanel(T("trTitle"), `<div class="mk-sub">${escapeHtml(T("trHow"))}</div><div class="mk-acts"><button class="main" data-mk="trafficKey">${escapeHtml(T("trEnter"))}</button></div>`, true);
  }
  const trafficAsk = () => { if (!lockedNow()) askText(T("trEnter"), "", (k) => { if (k) trafficSet(k); }); };
  // A new key is tried on one picture around the car, with each of the two services it may be for.
  async function trafficSet(k) {
    const show = () => { trafficShow(); if (has("cset-open") && csTab === "map") renderSettings(); };
    if (!k) { store.set("car.traffic", null); return show(); }
    toast(T("trCheck"));
    let code = 0;
    for (let v = 0; v < TRAFFIC.length; v++) {
      const a = await trafficTry(k, v);
      if (a === 200) { store.set("car.traffic", { key: k, v }); store.set("car.trafficOn", true); ownClose(); toast(T("trOn"), 5000); return show(); }
      code = a || code;
    }
    toast(T(code === 429 ? "trLimit" : code ? "trBadKey" : "trNoNet"), 8000);
  }
  for (const ev of ["online", "offline"]) addEventListener(ev, () => { if (trafficOn()) trafficShow(); });
  addEventListener("resize", () => { if (own.map) setTimeout(() => own.map && own.map.size(), 100); });
  // Until 2.13 Google could be the chosen app for saved places; since then they go to this map unless chosen again.
  if (!store.get("car.navMk", false)) { store.set("car.navMk", true); if (store.get("car.navApp", "mk") === "google") store.set("car.navApp", "mk"); }
  const mapState = () => { try { return JSON.parse(TV.mapState()); } catch (e) { return { packs: [], busy: "", error: "" }; } };
  let mapBusy = "";
  window.onMaps = () => {
    if (has("cset-open") && csTab === "map") renderSettings();
    const b = mapState().busy;
    if (mapBusy && !b && own.map) own.map.again(); // an area has arrived
    mapBusy = b;
  };
  // Ready before its page is opened for the first time.
  setTimeout(function first() { if (!ownOn() || own.state) return; if (paused || document.hidden) return void setTimeout(first, 5000); showMap(); }, 7000);
  if (!SAFE) setTimeout(() => { try { TV.mapResume(); } catch (e) {} }, 15000);
  // The key, pasted on the phone (File Transfer → Car settings), arrives here.
  window.onMapsKey = (k) => { store.set("car.mapsKey", k || ""); location.reload(); };

  function renderSpeed() {
    let m = null;
    try { m = JSON.parse(TV.carMotion()); } catch (e) {}
    const fresh = m && m.speed >= 0 && Date.now() - m.at < 8000;
    $("dvSpeed").hidden = !fresh;
    if (fresh) $("dvKmh").textContent = Math.round(m.speed * 3.6);
    const lim = store.get("car.speedLimit", 0);
    $("dvSpeed").classList.toggle("over", !!(fresh && lim && m.speed * 3.6 >= lim + 3));
  }
  // The trip in progress, next to the speed (tap: Trips).
  let tripShownAt = 0;
  function renderTrip() {
    if (Date.now() - tripShownAt < 5000) return;
    tripShownAt = Date.now();
    const t = curTrip();
    $("dvTrip").hidden = !t || t.km < 0.1;
    if (t) $("dvTrip").innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c2-6 12-8 14-14"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/></svg><b>${km1(t.km)}</b><span>${escapeHtml(durFmt(Date.now() - t.start))}</span>`;
  }
  $("dvTrip").addEventListener("click", () => openSettings("trips"));

  // Now Playing: what plays in any app, from the MK Car Helper (Notification access); the buttons
  // work even without it (media keys go to the app playing).
  const PLAY_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/></svg>';
  const NOTE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 3v11.6A3.5 3.5 0 1 0 11 17.7V8h6V3z"/></svg>';
  const CAST_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/><path d="M3 12a8 8 0 0 1 8 8M3 16a4 4 0 0 1 4 4"/><circle cx="3.5" cy="19.5" r=".8" fill="currentColor"/></svg>';
  const MEDIA_APPS = ["com.google.android.youtube", "com.google.android.apps.youtube.music", "com.spotify.music", "com.anghami",
    "com.apple.android.music", "com.soundcloud.android", "deezer.android.app", "com.amazon.mp3", "net.mbc.shahid", "com.netflix.mediaclient",
    "com.google.android.apps.podcasts", "au.com.shiftyjelly.pocketcasts", "com.audible.application", "tunein.player", "com.android.fmradio"];
  let media = {}, playingGuess = null;
  const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  window.onMedia = () => {
    try { media = JSON.parse(TV.mediaState()) || {}; } catch (e) { media = {}; }
    playingGuess = null;
    if (screen === 1) renderMedia();
    if (has("cc-open")) renderCCMedia();
  };
  const isPlaying = () => (playingGuess != null ? playingGuess : media.state === 3 || media.state === 6);
  function renderMedia() {
    const a = media.pkg && appByPkg(media.pkg);
    $("mdApp").innerHTML = media.pkg ? `${a && a.icon ? `<img src="${a.icon}" alt="">` : ""}<span>${escapeHtml(a ? a.label : T("nowPlaying"))}</span>` : `<span>${escapeHtml(T("nowPlaying"))}</span>`;
    $("mdTitle").textContent = media.title || (media.pkg ? (a ? a.label : "") : T("nothing"));
    $("mdArtist").textContent = media.artist || media.album || "";
    const art = $("mdArt");
    if (media.art) { art.style.backgroundImage = `url("${media.art}")`; art.innerHTML = ""; }
    else { art.style.backgroundImage = ""; art.innerHTML = a && a.icon ? `<img src="${a.icon}" alt="" style="width:46%;height:46%;border-radius:22%">` : NOTE_ICON; }
    $("mdPlay").innerHTML = isPlaying() ? PAUSE_ICON : PLAY_ICON;
    renderProgress();
    // Without the helper, or without its access: say how to see what's playing.
    let acc = { helper: 0, access: false };
    try { acc = JSON.parse(TV.mediaAccess()); } catch (e) {}
    const hint = $("mdHint");
    if (acc.helper >= 2 && acc.access) hint.hidden = true;
    else {
      hint.hidden = false;
      hint.innerHTML = escapeHtml(T(acc.helper >= 2 ? "needAccess" : "needHelper")) + (acc.helper >= 2 ? `<br><button id="mdAllow">${escapeHtml(T("allow"))}</button>` : "");
      if ($("mdAllow")) $("mdAllow").addEventListener("click", () => { try { TV.openMediaAccess(); } catch (e) {} });
    }
    renderSources();
  }
  function renderProgress() {
    const dur = media.duration || 0;
    $("mdSeek").classList.toggle("none", !(dur > 0));
    if (!(dur > 0)) return;
    let pos = media.position || 0;
    if (isPlaying() && media.positionAt) pos += (Date.now() - media.positionAt) * (media.speed || 1);
    pos = Math.min(dur, Math.max(0, pos));
    $("mdBar").style.width = (pos / dur * 100).toFixed(2) + "%";
    $("mdPos").textContent = fmt(pos);
    $("mdDur").textContent = fmt(dur);
  }
  // Media apps to start something, the app playing first, and Cast at the end.
  function renderSources() {
    const list = [];
    if (media.pkg && appByPkg(media.pkg)) list.push(media.pkg);
    for (const p of MEDIA_APPS) if (list.length < 4 && appByPkg(p) && !list.includes(p)) list.push(p);
    $("mdSources").innerHTML = list.map((p) => { const a = appByPkg(p); return `<button class="md-src" data-p="${escapeHtml(p)}">${a.icon ? `<img src="${a.icon}" alt="">` : ""}</button>`; }).join("");
  }
  $("mdSources").addEventListener("click", (e) => {
    const b = e.target.closest(".md-src");
    if (!b) return;
    if (b.id === "mdCast") return cast();
    const a = appByPkg(b.dataset.p);
    if (a) launch(a);
  });
  const cmd = (c, v = 0) => { try { TV.mediaCommand(c, v); } catch (e) {} };
  $("mdPlay").addEventListener("click", () => { const was = isPlaying(); cmd("toggle"); playingGuess = !was; $("mdPlay").innerHTML = playingGuess ? PAUSE_ICON : PLAY_ICON; });
  const skip = (c) => { cmd(c); setTimeout(() => cmd("state"), 900); setTimeout(() => cmd("state"), 2500); };
  window.onNoSkip = (pkg, next) => { const a = appByPkg(pkg); toast(T(next ? "noNext" : "noPrev", a ? a.label : T("nowPlaying")), 5000); };
  $("mdPrev").addEventListener("click", () => skip("previous"));
  $("mdNext").addEventListener("click", () => skip("next"));
  $("mdSeek").addEventListener("click", (e) => {
    if (!(media.duration > 0)) return;
    const r = $("mdSeek").querySelector(".md-bar").getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    cmd("seek", f * media.duration);
    media.position = f * media.duration; media.positionAt = Date.now();
    renderProgress();
  });
  $("mdArt").addEventListener("click", () => cmd("open"));
  $("mdTitle").addEventListener("click", () => cmd("open"));
  let tickN = 0;
  setInterval(() => {
    if (paused) return;
    // The own map stays live behind the first page too: where the car is, its route and its traffic.
    if (screen !== 1) { if (++tickN % 2 === 0 && ownReady()) showMap(); return; }
    renderProgress();
    renderSpeed();
    renderTrip();
    if (++tickN % 2 === 0) showMap(); // follows the car every 2 s
    if (tickN % 4 === 0) cmd("state"); // what's playing now, even if an app didn't announce a change
  }, 1000);

  /* ---------------- Cast: AirPlay / Google Cast through a receiver app ---------------- */
  // Apps can't be AirPlay or Google Cast receivers on their own, so Cast opens the receiver app on
  // the head unit (AirScreen, ZLink, Autokit, EasyConnection...); without one it says what to get.
  const CAST_PKGS = ["com.ionitech.airscreen", "com.zjinnova.zlink", "net.easyconn", "com.carlinkit.autokit", "cn.manstep.phonemirrorBox"];
  const CAST_NAME = /air\s?play|air\s?screen|airreceiver|\bcast\b|mirror|zlink|carplay|car\s?link|easy\s?conn|autokit|phone\s?link|tlink|screen\s?share/i;
  const castApps = () => installed.filter((a) => CAST_PKGS.includes(a.package || a.pkg) || CAST_NAME.test(a.label));
  function cast(anchor) {
    const list = castApps();
    if (list.length === 1) return launch(list[0]);
    if (list.length > 1) return showPop(list.map((a) => [a.label, ICON.split, () => { closePop(); launch(a); }]), anchor || null);
    document.body.classList.add("cast-open");
  }
  $("ciClose").addEventListener("click", () => document.body.classList.remove("cast-open"));
  $("castInfo").addEventListener("click", (e) => { if (e.target === $("castInfo")) document.body.classList.remove("cast-open"); });
  $("ciGet").addEventListener("click", () => {
    document.body.classList.remove("cast-open");
    try { TV.openUrl("market://details?id=com.ionitech.airscreen"); } catch (e) {}
  });

  /* ---------------- Control Center: swipe down from the top ---------------- */
  // Your notifications (from the MK Car Helper: tap to open, ✕ to dismiss, Clear for all) and big
  // controls: Wi-Fi, Bluetooth, Cast, Split, Now Playing, brightness, volume, day/night, Settings.
  // Android's own pull-down shade is part of the system; it can't be restyled by a launcher.
  let cc = null;
  const ccOpen = () => has("cc-open");
  function openCC() {
    if (ccOpen()) return;
    closePop();
    document.body.classList.add("cc-open");
    document.body.classList.remove("cc-drag");
    $("ccSheet").style.transform = "";
    try { notes = JSON.parse(TV.notifications()) || []; } catch (e) {}
    try { TV.notifCommand("notifs", ""); } catch (e) {}
    renderNotifs();
    renderQuick();
    renderCCMedia();
  }
  function closeCC() {
    document.body.classList.remove("cc-open", "cc-drag");
    $("ccSheet").style.transform = "";
  }
  $("ccPull").addEventListener("click", openCC);
  $("dkCC").addEventListener("click", openCC);
  // The helper (1.3+) opens this instead of Android's shade pulled down over the home screen.
  window.openCC = () => { if (!has("xfer-open")) { closeDrawer(true); openCC(); } };
  $("ccSys").addEventListener("click", () => { closeCC(); try { TV.systemShade(); } catch (e) {} });
  $("ccUpd").addEventListener("click", () => { closeCC(); if (window.MKUpdate) window.MKUpdate.check(); });
  // Pulled from the top edge: the sheet follows the finger.
  addEventListener("pointerdown", (e) => {
    if (ccOpen() || has("drawer-open") || has("picker-open") || has("qibla-open") || e.clientY / S > 80) return;
    cc = { y0: e.clientY, id: e.pointerId, on: false };
  }, true);
  addEventListener("pointermove", (e) => {
    if (!cc || e.pointerId !== cc.id) return;
    const dy = (e.clientY - cc.y0) / S;
    if (!cc.on) { if (dy < 18) return; cc.on = true; sw = null; document.body.classList.add("cc-drag"); }
    const h = $("cc").offsetHeight;
    $("ccSheet").style.transform = `translate3d(0,${Math.min(0, dy - h)}px,0)`;
    $("cc").style.setProperty("--cc-o", Math.min(1, dy / h * 1.4).toFixed(3));
  }, { passive: true });
  const ccEnd = (e) => {
    if (!cc || e.pointerId !== cc.id) return;
    const c = cc; cc = null;
    if (!c.on) return;
    document.body.classList.remove("cc-drag");
    $("ccSheet").style.transform = "";
    if ((e.clientY - c.y0) / S > 130) openCC();
    addEventListener("click", eatClick, true);
    setTimeout(() => removeEventListener("click", eatClick, true), 350);
  };
  addEventListener("pointerup", ccEnd);
  addEventListener("pointercancel", ccEnd);
  // Pushed up (or a tap on the dark edge): closes.
  let ccUp = null;
  $("ccSheet").addEventListener("pointerdown", (e) => {
    // Not on a slider, nor on the notification list while it has more to scroll.
    if (e.target.closest(".cc-slider")) return;
    const l = e.target.closest(".cc-list");
    if (l && l.scrollHeight > l.clientHeight + 2) return;
    ccUp = { y0: e.clientY, id: e.pointerId };
  });
  addEventListener("pointermove", (e) => {
    if (!ccUp || e.pointerId !== ccUp.id) return;
    const dy = Math.min(0, (e.clientY - ccUp.y0) / S);
    if (dy < -12) { document.body.classList.add("cc-drag"); $("ccSheet").style.transform = `translate3d(0,${dy}px,0)`; }
  }, { passive: true });
  addEventListener("pointerup", (e) => {
    if (!ccUp || e.pointerId !== ccUp.id) return;
    const dy = (e.clientY - ccUp.y0) / S; ccUp = null;
    document.body.classList.remove("cc-drag");
    if (dy < -90) { closeCC(); addEventListener("click", eatClick, true); setTimeout(() => removeEventListener("click", eatClick, true), 350); }
    else $("ccSheet").style.transform = "";
  });
  $("cc").addEventListener("click", (e) => { if (e.target === $("cc") || e.target === $("ccSheet") || e.target.classList.contains("cc-grid")) closeCC(); });

  // Notifications
  let notes = [];
  window.onNotifs = () => {
    try { notes = JSON.parse(TV.notifications()) || []; } catch (e) { notes = []; }
    if (ccOpen()) renderNotifs();
  };
  const XICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function renderNotifs() {
    let acc = { helper: 0, access: false };
    try { acc = JSON.parse(TV.mediaAccess()); } catch (e) {}
    const list = $("ccList");
    $("ccClear").hidden = !(acc.helper >= 3 && acc.access && notes.some((n) => n.clear));
    $("ccSys").hidden = !(acc.helper >= 4);
    $("ccUpd").hidden = !window.MKUpdate;
    if (acc.helper < 3 || !acc.access) {
      list.innerHTML = `<div class="cc-empty">${escapeHtml(T(acc.helper < 3 ? "notifHelper" : "notifAccess"))}${acc.helper >= 3 ? `<br><button id="ccAllow">${escapeHtml(T("allow"))}</button>` : ""}</div>`;
      if ($("ccAllow")) $("ccAllow").addEventListener("click", () => { closeCC(); try { TV.openMediaAccess(); } catch (e) {} });
      return;
    }
    if (!notes.length) { list.innerHTML = `<div class="cc-empty">${escapeHtml(T("noNotifs"))}</div>`; return; }
    list.innerHTML = notes.map((n) => {
      const a = appByPkg(n.pkg), mins = Math.floor((Date.now() - n.time) / 60000);
      const when = mins < 1 ? T("now") : T("ago", mins);
      const icon = a && a.icon ? `<img src="${a.icon}" alt="">` : escapeHtml((n.app || "?").slice(0, 1));
      return `<div class="cc-n" data-k="${escapeHtml(n.key)}"><div class="ic">${icon}</div><div class="bd"><div class="top"><b>${escapeHtml(n.app)}</b><span>${when}</span></div>` +
        `<div class="tt">${escapeHtml(n.title)}</div><div class="tx">${escapeHtml(n.text)}</div></div>` +
        (n.clear ? `<button class="x" aria-label="Dismiss">${XICON}</button>` : "") + `</div>`;
    }).join("");
  }
  $("ccList").addEventListener("click", (e) => {
    const card = e.target.closest(".cc-n");
    if (!card) return;
    const key = card.dataset.k;
    if (e.target.closest(".x")) {
      card.classList.add("gone");
      setTimeout(() => { notes = notes.filter((n) => n.key !== key); renderNotifs(); }, 220);
      try { TV.notifCommand("ndismiss", key); } catch (er) {}
      return;
    }
    closeCC();
    try { TV.notifCommand("nopen", key); } catch (er) {}
  });
  $("ccClear").addEventListener("click", () => {
    notes = notes.filter((n) => !n.clear);
    renderNotifs();
    try { TV.notifCommand("nclear", ""); } catch (e) {}
  });

  // Quick controls
  let quick = {};
  function renderQuick() {
    try { quick = JSON.parse(TV.quickState()) || {}; } catch (e) { quick = {}; }
    $("ccWifi").classList.toggle("on", !!quick.wifi);
    $("ccBt").classList.toggle("on", quick.bt === 1);
    $("ccBt").hidden = quick.bt === -1;
    setSlider($("ccBright"), quick.brightness != null ? quick.brightness : 0.5);
    setSlider($("ccVol"), quick.maxVolume ? quick.volume / quick.maxVolume : 0.5);
    const names = ["day", "comfort", "night"];
    $("ccModeIcon").innerHTML = $("modeSeg").children[comfort].innerHTML;
    $("ccModeName").textContent = T(names[comfort]);
    $("ccMode").classList.toggle("on", comfort > 0);
    let xs = {};
    try { xs = JSON.parse(TV.transferState()); } catch (e) {}
    $("ccFiles").classList.toggle("on", !!xs.on);
  }
  const later = (f) => setTimeout(() => { if (ccOpen()) f(); }, 900);
  $("ccWifi").addEventListener("click", () => { try { if (!TV.setWifi(!quick.wifi)) closeCC(); } catch (e) {} quick.wifi = !quick.wifi; $("ccWifi").classList.toggle("on", !!quick.wifi); later(renderQuick); });
  $("ccBt").addEventListener("click", () => { try { if (!TV.setBluetooth(quick.bt !== 1)) closeCC(); } catch (e) {} quick.bt = quick.bt === 1 ? 0 : 1; $("ccBt").classList.toggle("on", quick.bt === 1); later(renderQuick); });
  $("ccCast").addEventListener("click", () => { closeCC(); cast(); });
  $("ccFiles").addEventListener("click", () => { closeCC(); openXfer(); });
  $("ccSettings").addEventListener("click", () => { if (lockedNow()) return; closeCC(); openSettings(); });
  $("ccMode").addEventListener("click", () => { setComfort((comfort + 1) % 3); renderQuick(); });
  function setSlider(el, f) {
    f = Math.max(0, Math.min(1, f));
    el.querySelector(".cc-fill").style.height = (f * 100).toFixed(1) + "%";
    el.classList.toggle("low", f < 0.16);
  }
  // Brightness and volume: drag up and down on the tall sliders.
  for (const el of [$("ccBright"), $("ccVol")]) {
    let drag = null, sentAt = 0;
    const apply = (e, final) => {
      const r = el.getBoundingClientRect(), f = Math.max(0, Math.min(1, (r.bottom - e.clientY) / r.height));
      setSlider(el, f);
      if (!final && performance.now() - sentAt < 70) return;
      sentAt = performance.now();
      try {
        if (el.dataset.k === "vol") TV.setVolume(Math.round(f * (quick.maxVolume || 15)));
        else if (!TV.setSystemBrightness(f)) {
          TV.setBrightness(Math.max(0.05, f)); // only the home screen, until allowed for all apps
          if (final && !quick.askedWrite) { quick.askedWrite = true; toast(T("allowAll")); TV.openWriteSettings(); }
        }
      } catch (er) {}
    };
    el.addEventListener("pointerdown", (e) => { drag = e.pointerId; el.setPointerCapture && el.setPointerCapture(e.pointerId); apply(e); });
    el.addEventListener("pointermove", (e) => { if (drag === e.pointerId) apply(e); });
    el.addEventListener("pointerup", (e) => { if (drag === e.pointerId) { apply(e, true); drag = null; } });
    el.addEventListener("pointercancel", () => { drag = null; });
  }
  // Now Playing, small
  function renderCCMedia() {
    $("ccMTitle").textContent = media.title || (media.pkg ? (appByPkg(media.pkg) || {}).label || "" : T("nothing"));
    $("ccMArtist").textContent = media.artist || "";
    $("ccMPlay").innerHTML = isPlaying() ? PAUSE_ICON : PLAY_ICON;
  }
  document.querySelector(".cc-mctrls").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.c === "toggle") { playingGuess = !isPlaying(); $("ccMPlay").innerHTML = playingGuess ? PAUSE_ICON : PLAY_ICON; }
    cmd(b.dataset.c);
  });

  /* ---------------- File Transfer: the car's files in your phone's browser ---------------- */
  // Starts a small web server on the head unit (only while on). The phone, on the same Wi-Fi (your
  // iPhone's hotspot, or the car's own Wi-Fi made here), scans the QR code and gets a file browser:
  // upload into any folder, download, new folder, rename, delete. A new key each time it starts.
  let xs = {}, xfLog = [];
  const qrImg = (text) => {
    try { const q = qrcode(0, "M"); q.addData(text); q.make(); return `<img src="${q.createDataURL(8, 0)}" alt="">`; } catch (e) { return ""; }
  };
  const fsize = (n) => (n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(1) + " MB");
  function openXfer() {
    document.body.classList.add("xfer-open");
    try { xs = JSON.parse(TV.transferStart()); } catch (e) { xs = {}; }
    renderXfer();
    // The address can take a moment (Wi-Fi, the car's hotspot): look again shortly.
    setTimeout(() => { if (has("xfer-open")) { try { xs = JSON.parse(TV.transferState()); } catch (e) {} renderXfer(); } }, 1500);
  }
  function closeXfer() { document.body.classList.remove("xfer-open"); }
  function renderXfer() {
    const ip = (xs.ips || [])[0], hot = xs.hotspot;
    const url = xs.on && ip ? `http://${ip}:${xs.port}/?k=${xs.key}` : "";
    $("xfSub").textContent = xs.on ? T("xfOn") : T("xfOff");
    const qrs = [];
    if (hot) {
      const esc2 = (v) => String(v || "").replace(/([\\;,:"])/g, "\\$1");
      qrs.push(`<div class="xf-qr"><div class="box">${qrImg(`WIFI:T:WPA;S:${esc2(hot.ssid)};P:${esc2(hot.pass)};;`)}</div><span>${escapeHtml(T("xfJoin"))}</span></div>`);
    }
    qrs.push(url ? `<div class="xf-qr"><div class="box">${qrImg(url)}</div><span>${escapeHtml(T("xfOpen"))}</span></div>` : `<div class="xf-off">${escapeHtml(xs.on ? T("xfNoWifi") : T("xfOff"))}</div>`);
    $("xfQrs").innerHTML = qrs.join("");
    $("xfQrs").classList.toggle("two", qrs.length > 1);
    const step1 = hot ? T("xfStep1Hot", escapeHtml(hot.ssid || ""), escapeHtml(hot.pass || "")) : T("xfStep1");
    $("xfSteps").innerHTML = `<li>${step1}</li><li>${T("xfStep2")}</li><li>${T("xfStep3")}</li>` + (xs.on && !xs.storage ? `<li>${T("xfStorage")}</li>` : "");
    $("xfUrl").innerHTML = url ? `<b>http://${escapeHtml(ip)}:${xs.port}</b>` + (hot ? "" : "") : hot ? "" : escapeHtml(T("xfHotNote"));
    $("xfLog").innerHTML = xfLog.slice(-4).reverse().map((l) => `<div>${escapeHtml(l)}</div>`).join("");
    $("xfToggle").textContent = T(xs.on ? "xfStop" : "xfStart");
    $("xfHotspot").textContent = T(hot ? "xfHotOff" : "xfHotOn");
  }
  window.onTransfer = (e) => {
    if (e.what === "trafficKey") return void trafficSet(e.key);
    if (e.what === "mapsKey") return window.onMapsKey && window.onMapsKey(e.key);
    xfLog.push(e.what === "received" ? T("xfReceived", e.name, e.folder, fsize(e.size)) : T("xfDeleted", e.name));
    if (e.what === "received") toast(T("xfReceived", e.name, e.folder, fsize(e.size)));
    if (has("xfer-open")) renderXfer();
  };
  window.onHotspot = (err) => {
    if (err) toast(T("xfHotFail"));
    try { xs = JSON.parse(TV.transferState()); } catch (e) {}
    if (has("xfer-open")) renderXfer();
    setTimeout(() => { try { xs = JSON.parse(TV.transferState()); } catch (e) {} if (has("xfer-open")) renderXfer(); }, 2500);
  };
  $("xfToggle").addEventListener("click", () => {
    if (xs.on) { try { TV.transferStop(); } catch (e) {} try { xs = JSON.parse(TV.transferState()); } catch (e) { xs = {}; } renderXfer(); }
    else openXfer();
  });
  $("xfHotspot").addEventListener("click", () => { try { TV.hotspot(!xs.hotspot); } catch (e) {} });
  $("xfClose").addEventListener("click", closeXfer);
  $("xfer").addEventListener("click", (e) => { if (e.target === $("xfer")) closeXfer(); });


  /* ---------------- MK settings: speed warning, car papers, saved places, driving lock ---------------- */
  const motion = () => { try { const m = JSON.parse(TV.carMotion()); return m && m.speed >= 0 && Date.now() - m.at < 8000 ? m : null; } catch (e) { return null; } };
  const kmhNow = () => { const m = motion(); return m ? m.speed * 3.6 : 0; };
  // Above 10 km/h with the lock on (the default), menus, edits and settings wait for the car to stop.
  function lockedNow() {
    if (store.get("car.driveLock", true) === false || kmhNow() < 10) return false;
    toast(T("notWhileDriving"));
    return true;
  }
  const PAPERS = [["reg", "ppReg"], ["ins", "ppIns"], ["insp", "ppInsp"]];
  // Next service by kilometres: the odometer from the OBD adapter when there is one, otherwise
  // the reading you typed plus the distance the GPS has counted since (CarLocation, car.gpsKm).
  const gpsKmNow = () => { try { const m = JSON.parse(TV.carMotion()); if (m && m.km >= 0) return m.km; } catch (e) {} return +store.get("car.gpsKm", 0) || 0; };
  function odoNow() {
    const b = store.get("car.odoBase", null);
    if (!b) return null;
    return { km: Math.round(b.km + Math.max(0, gpsKmNow() - b.gps)), obd: !!b.obd };
  }
  function setOdo(km, obd) { store.set("car.odoBase", { km, gps: gpsKmNow(), obd: !!obd, at: Date.now() }); }
  const kmFmt = (n) => Math.round(n).toLocaleString("en-US");
  function serviceLeft() { const at = store.get("car.serviceKm", 0), o = odoNow(); return at && o ? at - o.km : null; }
  const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const daysTo = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Math.round((new Date(y, m - 1, d).getTime() - dayStart(new Date())) / 86400000); };
  const papers = () => store.get("car.papers", {});
  const places = () => store.get("car.places", []);
  const navApp = () => { const a = store.get("car.navApp", "mk"); return a === "mk" && !ownOn() ? "google" : a; };
  /* Trip computer (CarLocation.java counts trips from the GPS: car.trip now, car.trips history). */
  const TRIP_GAP = 5 * 60 * 1000;
  const curTrip = () => { const t = store.get("car.trip", null); return t && t.start && Date.now() - t.last < TRIP_GAP ? t : null; };
  const allTrips = () => { const l = store.get("car.trips", []); const c = store.get("car.trip", null); return c && c.start && Date.now() - c.last >= TRIP_GAP && c.km >= 0.3 ? [{ ...c, end: c.last }].concat(l) : l; };
  const durFmt = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `${m} ${lang === "ar" ? "د" : "min"}` : `${Math.floor(m / 60)}${lang === "ar" ? "س" : "h"} ${m % 60}${lang === "ar" ? "د" : "m"}`; };
  const km1 = (n) => (n < 10 ? n.toFixed(1) : Math.round(n).toLocaleString("en-US")) + (lang === "ar" ? " كم" : " km");
  const avgKmh = (t) => (t.moving > 60000 ? Math.round(t.km / (t.moving / 3600000)) : 0);
  const sum = (l) => l.reduce((a, t) => a + (t.km || 0), 0);
  const tripStats = (t, end) => [durFmt((end || t.end || Date.now()) - t.start), avgKmh(t) ? `${T("trAvg")} ${avgKmh(t)} km/h` : "", t.max ? `${T("trMax")} ${t.max} km/h` : ""].filter(Boolean).join(" · ");
  /* Fuel log: car.fuel [{at, cost, litres, km}], newest first. */
  const CURRENCIES = ["AED", "SAR", "QAR", "KWD", "BHD", "OMR", "JOD", "EGP", "USD", "EUR"];
  const ccy = () => store.get("car.currency", "AED");
  const money = (n) => `${!n ? "0" : n >= 100 ? Math.round(n).toLocaleString("en-US") : n.toFixed(n < 1 ? 2 : 1)} ${ccy()}`;
  const fuels = () => store.get("car.fuel", []);
  /* Fuel by calendar month: car.fuelPrices {"2026-12": {t: "95", p: {"95": 2.58}}}, each month with its own
     price and type; the sums are in fueltrips.js, shared with the phone page. */
  const FT = window.FuelTrips, FUELS = ["98", "95", "91", "diesel"];
  const fuelType = () => String(store.get("car.fuelType", "95"));
  const fuelData = () => ({ fuel: fuels(), prices: store.get("car.fuelPrices", {}), car: carTrips(), gps: allTrips(), now: curTrip() });
  const monthName = (key, short) => { const [y, m] = key.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString(lang === "ar" ? "ar-AE-u-nu-latn-ca-gregory" : "en-GB", { month: short ? "short" : "long", year: "numeric" }); };
  const priceFmt = (p) => `${p.toFixed(3).replace(/0$/, "")} ${ccy()}`;
  let fuMonth = "";
  function setMonthPrice(key, type, price) {
    const all = store.get("car.fuelPrices", {}), m = all[key] || { t: type, p: {} };
    m.t = type;
    if (price > 0) m.p[type] = Math.round(price * 1000) / 1000;
    all[key] = m;
    store.set("car.fuelPrices", all);
  }
  /* The adapter's trips, kept here too: the helper holds only its last 60. car.obdTrips, oldest first. */
  let obdTripsKept = null, keptSig = "";
  const carTrips = () => obdTripsKept || (obdTripsKept = store.get("car.obdTrips", []));
  function keepTrips() {
    const cur = obd.trip, over = cur && cur.km > 0.3 && Date.now() - cur.last > 10 * 60000 ? [cur] : [], list = (obd.trips || []).concat(over);
    if (!list.length) return;
    const sig = list.length + "|" + list[list.length - 1].start + "|" + list[list.length - 1].last;
    if (sig === keptSig) return;
    keptSig = sig;
    const gone = store.get("car.obdGone", { at: 0, ids: [] }), by = {}, was = carTrips();
    for (const t of was) by[t.start] = t;
    let changed = false;
    for (const t of list) if (t.last > gone.at && !gone.ids.includes(t.start) && (!by[t.start] || by[t.start].last !== t.last || by[t.start].km !== t.km)) { by[t.start] = t; changed = true; }
    if (!changed) return;
    obdTripsKept = Object.values(by).sort((a, b) => a.start - b.start).slice(-600);
    store.set("car.obdTrips", obdTripsKept);
  }
  function dropTrip(t) { // null: all of them
    const gone = store.get("car.obdGone", { at: 0, ids: [] });
    if (t) gone.ids = gone.ids.concat(t.start).slice(-80); else { gone.at = Date.now(); gone.ids = []; }
    store.set("car.obdGone", gone);
    obdTripsKept = t ? carTrips().filter((x) => x.start !== t.start) : [];
    keptSig = "";
    store.set("car.obdTrips", obdTripsKept);
    const mine = (x) => !t || (t.routes || []).includes(x.start), c = store.get("car.trip", null);
    store.set("car.trips", store.get("car.trips", []).filter((x) => !mine(x)));
    if (c && mine(c) && !curTrip()) store.set("car.trip", null);
    try { if (t) (t.routes || []).forEach((x) => TV.deleteRoute(String(x))); else TV.deleteRoute("all"); } catch (e) {}
    try { TV.shareSync(true); } catch (e) {}
  }
  const tripDate = (t) => new Date(t).toLocaleDateString(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", { weekday: "short", day: "numeric", month: "short" });
  const timeFmt = (t) => `${D.hm(new Date(t))} ${ampm(new Date(t))}`;
  // Our other apps, on Google Play.
  const OUR_APPS = [["com.mushaf.myapp", "abMushaf", "abMushafSub", "ق", "#0E3B2E", "#E2BC74"], ["com.koussa.islamicazkar", "abAzkar", "abAzkarSub", "ذ", "#1B2F5B", "#9FD3FF"]];
  const hasApp = (p) => { try { return TV.hasApp(p); } catch (e) { return false; } };
  const openStore = (p) => { try { TV.openStore(p); } catch (e) { try { TV.openUrl("https://play.google.com/store/apps/details?id=" + p); } catch (e2) {} } };
  let csTab = "speed";
  // Read-only tabs that can open while driving.
  const DRIVE_OK = ["about", "places", "map"];
  function openSettings(tab) {
    if (tab === "trips") return openObd("trip"); // one list for GPS and car trips
    if (!DRIVE_OK.includes(tab) && lockedNow()) return;
    if (has("cc-open")) closeCC();
    closeDrawer(true);
    if (tab) csTab = tab;
    document.body.classList.add("cset-open");
    renderSettings();
    if (csTab === "fuel" && obdSupport() >= 4) obdCmd("state"); // the totals a new fill-up is compared with
    if (csTab === "driving") askCard();
  }
  function closeSettings() { document.body.classList.remove("cset-open"); }
  const csBtn = (act, label, on, extra = "") => `<button class="pk-btn${on ? " main" : ""}" data-cs="${act}" ${extra}>${escapeHtml(label)}</button>`;
  function renderSettings() {
    const tabs = [["fuel", "csFuel"], ["speed", "csSpeed"], ["papers", "csPapers"], ["places", "csPlaces"], ...(typeof TV !== "undefined" && TV.mapState ? [["map", "csMap"]] : []), ["driving", "csDriving"], ...(typeof TV !== "undefined" && TV.shareState ? [["share", "csShare"]] : []), ["about", "csAbout"]];
    const sl = serviceLeft();
    const due = PAPERS.some(([k]) => papers()[k] && daysTo(papers()[k]) <= 30) || (sl != null && sl <= 1000);
    $("csTabs").innerHTML = tabs.map(([k, t]) => `<button class="cs-tab${k === csTab ? " on" : ""}${k === "papers" && due ? " due" : ""}" data-tab="${k}">${escapeHtml(T(t))}</button>`).join("");
    let h = "";
    if (csTab === "speed") {
      const lim = store.get("car.speedLimit", 0), voice = store.get("car.speedVoice", true);
      const opts = [0, 60, 80, 100, 120, 140];
      h = `<div class="cs-h">${escapeHtml(lim ? T("spOn", lim) : T("csSpeed") + ": " + T("spOff"))}</div>
        <div class="cs-chips">${opts.map((n) => csBtn("limit", n ? n + " km/h" : T("spOff"), n === lim, `data-v="${n}"`)).join("")}${csBtn("limitCustom", opts.includes(lim) ? T("spCustom") : lim + " km/h", !opts.includes(lim))}</div>
        <div class="cs-row"><span>${escapeHtml(T("spVoice"))}</span>${csBtn("voice", T(voice ? "dlOn" : "dlOff"), voice)}</div>
        <p class="ob-hint">${escapeHtml(T("spHint"))}</p>`;
    } else if (csTab === "papers") {
      const all = papers();
      h = `<p class="ob-hint">${escapeHtml(T("ppHint"))}</p><div class="cs-list">${PAPERS.map(([k, t]) => {
        const v = all[k], d = v ? daysTo(v) : null;
        const cls = d == null ? "" : d < 0 ? "bad" : d <= 30 ? "warn" : "";
        return `<div class="cs-item ${cls}"><div><b>${escapeHtml(T(t))}</b><span>${escapeHtml(d == null ? T("ppNone") : d < 0 ? T("ppPast", -d) : T("ppLeft", d))}</span></div>
          <input type="date" data-paper="${k}" value="${v || ""}">${v ? csBtn("paperClear", T("ppClear"), false, `data-k="${k}"`) : ""}</div>`;
      }).join("")}${(() => {
        const at = store.get("car.serviceKm", 0), o = odoNow(), left = serviceLeft();
        const cls = left == null ? "" : left <= 0 ? "bad" : left <= 1000 ? "warn" : "";
        return `<div class="cs-item ${cls}"><div><b>${escapeHtml(T("svAt"))}${at ? ": " + kmFmt(at) + " km" : ""}</b><span>${escapeHtml(!at ? T("ppNone") : left == null ? T("svNeedOdo") : left <= 0 ? T("svOver", kmFmt(-left)) : T("svLeft", kmFmt(left)))}</span></div>
            ${csBtn("svAt", T("svSet"))}${at ? csBtn("svClear", T("ppClear")) : ""}</div>
          <div class="cs-item"><div><b>${escapeHtml(T("svOdo"))}${o ? ": " + kmFmt(o.km) + " km" : ""}</b><span>${escapeHtml(!o ? T("ppNone") : o.obd ? T("svFromCar") : T("svFromGps"))}</span></div>${csBtn("svOdo", T("svSet"))}</div>`;
      })()}</div><div class="xf-btns">${csBtn("svLog", X("svLog"), true)}</div>`;
    } else if (csTab === "places") {
      const list = places(), app = navApp();
      h = `<div class="cs-row"><span>${escapeHtml(T("plApp"))}</span><div class="cs-chips">${ownOn() ? csBtn("navApp", T("mpMk"), app === "mk", 'data-v="mk"') : ""}${csBtn("navApp", T("plGoogle"), app === "google", 'data-v="google"')}${csBtn("navApp", T("plWaze"), app === "waze", 'data-v="waze"')}</div></div>
        <div class="cs-list">${list.length ? list.map((p, i) => `<div class="cs-item"><div><b>${escapeHtml(p.name)}</b><span>${escapeHtml(p.addr || `${p.lat}, ${p.lon}`)}</span></div>${i ? csBtn("placeUp", "↑", false, `data-i="${i}"`) : ""}${csBtn("placeDel", T("plDel"), false, `data-i="${i}"`)}</div>`).join("") : `<div class="ob-none">${escapeHtml(T("plNone"))}</div>`}</div>
        <div class="xf-btns">${csBtn("placeHere", T("plHere"))}${ownOn() ? csBtn("pickMap", T("mkPickMap"), false, 'data-v="places"') + csBtn("pickFind", T("mkPickFind"), true, 'data-v="places"') : csBtn("placeAddr", T("plAddr"), true)}</div>
        ${ownOn() ? `<div class="cs-h">${escapeHtml(T("mkButtons"))}</div><div class="cs-list">${["home", "work", "mosque", "fuel"].map((f) => { const q = favs()[f]; return `<div class="cs-item"><div><b>${escapeHtml(T(f))}</b><span>${escapeHtml(q ? q.n || q.addr || `${q.lat}, ${q.lon}` : T(f === "home" || f === "work" ? "mkNotSet" : "mkNearest"))}</span></div>${q ? csBtn("favDel", T("plDel"), false, `data-v="${f}"`) : ""}${csBtn("pickMap", T("mkPickMap"), false, `data-v="${f}"`)}${csBtn("pickFind", T("mkFind"), !q, `data-v="${f}"`)}</div>`; }).join("")}</div>` : ""}
        <p class="ob-hint">${escapeHtml(T("plHint"))}</p>`;
    } else if (csTab === "map") {
      const m = mapState(), mk = store.get("car.mapSrc", "mk") === "mk", mb = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + " GB" : Math.round(n / 1e6) + " MB");
      h = `<div class="cs-row"><span>${escapeHtml(T("mpSrc"))}</span><div class="cs-chips">${csBtn("mapSrc", T("mpMk"), mk, 'data-v="mk"')}${csBtn("mapSrc", T("mpGoogle"), !mk, 'data-v="google"')}</div></div>
        ${mk ? `<div class="cs-item"><div><b>${escapeHtml(T("trTitle"))}</b><span>${escapeHtml(T(trafficKey() ? "trHave" : "trHow"))}</span></div>${trafficKey() ? csBtn("trafficDel", T("plDel")) : csBtn("trafficKey", T("trEnter"), true)}</div>` : ""}
        <div class="cs-h">${escapeHtml(T("mpAreas"))}</div><p class="ob-hint">${escapeHtml(T("mpHint"))}</p>
        ${m.error ? `<p class="sh-er">${escapeHtml(T(m.error === "space" ? "mpSpace" : "mpErr"))}</p>` : ""}
        <div class="cs-list">${m.packs.length ? m.packs.map((p) => {
          const on = m.busy === p.id, pc = on && m.total ? Math.min(100, m.done / m.total * 100) : 0, x = `data-v="${p.id}"`;
          return `<div class="cs-item"><div><b>${escapeHtml(lang === "ar" ? p.ar : p.en)}</b><span><bdi>${on ? `${mb(m.done)} / ${mb(m.total || p.size)}` : mb(p.size)}</bdi>${on ? "" : " · " + escapeHtml((p.have ? T("mpHave") + " · " : "") + p.date)}</span>${on ? `<div class="mp-bar"><i style="width:${pc.toFixed(1)}%"></i></div>` : ""}</div>
            ${on ? csBtn("mapHalt", T("mpStop"), false, x) : (p.have ? (p.newer ? csBtn("mapGet", T("mpNew"), true, x + (m.busy ? " disabled" : "")) : "") + csBtn("mapDrop", T("mpDel"), false, x) : csBtn("mapGet", T("mpGet"), true, x + (m.busy ? " disabled" : "")))}</div>`;
        }).join("") : `<div class="ob-none">${escapeHtml(T("mpNoList"))}</div>`}</div>
        <p class="ob-hint">${escapeHtml(T("mpCredit"))}</p>`;
    } else if (csTab === "fuel") {
      const l = fuels(), d = fuelData(), nowK = FT.monthKey(Date.now()), key = fuMonth || nowK, all = FT.months(d), u = FT.usage(d), next = FT.step(nowK, 1);
      const m = all.find((x) => x.key === key) || { km: 0, litres: 0, paid: 0, cost: null, price: 0, perKm: null, trips: 0 }, saved = d.prices[key], type = saved ? saved.t : fuelType();
      const ab = (x) => (x.est ? T("fuAbout") + " " : ""), tile = (n, v, sm) => `<div class="tr-tile"><span>${escapeHtml(n)}</span><b>${v}</b><small>${escapeHtml(sm || "")}</small></div>`;
      const src = m.price ? (m.set ? "" : T("fuFills")) : "", rows = all.filter((x) => x.key <= next).slice(0, 14);
      h = `<div class="fu-head"><div class="fu-nav">${csBtn("fuMonth", "‹", false, `data-v="${FT.step(key, -1)}" aria-label="-"`)}<b>${escapeHtml(monthName(key))}</b>${csBtn("fuMonth", "›", false, `data-v="${FT.step(key, 1)}" aria-label="+" ${key >= next ? "disabled" : ""}`)}</div>
          <div class="cs-chips"><span class="fu-l">${escapeHtml(T("fuType"))}</span>${FUELS.map((t) => csBtn("fuelType", T("fuTypes")[t], t === type, `data-v="${t}"`)).join("")}</div></div>
        <div class="cs-item fu-price${m.set ? "" : " warn"}"><div><b><bdi>${escapeHtml(m.price ? priceFmt(m.price) : T("fuNoPrice"))}</bdi></b><span>${escapeHtml(T("fuPrice", monthName(key)) + (src ? " · " + src : ""))}</span></div>${csBtn("fuelPrice", T(m.set ? "fuChange" : "fuSet"), !m.set)}</div>
        <div class="tr-tiles">${tile(T("fuCost"), m.cost == null ? "–" : money(m.cost), m.cost == null ? (m.price ? T("fuNoLitres") : T("fuNoPrice")) : `${ab(m)}${m.litres.toFixed(1)} L × ${priceFmt(m.price)}`)}
          ${tile(T("fuDriven"), km1(m.km), T("trTrips", m.trips) + (m.paid ? " · " + T("fuPaidAll", money(m.paid)) : ""))}
          ${tile(T("fuPerKm"), m.perKm == null ? "–" : money(m.perKm), u ? `${T("fuUse")} ${u.use.toFixed(1)} L/100 km` : T("fuNeed"))}</div>
        <p class="ob-hint">${escapeHtml(T("fuRule"))}</p>
        <div class="xf-btns">${csBtn("fuelAdd", T("fuAdd"), true)}</div>
        ${rows.length > 1 || (rows[0] && rows[0].key !== key) ? `<div class="cs-h">${escapeHtml(T("fuMonths"))}</div><div class="cs-list">${rows.map((x) => `<div class="cs-item"><div><b>${escapeHtml(monthName(x.key))}</b><span>${escapeHtml([km1(x.km), x.litres ? ab(x) + x.litres.toFixed(1) + " L" : "", x.price ? priceFmt(x.price) + "/L" : T("fuNoPrice"), x.type ? T("fuTypes")[x.type] : ""].filter(Boolean).join(" · "))}</span></div><b class="fu-sum"><bdi>${x.cost == null ? "–" : money(x.cost)}</bdi></b>${csBtn("fuMonth", T("abOpen"), x.key === key, `data-v="${x.key}"`)}</div>`).join("")}</div>` : ""}
        <div class="cs-h">${escapeHtml(T("fuLog"))}</div>
        <div class="cs-list">${l.length ? l.slice(0, 12).map((f, i) => { const li = FT.litres(d, f); return `<div class="cs-item"><div><b>${escapeHtml(tripDate(f.at) + " · " + money(f.cost))}</b><span>${escapeHtml([li ? T("fuL", Math.round(li * 100) / 100) : "", li ? priceFmt(f.cost / li) + "/L" : "", f.km ? T("fuOdo", kmFmt(f.km)) : ""].filter(Boolean).join(" · "))}</span></div>${csBtn("fuelDel", T("fuDel"), false, `data-i="${i}"`)}</div>`; }).join("") : `<div class="ob-none">${escapeHtml(T("fuNone"))}</div>`}</div>
        <div class="cs-row"><span>${escapeHtml(T("fuCurrency"))}</span><div class="cs-chips">${CURRENCIES.map((c) => csBtn("currency", c, c === ccy(), `data-v="${c}"`)).join("")}</div></div>
        <p class="ob-hint">${escapeHtml(T("fuHint"))}</p>`;
    } else if (csTab === "share") {
      const st = shareState(), er = st.error && !st.busy ? T("shErr")[st.error] || T("shErr").failed : "", keep = store.get("car.routes", true) !== false;
      const routes = `<div class="cs-item"><div><b>${escapeHtml(T("shRoutes"))}</b><span class="wrap">${escapeHtml(T("shRoutesHint"))}</span></div>${csBtn("routes", T(keep ? "dlOn" : "dlOff"), keep)}</div>`;
      if (!st.on) h = `<div class="cs-h">${escapeHtml(T("csShare"))}</div><p class="ob-hint">${escapeHtml(T("shIntro"))}</p><ul class="sh-how">${T("shHow").map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
        ${st.gone && !st.busy ? `<p class="ob-hint">${escapeHtml(T("shGone"))}</p>` : ""}<div class="xf-btns">${csBtn("shareOn", T(st.busy ? "shBusy" : "shOn"), true, st.busy ? "disabled" : "")}</div>${routes}`;
      else {
        const q = (() => { try { const c = qrcode(0, "M"); c.addData(st.url); c.make(); return `<img src="${c.createDataURL(6, 12)}" alt="">`; } catch (e) { return ""; } })();
        h = `<div class="sh-on"><div class="sh-qr">${q}</div><div><b>${escapeHtml(T("shScan"))}</b><p class="ob-hint" dir="ltr">mklnchr.pages.dev/trips</p>
          <p class="${er ? "sh-er" : "sh-ok"}">${escapeHtml(st.busy ? T("shBusy") : er || (st.at ? T("shLast", tripDate(st.at) + " " + timeFmt(st.at)) : T("shNever")))}</p>
          <div class="xf-btns">${csBtn("shareNow", T("shNow"), true, st.busy ? "disabled" : "")}${csBtn("shareOn", T("shNew"), false, st.busy ? "disabled" : "")}</div>
          <p class="ob-hint">${escapeHtml(T("shForgot"))}</p></div></div>${routes}
          <div class="xf-btns">${csBtn("shareOff", T(Date.now() - shArmed < 4000 ? "shSure" : "shStop"), Date.now() - shArmed < 4000, st.busy ? "disabled" : "")}</div>` + remoteBox();
      }
    } else if (csTab === "about") {
      let v = "";
      try { v = JSON.parse(TV.appVersion()).version || ""; } catch (e) {}
      h = `<div class="ab-head"><b>${escapeHtml(T("abTitle"))} ${escapeHtml(v)}</b><span>${escapeHtml(T("abBy"))}</span></div>
        <div class="cs-h">${escapeHtml(T("abMore"))}</div><p class="ob-hint">${escapeHtml(T("abMoreSub"))}</p>
        <div class="cs-list">${OUR_APPS.map(([p, n, d, g, bg, fg]) => `<div class="cs-item ab-app"><i style="background:${bg};color:${fg}">${g}</i><div><b>${escapeHtml(T(n))}</b><span>${escapeHtml(T(d))}</span></div>${hasApp(p) ? csBtn("appOpen", T("abOpen"), false, `data-p="${p}"`) : csBtn("appGet", T("abGet"), true, `data-p="${p}"`)}</div>`).join("")}</div>
        <div class="xf-btns">${csBtn("site", T("abSite"))}</div>
        <p class="ob-hint">${escapeHtml(T("abShare"))}</p>${problems()}`;
    } else {
      const on = store.get("car.driveLock", true) !== false;
      h = `<div class="cs-row"><span>${escapeHtml(T("dlLock"))}</span>${csBtn("lock", T(on ? "dlOn" : "dlOff"), on)}</div><p class="ob-hint">${escapeHtml(T("dlHint"))}</p>`;
      if (typeof TV !== "undefined" && TV.cardWay) {
        const w = TV.cardWay(), old = helperCode() < 15;
        h += `<div class="cs-item${w > 0 ? "" : " warn"}"><div><b>${escapeHtml(T("cdTitle"))}</b><span class="wrap">${escapeHtml(T(w > 0 ? "cdOn" : old ? "cdOld" : w < 0 ? "cdWait" : "cdOff"))}</span></div>${w > 0 ? "" : old ? csBtn("cardOld", T("obUpdates"), true) : csBtn("cardAllow", T("cdAllow"), true)}${csBtn("cardTry", T("cdTry"))}</div>`;
      }
    }
    $("csBody").innerHTML = h;
  }
  // Two quiet minutes in safe mode: everything back on, once nothing is open.
  if (SAFE) setTimeout(function back() {
    if (paused || has("cset-open") || has("obd-open") || has("cc-open")) return setTimeout(back, 20000);
    try { TV.leaveSafe(); } catch (e) { return; }
    if (!TV.safeMode()) location.reload();
  }, 120000);
  let shArmed = 0;
  const shareState = () => { try { return JSON.parse(TV.shareState()); } catch (e) { return {}; } };
  const helperCode = () => { try { return JSON.parse(TV.mediaAccess()).helper || 0; } catch (e) { return 0; } };
  window.onShare = () => { if (has("cset-open") && csTab === "share") renderSettings(); };
  /* ---------- Control from my phone (Remote.java) ---------- */
  const rmState = () => { try { return JSON.parse(TV.remoteState()); } catch (e) { return null; } };
  window.onRemoteState = window.onShare;
  function remoteBox() {
    const r = rmState(), esc = escapeHtml;
    if (!r) return "";
    const er = r.error && !r.busy ? T("rmErr")[r.error] || T("rmErr").failed : "", dis = r.busy ? "disabled" : "";
    if (!r.on) return `<div class="cs-h">${esc(T("rmT"))}</div><p class="ob-hint">${esc(T("rmIntro"))}</p><ul class="sh-how">${T("rmHow").map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${er ? `<p class="sh-er">${esc(er)}</p>` : ""}<div class="xf-btns">${csBtn("rmOn", T(r.busy ? "shBusy" : "rmOn"), true, dis)}</div>`;
    return `<div class="cs-h">${esc(T("rmT"))}</div><p class="${er ? "sh-er" : "sh-ok"}">${esc(r.busy ? T("shBusy") : er || (r.at ? T("rmLive", timeFmt(r.at)) : T("rmWait")))}</p>
      <div class="xf-btns">${csBtn("rmNew", T("rmNew"), false, dis).replace('"rmNew"', '"rmOn"')}${csBtn("rmOff", T("rmOff"), false, dis)}</div>
      <div class="cs-h">${esc(T("rmLog"))}</div><div class="cs-list rm-log">${r.log.length ? r.log.slice(0, 12).map((c) => `<div class="cs-item"><div><b>${esc(T("rmK")[c.k] || T("rmK")["?"])}${c.d ? ": " + esc(c.d) : ""}</b><span>${esc(T("rmSt")[c.st] || "")} · ${esc(tripDate(c.at) + " " + timeFmt(c.at))}</span></div></div>`).join("") : `<div class="ob-none">${esc(T("rmNone"))}</div>`}</div>`;
  }
  const rmDone = (n, st) => { try { TV.remoteDone(n, st); } catch (e) {} };
  const okPlace = (p) => (p && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && typeof p.n === "string" && p.n.trim() ? { lat: +p.lat, lon: +p.lon, n: p.n.trim().slice(0, 60) } : null);
  // One change of the settings, only what the phone's page can ask for. False: it made no sense.
  function rmSet(c) {
    const p = okPlace(c.place), v = +c.v;
    if (c.what === "fav") { if (!["home", "work", "mosque", "fuel"].includes(c.f) || !p) return false; setFav(c.f, p); }
    else if (c.what === "favDel") { if (!["home", "work", "mosque", "fuel"].includes(c.f)) return false; setFav(c.f, null); }
    else if (c.what === "place") { if (!p) return false; store.set("car.places", places().filter((x) => x.name !== p.n).concat({ name: p.n, lat: p.lat, lon: p.lon }).slice(-60)); }
    else if (c.what === "placeDel") store.set("car.places", places().filter((x) => x.name !== c.name));
    else if (c.what === "limit") { if (!(v === 0 || (v >= 20 && v <= 240))) return false; setLimit(Math.round(v)); }
    else if (c.what === "price") { if (!/^\d{4}-\d\d$/.test(c.month) || !T("fuTypes")[c.type] || !(v > 0 && v < 1000)) return false; setMonthPrice(c.month, c.type, v); }
    else if (c.what === "paper") {
      if (!PAPERS.some(([k]) => k === c.key) || !(c.date === "" || /^\d{4}-\d\d-\d\d$/.test(c.date))) return false;
      const all = papers(), seen = store.get("car.paperSeen", {});
      if (c.date) all[c.key] = c.date; else delete all[c.key];
      delete seen[c.key];
      store.set("car.papers", all); store.set("car.paperSeen", seen);
    } else if (c.what === "service") { if (!(v >= 0 && v < 2e6)) return false; store.set("car.serviceKm", Math.round(v)); store.set("car.serviceTier", 0); }
    else return false;
    if (has("cset-open")) renderSettings();
    return true;
  }
  let rmShown = "";
  function rmCard(c, title, text, main, act, no) {
    let el = $("rmcard");
    if (!el) { el = document.createElement("div"); el.id = "rmcard"; el.className = "glass solid"; el.setAttribute("role", "dialog"); document.body.appendChild(el); }
    rmShown = c.n;
    el.innerHTML = `<div class="rm-t">${escapeHtml(title)}</div><div class="rm-x" dir="auto">${escapeHtml(text)}</div><div class="xf-btns"><button class="pk-btn main" data-r="y">${escapeHtml(main)}</button>${no ? `<button class="pk-btn" data-r="n">${escapeHtml(no)}</button>` : ""}</div>`;
    el.hidden = false;
    el.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; el.hidden = true; rmShown = ""; rmDone(c.n, b.dataset.r === "y" ? "done" : "no"); if (b.dataset.r === "y") act(); setTimeout(() => window.onRemote(false), 600); };
  }
  // The phone's commands. fresh: one has just come. Destinations ask at once; the rest waits for the car to stop.
  window.onRemote = (fresh) => {
    let q;
    try { q = JSON.parse(TV.remoteQueue()); } catch (e) { return; }
    if (!q.length) return;
    const still = kmhNow() < 10 && !(obd.status === "connected" && (obd.values || {}).speed >= 10), away = paused;
    for (const c of q) {
      if (c.n === rmShown) continue;
      if (Date.now() > c.exp + 60000) { rmDone(c.n, "late"); continue; }
      if (c.k === "dest") {
        const p = okPlace(c.place);
        if (!p) { rmDone(c.n, "refused"); continue; }
        if (away) { if (fresh && c === q[q.length - 1]) try { TV.notifyTravelDua(T("rmDest"), p.n + "\n" + T("rmHome")); } catch (e) {} }
        else if (!rmShown) rmCard(c, T("rmDest"), p.n, T("rmGo"), () => navTo({ lat: p.lat, lon: p.lon, name: p.n, n: p.n }), T("rmNo"));
      } else if (!still) continue;
      else if (c.k === "msg") {
        const x = String(c.text || "").trim().slice(0, 140);
        if (!x) rmDone(c.n, "refused");
        else if (away) { try { TV.notifyTravelDua(T("rmMsg"), x); } catch (e) {} rmDone(c.n, "done"); }
        else if (!rmShown) rmCard(c, T("rmMsg"), x, T("rmOk"), () => {});
      } else if (c.k === "set") {
        let ok = false;
        try { ok = rmSet(c); } catch (e) {}
        rmDone(c.n, ok ? "done" : "refused");
        if (ok && !away) toast(T("rmSaved", T("rmK")["set." + c.what]), 5000);
      } else if (c.k === "update") { if (!away && window.MKUpdate) { rmDone(c.n, "done"); window.MKUpdate.start(); } }
      else rmDone(c.n, "refused");
    }
  };
  setTimeout(() => window.onRemote(false), 9000);
  setInterval(() => { if (!paused && !SAFE) window.onRemote(false); }, 8000);
  setInterval(() => { if (!paused && !SAFE) try { TV.shareSync(false); } catch (e) {} }, 60000);
  // How the helper can draw its cards now (its answer takes a moment).
  function askCard() {
    try { TV.checkCard(); } catch (e) { return; }
    for (const ms of [400, 1500, 4000]) setTimeout(() => has("cset-open") && csTab === "driving" && renderSettings(), ms);
  }
  // A card had to be shown as Android's own notification: say once how to change that.
  function cardMissed() {
    if (!store.get("car.cardMissed", false) || store.get("car.cardTold", 0) > Date.now() - 7 * 864e5) return;
    store.set("car.cardMissed", false); store.set("car.cardTold", Date.now());
    toast(T("cdMissed"), 10000);
  }
  // A new month without a price, once, for those who set prices.
  function checkPrice() {
    const all = store.get("car.fuelPrices", {}), key = FT.monthKey(Date.now()), keys = Object.keys(all);
    if (!keys.length || (all[key] && all[key].p[all[key].t] > 0) || store.get("car.priceTold", "") === key || new Date().getFullYear() < 2025) return;
    store.set("car.priceTold", key);
    toast(T("fuNow", monthName(key)), 10000);
  }
  setTimeout(() => { try { TV.checkCard(); } catch (e) {} cardMissed(); checkPrice(); }, 14000);
  setInterval(() => { if (!paused) { cardMissed(); checkPrice(); } }, 30 * 60000);
  // The last error that closed the launcher or the helper, to photograph and send.
  function problems() {
    let own = "", help = "";
    try { own = TV.lastProblem() || ""; } catch (e) {}
    try { help = JSON.parse(TV.obdState()).crash || ""; } catch (e) {}
    const box = (n, t) => (t ? `<div class="cs-h">${escapeHtml(n)}</div><pre class="ab-err" dir="ltr">${escapeHtml(t)}</pre>` : "");
    try { own = ("" + (own ? own + "\n\n" : "") + (TV.deviceReport ? TV.deviceReport() : "")).trim(); } catch (e) {}
    const killed = ((own + "\n" + help).match(/CLOSED BY ANDROID, (Home on screen|just started)|FORCE-STOPPED/g) || []).length > 1;
    return own || help ? (killed ? `<p class="sh-er">${escapeHtml(T("abKill"))}</p>` : "") + box(T("abErr"), own) + box(T("abErrHelper"), help) + `<p class="ob-hint">${escapeHtml(T("abErrHint"))}</p>` : "";
  }
  // A typed number: Arabic digits and either decimal mark.
  const digits = (t) => String(t || "").replace(/[\u0660-\u0669]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, (c) => c.charCodeAt(0) - 0x6F0).replace(/[,\u066B]/, ".").replace(/[^\d.]/g, "");
  function askText(title, value, done) {
    zone = "prompt";
    window.onPrompt = (text) => { zone = "grid"; done(text && text.trim() ? text.trim() : null); };
    try { TV.promptText(title, value || ""); } catch (e) { zone = "grid"; }
  }
  function setLimit(n) {
    store.set("car.speedLimit", n);
    try { TV.speedLimitChanged(); } catch (e) {}
    renderSettings();
  }
  $("cset").addEventListener("click", (e) => {
    if (e.target === $("cset")) return closeSettings();
    const tab = e.target.closest("[data-tab]");
    if (tab) { if (!DRIVE_OK.includes(tab.dataset.tab) && lockedNow()) return; csTab = tab.dataset.tab; fuMonth = ""; renderSettings(); if (csTab === "driving") askCard(); return; }
    const b = e.target.closest("[data-cs]");
    if (!b) return;
    const a = b.dataset.cs;
    if (a === "limit") setLimit(+b.dataset.v);
    else if (a === "limitCustom") askText(T("spCustomPrompt"), String(store.get("car.speedLimit", 0) || ""), (t) => { const n = parseInt(t, 10); if (n > 0 && n < 300) setLimit(n); });
    else if (a === "voice") { store.set("car.speedVoice", !store.get("car.speedVoice", true)); try { TV.speedLimitChanged(); } catch (e2) {} renderSettings(); }
    else if (a === "paperClear") { const all = papers(); delete all[b.dataset.k]; store.set("car.papers", all); renderSettings(); }
    else if (a === "svLog") { closeSettings(); openObd("service"); }
    else if (a === "svAt") askText(T("svAtPrompt"), String(store.get("car.serviceKm", 0) || ""), (t) => { const n = parseInt(String(t).replace(/\D/g, ""), 10); if (n > 0) { store.set("car.serviceKm", n); store.set("car.serviceTier", 0); } renderSettings(); });
    else if (a === "svClear") { store.set("car.serviceKm", 0); renderSettings(); }
    else if (a === "svOdo") askText(T("svOdoPrompt"), String((odoNow() || {}).km || ""), (t) => { const n = parseInt(String(t).replace(/\D/g, ""), 10); if (n > 0) setOdo(n, false); renderSettings(); });
    else if (a === "fuMonth") { fuMonth = b.dataset.v; const top = $("csBody").scrollTop; renderSettings(); if (b.closest(".cs-list")) $("csBody").scrollTop = 0; else $("csBody").scrollTop = top; }
    else if (a === "fuelType") {
      const nowK = FT.monthKey(Date.now()), key = fuMonth || nowK, t = b.dataset.v;
      if (key >= nowK) { store.set("car.fuelType", t); if (obdSupport() >= 4) { const k = (obd.cfg || {}).fuelKind; if (t === "diesel" && k !== "diesel") obdCmd("set", "fuelKind=diesel"); else if (t !== "diesel" && k === "diesel") obdCmd("set", "fuelKind=petrol"); } }
      if (key !== nowK || store.get("car.fuelPrices", {})[key]) setMonthPrice(key, t, 0);
      renderSettings();
    }
    else if (a === "fuelPrice") {
      const key = fuMonth || FT.monthKey(Date.now()), m = store.get("car.fuelPrices", {})[key], t = m ? m.t : fuelType();
      askText(T("fuAsk", T("fuTypes")[t], ccy(), monthName(key)), m && m.p[t] ? String(m.p[t]) : "", (x) => { const p = parseFloat(digits(x)); if (p > 0 && p < 1000) setMonthPrice(key, t, p); renderSettings(); });
    }
    else if (a === "shareOn") askText(T("shPass"), "", (x) => { if (!x) return; if (x.trim().length < 6) return toast(T("shShort")); try { TV.shareStart(x); } catch (e2) {} renderSettings(); });
    else if (a === "rmOn") askText(T("rmPass"), "", (x) => { if (!x) return; if (x.length < 8) return toast(T("rmShort")); try { TV.remoteStart(x); } catch (e2) {} renderSettings(); });
    else if (a === "rmOff") { try { TV.remoteStop(); } catch (e2) {} renderSettings(); }
    else if (a === "shareNow") { try { TV.shareSync(true); } catch (e2) {} renderSettings(); }
    else if (a === "shareOff") { if (Date.now() - shArmed < 4000) { shArmed = 0; try { TV.shareStop(); } catch (e2) {} } else { shArmed = Date.now(); setTimeout(() => window.onShare(), 4100); } renderSettings(); }
    else if (a === "routes") { store.set("car.routes", store.get("car.routes", true) === false); renderSettings(); }
    else if (a === "cardAllow") { try { TV.allowCard(); } catch (e2) {} }
    else if (a === "cardOld") { closeSettings(); window.MKUpdate && window.MKUpdate.check(true); }
    else if (a === "cardTry") { try { TV.notifyTravelDua("دعاء السفر", T("cdTryText")); } catch (e2) {} setTimeout(askCard, 1200); }
    else if (a === "currency") { store.set("car.currency", b.dataset.v); renderSettings(); }
    else if (a === "fuelDel") { const l = fuels(); l.splice(+b.dataset.i, 1); store.set("car.fuel", l); renderSettings(); }
    else if (a === "fuelAdd") askText(T("fuPaid", ccy()), "", (t) => {
      const cost = parseFloat(digits(t));
      if (!(cost > 0)) return;
      setTimeout(() => askText(T("fuLitres"), "", (t2) => {
        const litres = parseFloat(digits(t2)) || 0;
        const o = odoNow();
        store.set("car.fuel", [{ at: Date.now(), cost: Math.round(cost * 100) / 100, litres: Math.round(litres * 100) / 100, km: o ? o.km : 0, ...(obd.totals ? { fc: obd.totals.fuel, kc: obd.totals.km } : {}) }].concat(fuels()).slice(0, 300));
        renderSettings();
      }), 300);
    })
    else if (a === "appGet") openStore(b.dataset.p);
    else if (a === "appOpen") { try { TV.launch(b.dataset.p); } catch (e2) {} }
    else if (a === "site") { try { TV.openUrl("https://www.koussa.net"); } catch (e2) {} }
    else if (a === "navApp") { store.set("car.navApp", b.dataset.v); renderSettings(); }
    else if (a === "mapSrc") { store.set("car.mapSrc", b.dataset.v); store.set("car.mapTry", 0); location.reload(); }
    else if (a === "mapGet") { TV.mapGet(b.dataset.v); setTimeout(renderSettings, 200); }
    else if (a === "mapHalt") { TV.mapHalt(); setTimeout(renderSettings, 600); }
    else if (a === "mapDrop") { TV.mapDrop(b.dataset.v); renderSettings(); }
    else if (a === "pickMap" || a === "pickFind") { closeSettings(); ownPick(b.dataset.v, a === "pickFind"); }
    else if (a === "favDel") { setFav(b.dataset.v, null); renderSettings(); }
    else if (a === "trafficKey") trafficAsk();
    else if (a === "trafficDel") trafficSet("");
    else if (a === "placeDel") { const l = places(); l.splice(+b.dataset.i, 1); store.set("car.places", l); renderSettings(); }
    else if (a === "placeUp") { const l = places(), i = +b.dataset.i; if (i > 0) { [l[i - 1], l[i]] = [l[i], l[i - 1]]; store.set("car.places", l); } renderSettings(); }
    else if (a === "placeHere") {
      if (C.location !== "gps" || !C.located) return toast(T("noFix"));
      const at = { lat: +C.latitude.toFixed(6), lon: +C.longitude.toFixed(6) };
      askText(T("plName"), "", (name) => { if (!name) return; store.set("car.places", places().concat({ name: name.slice(0, 30), ...at })); renderSettings(); });
    } else if (a === "placeAddr") {
      askText(T("plName"), "", (name) => {
        if (!name) return;
        setTimeout(() => askText(T("plAddrPrompt"), "", (addr) => { if (!addr) return; store.set("car.places", places().concat({ name: name.slice(0, 30), addr })); renderSettings(); }), 300);
      });
    } else if (a === "lock") { store.set("car.driveLock", store.get("car.driveLock", true) === false); renderSettings(); }
  });
  $("cset").addEventListener("change", (e) => {
    const k = e.target.dataset && e.target.dataset.paper;
    if (!k) return;
    const all = papers();
    if (e.target.value) all[k] = e.target.value; else delete all[k];
    store.set("car.papers", all);
    const seen = store.get("car.paperSeen", {}); delete seen[k]; store.set("car.paperSeen", seen);
    renderSettings();
  });
  $("csClose").addEventListener("click", closeSettings);
  // Settings in the sidebar and the Control Center: MK settings or Android's.
  function settingsMenu(anchor) {
    if (lockedNow()) return;
    showPop([
      [T("mkSettings"), ICON.apps, () => { closePop(); openSettings(); }],
      [T("androidSettings"), ICON.access, () => { closePop(); try { TV.openSettings(); } catch (e) {} }],
    ], anchor);
  }
  // Navigate to a saved place with the chosen app (Waze, or Google Maps).
  function navTo(p) {
    if (navApp() === "mk") {
      if (own.state !== "ready") { setScreen(1); let n = 0; const t = setInterval(() => { if (ownReady()) { clearInterval(t); navTo(p); } else if (!ownOn() || ++n > 40) { clearInterval(t); if (!ownOn()) navTo(p); } }, 300); return; }
      if (p.lat != null) return ownGo(p);
      setScreen(1);
      return ownFind(p.addr, { fav: p.fav, name: p.name, addr: p.addr }); // an address typed before: found once, then kept as a place
    }
    if (navApp() === "waze") {
      const uri = p.addr ? `https://waze.com/ul?q=${encodeURIComponent(p.addr)}&navigate=yes` : `https://waze.com/ul?ll=${p.lat},${p.lon}&navigate=yes`;
      let ok = false;
      try { ok = TV.openIn(uri, "com.waze"); } catch (e) {}
      if (ok) return startTrip();
      toast(T("noWaze"));
    }
    maps("google.navigation:q=" + (p.addr ? encodeURIComponent(p.addr) : `${p.lat},${p.lon}`));
  }
  function placesMenu(anchor) {
    const list = places();
    const acts = list.map((p) => [p.name, ICON.mapsPin, () => { closePop(); navTo(p); }]);
    if (ownOn()) acts.push([T("mkAddPlace"), ICON.pin, () => { closePop(); ownPick("places", true); }]);
    acts.push([T("plEdit"), ICON.rename, () => { closePop(); openSettings("places"); }]);
    showPop(acts, anchor);
  }
  // Paper reminders: a note (and a notification) on the reminder days, once a day.
  function checkPapers() {
    const all = papers(), seen = store.get("car.paperSeen", {}), today = new Date().toISOString().slice(0, 10), notes = [];
    for (const [k, t] of PAPERS) {
      if (!all[k]) continue;
      const d = daysTo(all[k]);
      if (!(d < 0 || [30, 14, 7, 3, 1, 0].includes(d)) || seen[k] === today) continue;
      seen[k] = today;
      notes.push(T("ppDue", T(t), d));
    }
    if (!notes.length) return;
    store.set("car.paperSeen", seen);
    const text = notes.join(" · ");
    toast(text, 9000);
    try { TV.notifyTravelDua(T("csPapers"), text); } catch (e) {}
  }
  setTimeout(checkPapers, 6000);
  setInterval(checkPapers, 3 * 3600000);
  // Service by km: a note when 1,000, 500 and 200 km are left, and once a day when it's due.
  function checkService() {
    const left = serviceLeft();
    if (left == null) return;
    const tiers = [1000, 500, 200, 0], tier = tiers.filter((t) => left <= t).length;
    const today = new Date().toISOString().slice(0, 10), was = store.get("car.serviceTier", 0);
    const daily = left <= 0 && store.get("car.serviceDay", "") !== today;
    if (tier <= was && !daily) return;
    store.set("car.serviceTier", tier);
    if (left <= 0) store.set("car.serviceDay", today);
    const text = left > 0 ? T("svDue", kmFmt(left)) : T("svDueOver", kmFmt(-left));
    toast(text, 9000);
    try { TV.notifyTravelDua(T("ppService"), text); } catch (e) {}
  }
  setTimeout(checkService, 8000);
  setInterval(checkService, 10 * 60000);

  /* ---------------- Car status: the OBD2 adapter, read by MK Car Helper 1.4+ ---------------- */
  // The helper keeps the Bluetooth link, polls the car, checks fault codes and gives the spoken
  // alerts (even when another app is in front); this page shows what it reports.
  let obd = {}, obdTimer = null, obClearArmed = 0, obShowDevices = false, obTab = "home", obSel = "";
  let obMore = {}, obDialPick = -1, obReading = "", obTripSel = "", obTripArmed = 0, obShown = 60, obRoute = 0, obRouteImg = "";
  let obSv = "main", obReport = "", obRace = false, obClearTrips = 0;
  const obdCmd = (c, a) => { try { TV.obdCommand(c, a || "", lang); } catch (e) {} };
  const obdSupport = () => { try { return TV.obdSupport(); } catch (e) { return 0; } };
  const readObd = () => {
    try { obd = JSON.parse(TV.obdState()) || {}; } catch (e) { obd = {}; }
    for (const k of ["trips", "batt", "seen"]) if (obd[k]) obMore[k] = obd[k]; // the histories come along only now and then
    keepTrips();
    // The car's own odometer (OBD PID A6, newer cars) keeps the service count exact.
    const km = obd.status === "connected" && obd.values && obd.values.odometer;
    if (km > 0) { const b = store.get("car.odoBase", null); if (!b || !b.obd || Math.abs(b.km + (gpsKmNow() - b.gps) - km) >= 1) setOdo(km, true); }
  };
  const OB_VALUES = [
    ["speed", "obSpeed", "km/h", 0], ["rpm", "obRpm", "rpm", 0], ["coolant", "obCoolant", "°C", 0], ["oil", "obOil", "°C", 0],
    ["battery", "obBattery", "V", 1], ["fuel", "obFuel", "%", 0], ["load", "obLoad", "%", 0], ["throttle", "obThrottle", "%", 0],
    ["intake", "obIntake", "°C", 0], ["ambient", "obAmbient", "°C", 0], ["runtime", "obRuntime", "min", 0], ["sinceCleared", "obSinceCleared", "km", 0],
    ["odometer", "obOdometer", "km", 0],
  ];
  // How worrying a reading is: "" fine, "warn", "bad".
  function obLevel(k, v, vals) {
    const running = (vals.rpm || 0) > 400;
    if (v == null) return "";
    const max = (obd.cfg || {}).coolantMax || 110, low = (obd.cfg || {}).fuelMin || 10;
    if (k === "coolant") return v >= max ? "bad" : v >= Math.min(103, max) ? "warn" : "";
    if (k === "oil") return v >= 130 ? "bad" : v >= 120 ? "warn" : "";
    if (k === "battery") return v < 5 ? "" : running ? (v < 12.8 ? "bad" : v > 15 ? "warn" : "") : vals.rpm > 0 ? "" : v < 11.9 ? "bad" : v < 12.1 ? "warn" : ""; // turning over: the dip is normal
    if (k === "fuel") return v <= low ? "bad" : v <= Math.max(20, low + 5) ? "warn" : "";
    return "";
  }
  function obFmt(k, v, dec) {
    if (k === "runtime") v = v / 60;
    const n = dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-US");
    return n;
  }
  function openObd(tab) {
    if (has("cc-open")) closeCC();
    closeDrawer(true);
    obShowDevices = false; obTab = "home"; obSel = ""; obDialPick = -1; obReading = ""; obTripSel = ""; obReport = ""; obRace = false;
    if (typeof tab === "string") obTab = tab;
    document.body.classList.add("obd-open");
    readObd();
    renderObd();
    obdCmd("state", "all");
    clearInterval(obdTimer);
    obdTimer = setInterval(() => { if (has("obd-open")) obdCmd("state"); }, 5000);
  }
  window.openObd = openObd;
  function closeObd() { document.body.classList.remove("obd-open"); clearInterval(obdTimer); endRace(); }
  function endRace() { if (obRace && ["stop", "ready", "go"].includes((obd.race || {}).state)) obdCmd("racestop"); obRace = false; clearInterval(raceTimer); }
  const obBtn = (id, label, main, attr) => `<button class="pk-btn${main ? " main" : ""}" data-ob="${id}"${attr ? " " + attr : ""}>${escapeHtml(label)}</button>`;
  function obMessage(text, buttons) {
    return `<div class="ob-msg"><p>${escapeHtml(text)}</p>${buttons ? `<div class="xf-btns">${buttons}</div>` : ""}</div>`;
  }
  /* The Car status screen: overview (health + gauges), issues explained, all readings, adapter. */
  const SEV_ICON = {
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8.2 2.5h7.6l5.7 5.7v7.6l-5.7 5.7H8.2l-5.7-5.7V8.2z"/><path d="M12 7.5v5.5M12 16.6v.1"/></svg>',
    soon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4.5M12 17v.1"/></svg>',
    later: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.5v.1"/></svg>',
    wait: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14M6.5 17v2M17.5 17v2M3.5 13l1.8-5a2 2 0 0 1 1.9-1.4h9.6a2 2 0 0 1 1.9 1.4l1.8 5v4h-17z"/></svg>',
  };
  // Everything worth telling the driver: warnings from the live readings, then the fault codes.
  const obIssues = () => (window.OBD_INFO ? window.OBD_INFO.issues(obd, lang) : []);
  const sevName = (s) => (window.OBD_INFO ? window.OBD_INFO.SEV[s][lang === "ar" ? "ar" : "en"] : s);
  // Every reading Car status knows: [key, PID, English, Arabic, unit, decimals, group, min, max].
  const OB_READ = [
    ["rpm", "0C", "Engine RPM", "دورات المحرك", "rpm", 0, "engine", 0, 7000], ["load", "04", "Engine load", "حمل المحرك", "%", 0, "engine", 0, 100],
    ["coolant", "05", "Engine temp", "حرارة المحرك", "°C", 0, "engine", 40, 130], ["oil", "5C", "Oil temp", "حرارة الزيت", "°C", 0, "engine", 40, 150],
    ["timing", "0E", "Ignition timing", "توقيت الإشعال", "°", 1, "engine", -10, 50], ["runtime", "1F", "Engine on", "منذ تشغيل المحرك", "min", 0, "engine", 0, 0],
    ["maf", "10", "Air flow (MAF)", "تدفق الهواء (MAF)", "g/s", 1, "air", 0, 60], ["map", "0B", "Intake pressure", "ضغط السحب", "kPa", 0, "air", 0, 110],
    ["intake", "0F", "Intake air", "هواء السحب", "°C", 0, "air", 0, 80], ["throttle", "11", "Throttle", "دواسة الوقود", "%", 0, "air", 0, 100],
    ["baro", "33", "Air pressure", "الضغط الجوي", "kPa", 0, "air", 80, 105], ["ambient", "46", "Outside air", "حرارة الجو", "°C", 0, "air", 0, 55],
    ["lp100", "", "Fuel use now", "الاستهلاك الآن", "L/100", 1, "fuel", 0, 25], ["lph", "", "Fuel flow", "تدفق الوقود", "L/h", 1, "fuel", 0, 15],
    ["fuel", "2F", "Fuel level", "مستوى الوقود", "%", 0, "fuel", 0, 100], ["stft", "06", "Short fuel trim", "تصحيح الوقود القصير", "%", 1, "fuel", -25, 25],
    ["ltft", "07", "Long fuel trim", "تصحيح الوقود الطويل", "%", 1, "fuel", -25, 25], ["fuelPressure", "0A", "Fuel pressure", "ضغط الوقود", "kPa", 0, "fuel", 0, 700],
    ["battery", "", "Battery", "البطارية", "V", 1, "power", 10, 16], ["ecuVolt", "42", "Computer voltage", "جهد الكمبيوتر", "V", 1, "power", 10, 16],
    ["speed", "0D", "Speed", "السرعة", "km/h", 0, "dist", 0, 200], ["odometer", "A6", "Odometer", "عداد المسافة", "km", 0, "dist", 0, 0],
    ["sinceCleared", "31", "Since codes cleared", "منذ مسح الأعطال", "km", 0, "dist", 0, 0], ["milDistance", "21", "With engine light on", "مع لمبة المحرك", "km", 0, "dist", 0, 0],
  ];
  const OB_GROUPS = [["engine", "Engine", "المحرك"], ["air", "Air", "الهواء"], ["fuel", "Fuel", "الوقود"], ["power", "Electrical", "الكهرباء"], ["dist", "Distance", "المسافة"]];
  const obRead = (k) => OB_READ.find((r) => r[0] === k);
  const obLabel = (r) => (lang === "ar" ? r[3] : r[2]);
  // The car said which PIDs it answers: a reading it doesn't support is "not reported", not "–".
  const obSupports = (r) => (r[0] === "lp100" || r[0] === "lph" ? obd.fuelFrom !== "" || !(obd.pids || []).length : !r[1]) || !(obd.pids || []).length || (!!r[1] && obd.pids.includes(r[1]));
  const obUnit = (u) => (u === "min" ? T("obMin") : u);
  function obNum(k, v, dec) {
    if (v == null || isNaN(v)) return "–";
    if (k === "runtime") v = v / 60;
    return dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-US");
  }
  // The last 10 minutes of each reading, for the little graphs.
  const obHist = {};
  function obRecord() {
    const v = obd.values || {}, t = Date.now();
    for (const k in v) {
      const h = obHist[k] || (obHist[k] = []);
      if (h.length && t - h[h.length - 1][0] < 900) continue;
      h.push([t, v[k]]);
      while (h.length && t - h[0][0] > 600000) h.shift();
    }
  }
  function sparkPts(k, w, h, n = 60) {
    const all = obHist[k] || [];
    if (all.length < 3) return null;
    const step = Math.max(1, Math.ceil(all.length / n)), a = [];
    for (let i = 0; i < all.length; i += step) {
      const part = all.slice(i, i + step);
      a.push([part[part.length - 1][0], part.reduce((x, p) => x + p[1], 0) / part.length]);
    }
    const vs = all.map((p) => p[1]), lo = Math.min(...vs), hi = Math.max(...vs), mid = (lo + hi) / 2;
    const r = Math.max(hi - lo, Math.abs(mid) * 0.02, 0.5), t0 = a[0][0], tw = a[a.length - 1][0] - t0 || 1; // a steady value stays a flat line
    return { lo, hi, avg: vs.reduce((x, v) => x + v, 0) / vs.length, from: t0,
      pts: a.map(([t, v]) => `${((t - t0) / tw * w).toFixed(1)},${(h / 2 - (v - mid) / r * (h - 6)).toFixed(1)}`).join(" ") };
  }
  function spark(k) {
    const g = sparkPts(k, 200, 36);
    return g ? `<svg class="od-spark" viewBox="0 0 200 36" preserveAspectRatio="none"><polyline points="${g.pts}"/></svg>` : '<svg class="od-spark" viewBox="0 0 200 36"></svg>';
  }
  const OBX = {
    en: { home: "Overview", drive: "Drive", issues: "Issues", live: "Readings", trip: "Trips", adapter: "Setup",
      notReported: "Not reported by your car", fuelUse: "Fuel use", fuelNone: "Your car doesn't report the fuel level, so it can't be shown. Fuel use is worked out from the engine's air flow instead.",
      tripTitle: "This trip", tripSub: (t) => `Since the engine started at ${t}`, time: "Time", tKm: "Distance", tEngine: "Engine running", tMoving: "Moving", tAvg: "Average speed", tMax: "Top speed",
      tFuel: "Fuel used", tUse: "Average fuel use", tCost: "Fuel cost", tCostHint: "Set that month's price in Fuel cost to see what this trip cost", route: "Route", routeNone: "No route was recorded for this trip. Routes are recorded from version 2.11 on.", routeWait: "Drawing the route…", older: (n) => `Show older trips (${n})`, tNone: "The trip starts when the car connects.",
      openFuel: "Fuel cost", openTrips: "Trip computer", estimated: "estimated from air flow", stopped: "Standing", gearN: "N", protocol: "Protocol", pidsN: "Readings the car offers",
      kmh: "km/h", idle: "Idle",
      service: "Service", svSet1: "Not set yet", svLast: "Last done at", svDueAt: "Next at", svYear: (y) => `Spent in ${y}`, svEvery: "Repeat every", svDone: "Done now", svLastSet: "Set when last done", svDueSet: "Set next service", svStop: "Stop tracking",
      svHist: "History", svNone: "Nothing here yet. Tap Done now after the work.", svNote: "The distances are starting points. Your car's manual has the right ones. You're reminded at 1,000 and 200 km before, and when it's due.",
      svCost: (c) => `What did it cost? (${c}, optional)`, svLastPrompt: "Odometer when it was last done (km)", svLog: "Service log",
      gps: "GPS", today: "Today", month: "This month", clearAll: "Clear all trips",
      report: "Report for your mechanic", repBtn: "Mechanic report", repScan: "Scan this with a phone. It opens a page to read, print or send, in English or Arabic.",
      repHas: ["Fault codes, now and before", "What the car was doing when it happened", "Engine readings, battery and self-checks", "Odometer and the last services"], repPriv: "Nothing is uploaded: the report is inside the code itself. Your VIN isn't in it.",
      race: "0–100 km/h", rIdle: "Stop the car, tap Start, then pull away.", rStop: "Stop the car first", rReady: "Ready. It starts when you move.", rGo: "Timing…", rDone: "Finished", rBest: "Your best time!", rCancel: "Cancelled", rStart: "Start", rEnd: "Cancel", rTop: "Best", rNone: "Your times appear here.",
      rSafe: "Only where it's safe and legal: a closed or empty road, within the speed limit. Times are approximate; adapters read the speed a few times a second.",
      parked: "Trip finished", parkCard: "Trip summary when you park",
      cal: "Fuel correction from fill-ups", calNone: "Starts after two full tanks added in Fuel cost with the adapter connected.", calOn: (p, n) => `${p} from ${n === 1 ? "1 tank" : n + " tanks"}`,
      checks: "Checkup", setup: "Setup", tap: "Tap a dial to change it", choose: "What should this dial show?", back: "Back",
      cold: "The engine is still cold: drive gently for a few minutes.", limit: (n) => `Limit ${n}`, style: "Driving",
      needNew: "This needs MK Car Helper 1.5.3 or newer.",
      min: "Lowest", avg: "Average", max: "Highest", last10: "Last 10 minutes", waitGraph: "The graph fills in while the car is running.",
      now: "Now", current: "Current trip", week: "Last 7 days", trips: (n) => (n === 1 ? "1 trip" : `${n} trips`), noTrips: "Finished trips appear here.",
      score: "Driving score", s1: "Smooth", s2: "Fair", s3: "Rough", short: "Needs 1 km",
      accel: "Hard acceleration", brake: "Hard braking", idling: "Standing with engine on", wasted: "Fuel used standing", high: "Above 4,000 rpm", hot: "Hottest engine",
      newTrip: "Start new trip", again: "Tap again to confirm", del: "Delete trip",
      seen: "Seen before", gone: "Not present now", first: (d) => `First seen ${d}`, last: (d) => `last seen ${d}`,
      freeze: "When it happened", permanent: "Permanent", permNote: "Permanent: clearing doesn't remove this one. The car erases it by itself after the fault is repaired and it has been driven for a while.",
      quick: "Quick checkup", quickSub: "Worked out from the live readings", insp: "Emissions self-checks", batt: "Battery and charging",
      inspOk: "All self-checks are complete", inspNo: (n) => (n === 1 ? "1 self-check isn't finished yet" : `${n} self-checks aren't finished yet`),
      inspHint: "Worth a look before an inspection that includes emissions. After clearing codes or disconnecting the battery, these need some days of normal driving.", inspNone: "The car hasn't reported its self-checks yet.",
      rest: "Engine off", charge: "Charging", battDays: "Day by day", battNone: "Fills in as you drive, one entry a day.",
      b1: "Battery and charging look good", b2: "The battery is getting low", b3: "The battery is weak: have it tested", b4: "Charging looks low: have the alternator checked", b0: "Not enough readings yet",
      pass: "OK", watch: "Watch", fail: "Check", na: "–",
      alerts: "Alerts", car: "Your car", coolMax: "Warn when the engine reaches", fuelMin: "Warn when fuel falls to", off: "Off", on: "On", battAlert: "Battery alerts", voice: "Spoken alerts",
      engine: "Engine size", engineHint: "Used to work out fuel use when the car has no air flow sensor. It's on your Mulkiah or in the manual.", kind: "Fuel", auto: "Automatic", petrol: "Petrol", diesel: "Diesel",
      needSize: "Set your engine size in Setup to see fuel use.", fromMap: "estimated from engine size", fromCar: "from the car" },
    ar: { home: "نظرة عامة", drive: "القيادة", issues: "المشاكل", live: "القراءات", trip: "الرحلات", adapter: "الإعداد",
      notReported: "سيارتك لا ترسل هذه القراءة", fuelUse: "الاستهلاك", fuelNone: "سيارتك لا ترسل مستوى الوقود، لذلك لا يمكن عرضه. يُحسب الاستهلاك من تدفق هواء المحرك بدلًا منه.",
      tripTitle: "هذه الرحلة", tripSub: (t) => `منذ تشغيل المحرك الساعة ${t}`, time: "المدة", tKm: "المسافة", tEngine: "تشغيل المحرك", tMoving: "أثناء الحركة", tAvg: "متوسط السرعة", tMax: "أعلى سرعة",
      tFuel: "الوقود المستهلك", tUse: "متوسط الاستهلاك", tCost: "تكلفة الوقود", tCostHint: "حدد سعر ذلك الشهر في «تكلفة الوقود» لترى تكلفة هذه الرحلة", route: "المسار", routeNone: "لم يُسجّل مسار لهذه الرحلة. تُسجّل المسارات بدءًا من الإصدار 2.11.", routeWait: "جارٍ رسم المسار…", older: (n) => `عرض رحلات أقدم (${n})`, tNone: "تبدأ الرحلة عند اتصال السيارة.",
      openFuel: "تكلفة الوقود", openTrips: "حاسبة الرحلات", estimated: "تقدير من تدفق الهواء", stopped: "متوقفة", gearN: "N", protocol: "البروتوكول", pidsN: "القراءات التي تدعمها السيارة",
      kmh: "كم/س", idle: "سلانسيه",
      service: "الصيانة", svSet1: "لم تُحدد بعد", svLast: "آخر مرة عند", svDueAt: "القادمة عند", svYear: (y) => `المصروف في ${y}`, svEvery: "تتكرر كل", svDone: "تمت الآن", svLastSet: "حدد آخر مرة", svDueSet: "حدد الصيانة القادمة", svStop: "إيقاف المتابعة",
      svHist: "السجل", svNone: "لا شيء هنا بعد. اضغط «تمت الآن» بعد إنجاز العمل.", svNote: "المسافات نقطة بداية فقط، والصحيح في دليل سيارتك. نذكّرك قبل 1000 و200 كم، وعند الموعد.",
      svCost: (c) => `كم كانت التكلفة؟ (${c}، اختياري)`, svLastPrompt: "قراءة العداد عند آخر مرة (كم)", svLog: "سجل الصيانة",
      gps: "GPS", today: "اليوم", month: "هذا الشهر", clearAll: "مسح كل الرحلات",
      report: "تقرير للميكانيكي", repBtn: "تقرير للميكانيكي", repScan: "امسح الرمز بالهاتف. تفتح صفحة للقراءة أو الطباعة أو الإرسال، بالعربية أو الإنجليزية.",
      repHas: ["رموز الأعطال الحالية والسابقة", "حالة السيارة لحظة حدوث العطل", "قراءات المحرك والبطارية والفحوصات الذاتية", "قراءة العداد وآخر الصيانات"], repPriv: "لا يُرفع أي شيء: التقرير داخل الرمز نفسه، ولا يتضمن رقم الشاصي.",
      race: "\u20660–100\u2069 كم/س", rIdle: "أوقف السيارة، اضغط ابدأ، ثم انطلق.", rStop: "أوقف السيارة أولًا", rReady: "جاهز. يبدأ التوقيت عند التحرك.", rGo: "جارٍ التوقيت…", rDone: "انتهى", rBest: "أفضل وقت لك!", rCancel: "أُلغي", rStart: "ابدأ", rEnd: "إلغاء", rTop: "الأفضل", rNone: "تظهر أوقاتك هنا.",
      rSafe: "فقط حيث يكون ذلك آمنًا وقانونيًا: طريق مغلق أو خالٍ وضمن حد السرعة. الأوقات تقريبية لأن القطعة تقرأ السرعة بضع مرات في الثانية.",
      parked: "انتهت الرحلة", parkCard: "ملخص الرحلة عند الوقوف",
      cal: "تصحيح الاستهلاك من التعبئات", calNone: "يبدأ بعد إضافة تعبئتين كاملتين في «تكلفة الوقود» والقطعة متصلة.", calOn: (p, n) => `${p} من ${n === 1 ? "خزان واحد" : n === 2 ? "خزانين" : n + " خزانات"}`,
      checks: "الفحص", setup: "الإعداد", tap: "اضغط على أي عداد لتغييره", choose: "ماذا يعرض هذا العداد؟", back: "رجوع",
      cold: "المحرك ما زال باردًا: قُد بهدوء لبضع دقائق.", limit: (n) => `الحد ${n}`, style: "القيادة",
      needNew: "هذه الميزة تحتاج MK Car Helper 1.5.3 أو أحدث.",
      min: "الأدنى", avg: "المتوسط", max: "الأعلى", last10: "آخر 10 دقائق", waitGraph: "يمتلئ الرسم أثناء تشغيل السيارة.",
      now: "الآن", current: "الرحلة الحالية", week: "آخر 7 أيام", trips: (n) => (n === 1 ? "رحلة واحدة" : n === 2 ? "رحلتان" : n <= 10 ? `${n} رحلات` : `${n} رحلة`), noTrips: "تظهر هنا الرحلات المنتهية.",
      score: "تقييم القيادة", s1: "سلسة", s2: "متوسطة", s3: "عنيفة", short: "يحتاج 1 كم",
      accel: "تسارع قوي", brake: "فرملة قوية", idling: "وقوف والمحرك يعمل", wasted: "وقود أثناء الوقوف", high: "فوق 4000 دورة", hot: "أعلى حرارة للمحرك",
      newTrip: "ابدأ رحلة جديدة", again: "اضغط مرة أخرى للتأكيد", del: "حذف الرحلة",
      seen: "ظهرت سابقًا", gone: "غير موجود الآن", first: (d) => `ظهر أول مرة ${d}`, last: (d) => `وآخر مرة ${d}`,
      freeze: "لحظة حدوث العطل", permanent: "دائم", permNote: "رمز دائم: لا يُزال بالمسح. تمسحه السيارة بنفسها بعد إصلاح العطل والقيادة لفترة.",
      quick: "فحص سريع", quickSub: "محسوب من القراءات المباشرة", insp: "فحوصات الانبعاثات الذاتية", batt: "البطارية والشحن",
      inspOk: "كل الفحوصات الذاتية مكتملة", inspNo: (n) => (n === 1 ? "فحص ذاتي واحد لم يكتمل بعد" : n === 2 ? "فحصان ذاتيان لم يكتملا بعد" : n <= 10 ? `${n} فحوصات ذاتية لم تكتمل بعد` : `${n} فحصًا ذاتيًا لم يكتمل بعد`),
      inspHint: "راجعها قبل أي فحص يشمل الانبعاثات. بعد مسح الأعطال أو فصل البطارية تحتاج إلى أيام من القيادة العادية.", inspNone: "لم ترسل السيارة نتائج فحوصاتها الذاتية بعد.",
      rest: "المحرك مطفأ", charge: "أثناء الشحن", battDays: "يومًا بيوم", battNone: "يمتلئ مع القيادة، قراءة لكل يوم.",
      b1: "البطارية والشحن بحالة جيدة", b2: "البطارية بدأت تضعف", b3: "البطارية ضعيفة: افحصها", b4: "الشحن منخفض: افحص الدينمو", b0: "لا توجد قراءات كافية بعد",
      pass: "سليم", watch: "راقب", fail: "افحص", na: "–",
      alerts: "التنبيهات", car: "سيارتك", coolMax: "نبّهني عندما تصل حرارة المحرك إلى", fuelMin: "نبّهني عندما ينزل الوقود إلى", off: "إيقاف", on: "تشغيل", battAlert: "تنبيهات البطارية", voice: "التنبيهات الصوتية",
      engine: "سعة المحرك", engineHint: "تُستخدم لحساب الاستهلاك إذا لم يكن في السيارة حساس تدفق هواء. تجدها في الملكية أو دليل السيارة.", kind: "نوع الوقود", auto: "تلقائي", petrol: "بنزين", diesel: "ديزل",
      needSize: "حدد سعة المحرك في «الإعداد» لعرض الاستهلاك.", fromMap: "تقدير من سعة المحرك", fromCar: "من السيارة" },
  };
  // What each reading is, and what's normal, for the detail screen.
  const OB_ABOUT = {
    rpm: ["How fast the engine turns. Most cars idle at 600 to 900 when warm, higher when cold or with the AC on.", "سرعة دوران المحرك. أغلب السيارات بين 600 و900 عند الوقوف والمحرك دافئ، وأعلى إذا كان باردًا أو المكيف يعمل."],
    load: ["How hard the engine is working. Usually 15 to 35% at idle, and up to 100% on a steep hill or at full throttle.", "مقدار جهد المحرك. عادة 15 إلى 35% عند الوقوف، ويصل إلى 100% في المرتفعات أو عند الضغط الكامل."],
    coolant: ["The engine's temperature. Normally 80 to 105°C once warm. If it keeps climbing past that, stop safely.", "حرارة المحرك. الطبيعي بين 80 و105 درجات بعد أن يدفأ. إذا استمرت في الارتفاع فتوقف في مكان آمن."],
    oil: ["Oil heats up more slowly than the coolant. Usually 80 to 120°C.", "الزيت يدفأ أبطأ من ماء التبريد. عادة بين 80 و120 درجة."],
    timing: ["When the spark fires, before the piston reaches the top. It changes all the time; mostly useful to a mechanic.", "وقت الإشعال قبل وصول المكبس إلى الأعلى. يتغير باستمرار، ويفيد الميكانيكي أكثر."],
    runtime: ["Time since the engine was started.", "الوقت منذ تشغيل المحرك."],
    maf: ["Air going into the engine. About 2 to 7 g/s at idle, depending on the engine's size. Fuel use is worked out from it.", "كمية الهواء الداخلة إلى المحرك. نحو 2 إلى 7 غ/ث عند الوقوف حسب سعة المحرك. منها يُحسب الاستهلاك."],
    map: ["Pressure in the intake. Low at idle (25 to 45 kPa), close to air pressure at full throttle, and above it with a turbo.", "الضغط في مجرى السحب. منخفض عند الوقوف (25 إلى 45)، ويقترب من الضغط الجوي عند الضغط الكامل، ويتجاوزه مع التيربو."],
    intake: ["Temperature of the air going into the engine. A bit above the outside air is normal, and more in slow traffic.", "حرارة الهواء الداخل إلى المحرك. أعلى قليلًا من حرارة الجو أمر طبيعي، وترتفع أكثر في الزحام."],
    throttle: ["How far the throttle is open. Many cars show 10 to 20% with your foot off the pedal.", "مقدار فتحة الخانق. كثير من السيارات تعرض 10 إلى 20% دون الضغط على الدواسة."],
    baro: ["Air pressure outside. About 100 kPa at sea level, lower in the mountains.", "الضغط الجوي. نحو 100 عند مستوى البحر، وأقل في الجبال."],
    ambient: ["Outside temperature, from the car's own sensor. It reads high when the car has been standing in the sun.", "حرارة الجو من حساس السيارة. تكون أعلى إذا كانت السيارة واقفة تحت الشمس."],
    lp100: ["Fuel for 100 km at this moment. High when pulling away, low when cruising. The trip average tells you more.", "الوقود لكل 100 كم في هذه اللحظة. يرتفع عند الانطلاق وينخفض عند الثبات. متوسط الرحلة أدق."],
    lph: ["Fuel used per hour at this moment. Most cars use 0.6 to 1.5 L/h standing with the engine on, more with the AC.", "الوقود المستهلك في الساعة الآن. أغلب السيارات 0.6 إلى 1.5 لتر عند الوقوف، وأكثر مع المكيف."],
    fuel: ["Fuel in the tank. It moves a little on slopes and in turns.", "الوقود في الخزان. يتغير قليلًا في المنحدرات والمنعطفات."],
    stft: ["A quick correction to the fuel mix. It moves constantly; within ±10% is normal.", "تصحيح سريع لخليط الوقود. يتحرك باستمرار، والطبيعي ضمن ±10%."],
    ltft: ["The lasting correction to the fuel mix. Within ±10% is normal. Far above suggests an air leak or weak fuel supply, far below too much fuel.", "التصحيح الدائم لخليط الوقود. الطبيعي ضمن ±10%. الارتفاع الكبير قد يعني تسريب هواء أو ضعف ضخ الوقود، والانخفاض الكبير يعني وقودًا زائدًا."],
    fuelPressure: ["Pressure in the fuel line. The right value depends on the car.", "الضغط في خط الوقود. القيمة الصحيحة تختلف حسب السيارة."],
    battery: ["Voltage at the OBD port. About 12.2 to 12.7 V with the engine off, and usually 13.5 to 14.8 V while charging.", "الجهد عند منفذ OBD. نحو 12.2 إلى 12.7 فولت والمحرك مطفأ، وعادة 13.5 إلى 14.8 أثناء الشحن."],
    ecuVolt: ["Voltage reaching the engine computer. It should be close to the battery reading.", "الجهد الواصل إلى كمبيوتر المحرك. يجب أن يكون قريبًا من قراءة البطارية."],
    speed: ["Speed from the car. The dashboard often shows a little more on purpose.", "السرعة من السيارة نفسها. طبلون السيارة يعرض غالبًا رقمًا أعلى قليلًا عن قصد."],
    odometer: ["Total distance, from the car. It also keeps your next service count exact.", "إجمالي المسافة من السيارة. وتُستخدم أيضًا لحساب موعد الصيانة القادمة بدقة."],
    sinceCleared: ["Distance since fault codes were last cleared. A small number on a used car means someone cleared them recently.", "المسافة منذ آخر مسح للأعطال. الرقم الصغير في سيارة مستعملة يعني أن أحدًا مسحها حديثًا."],
    milDistance: ["Distance driven with the check engine light on.", "المسافة المقطوعة ولمبة المحرك مضاءة."],
  };
  const MONITORS = {
    misfire: ["Misfire", "تقطيع المحرك"], fuelsys: ["Fuel system", "نظام الوقود"], components: ["Sensors and parts", "الحساسات والأجزاء"],
    cat: ["Catalytic converter", "دبة التلوث"], heatedcat: ["Heated catalyst", "الدبة المسخنة"], evap: ["Fuel vapour (EVAP)", "أبخرة الوقود (EVAP)"], air2: ["Secondary air", "الهواء الثانوي"],
    gpf: ["Petrol particulate filter", "فلتر جسيمات البنزين"], o2: ["Oxygen sensors", "حساسات الأكسجين"], o2heater: ["Oxygen sensor heaters", "سخانات حساس الأكسجين"], egr: ["EGR / valve timing", "تدوير العادم / توقيت الصمامات"],
    nmhc: ["Diesel catalyst", "محفز الديزل"], nox: ["NOx system", "نظام NOx"], boost: ["Turbo pressure", "ضغط التيربو"], exhaust: ["Exhaust sensors", "حساسات العادم"], dpf: ["Diesel particulate filter", "فلتر جسيمات الديزل"],
  };
  const two = (p) => (p ? p[lang === "ar" ? 1 : 0] : "");
  const X = (k, ...a) => { const v = OBX[lang === "ar" ? "ar" : "en"][k]; return typeof v === "function" ? v(...a) : v; };
  const TAB_ICONS = {
    home: '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    drive: '<path d="M4.5 16a8 8 0 1 1 15 0"/><path d="M12 16l4-5"/>',
    issues: '<path d="M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4.5M12 17v.1"/>',
    live: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    trip: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
    service: '<path d="M14.5 6.5a4 4 0 0 1 5-3l-2.6 2.6 1 2 2 1 2.6-2.6a4 4 0 0 1-5.6 4.6L8.4 19.6a2.1 2.1 0 0 1-3-3L14 8a4 4 0 0 1 .5-1.5z"/>',
    checks: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1M8.8 13l2.3 2.3 4.3-4.6"/>',
    adapter: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  };
  // A dial: a 270° arc, filled to v. ticks: a list of [value, label].
  function dial(cls, v, min, max, lv, opts = {}) {
    const R = opts.r || 74, C = 2 * Math.PI * R, arc = C * 0.75, size = (R + 16) * 2, c = R + 16;
    const f = v == null || isNaN(v) ? 0 : Math.max(0, Math.min(1, (v - min) / (max - min)));
    let ticks = "";
    if (opts.ticks) for (const [tv, tl] of opts.ticks) {
      const a = (135 + 270 * (tv - min) / (max - min)) * Math.PI / 180, r1 = R - 18, r2 = R - 8, rl = R - 36;
      ticks += `<line x1="${(c + r1 * Math.cos(a)).toFixed(1)}" y1="${(c + r1 * Math.sin(a)).toFixed(1)}" x2="${(c + r2 * Math.cos(a)).toFixed(1)}" y2="${(c + r2 * Math.sin(a)).toFixed(1)}"/>` +
        (tl != null ? `<text x="${(c + rl * Math.cos(a)).toFixed(1)}" y="${(c + rl * Math.sin(a) + 6).toFixed(1)}">${tl}</text>` : "");
    }
    let red = "";
    if (opts.red != null) {
      const rf = (opts.red - min) / (max - min);
      red = `<circle class="red" cx="${c}" cy="${c}" r="${R}" stroke-dasharray="0 ${(arc * rf).toFixed(1)} ${(arc * (1 - rf)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(135 ${c} ${c})"/>`;
    }
    return `<svg class="od-dial ${cls} ${lv || ""}${v == null ? " none" : ""}" viewBox="0 0 ${size} ${size}"><circle class="bg" cx="${c}" cy="${c}" r="${R}" stroke-dasharray="${arc.toFixed(1)} ${C.toFixed(1)}" transform="rotate(135 ${c} ${c})"/>${red}
      <circle class="fg" data-live="${cls}" cx="${c}" cy="${c}" r="${R}" stroke-dasharray="${(arc * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(135 ${c} ${c})"/><g class="tk">${ticks}</g></svg>`;
  }
  // The four dials on Overview, chosen by the driver. "use": fuel per 100 km while moving, per hour standing.
  const obDials = () => { const g = store.get("car.obGauges", null); return Array.isArray(g) && g.length === 4 ? g : ["coolant", "battery", "rpm", "auto"]; };
  function dialRow(k, vals) {
    if (k === "auto") k = vals.fuel != null ? "fuel" : "use";
    if (k === "use") k = vals.lp100 != null || vals.lph == null ? "lp100" : "lph";
    return obRead(k) || obRead("coolant");
  }
  function gauge(i, vals) {
    const r = dialRow(obDials()[i], vals), k = r[0], v = vals[k], lv = v == null ? "" : obLevel(k, v, vals), hasMax = r[8] > r[7];
    const why = v != null ? "" : (k === "lp100" || k === "lph") && obd.fuelFrom === "size" ? X("needSize") : obd.status === "connected" && !obSupports(r) ? X("notReported") : "";
    return `<button class="od-g ${lv}${why ? " na" : ""}" data-ob="dial" data-v="${i}"><span>${escapeHtml(obLabel(r))}</span><div class="od-gw">${hasMax ? dial("g-" + i, v, r[7], r[8], lv) : ""}
      <div class="od-gv">${why ? `<em>${escapeHtml(why)}</em>` : `<b class="${String(obNum(k, v, r[5])).length > 5 ? "long" : ""}">${obNum(k, v, r[5])}</b><small>${escapeHtml(obUnit(r[4]))}</small>`}</div></div>${spark(k)}</button>`;
  }
  // 100 is perfectly smooth: hard acceleration and braking per 10 km count most, then long idling and high revs.
  function tripScore(t) {
    if (!t || t.accel == null || t.km < 1 || !t.sec) return null;
    const hard = (t.accel + t.brake * 1.2) / Math.max(t.km, 3) * 10;
    return Math.round(100 - Math.min(45, hard * 9) - Math.min(20, Math.max(0, t.idleSec / t.sec - 0.2) * 60) - Math.min(15, t.highSec / t.sec * 100));
  }
  const scoreLv = (n) => (n == null ? "" : n >= 80 ? "good" : n >= 60 ? "warn" : "bad");
  const scoreName = (n) => X(n >= 80 ? "s1" : n >= 60 ? "s2" : "s3");
  const dayFmt = (ms, wk) => new Date(ms).toLocaleDateString(lang === "ar" ? "ar-u-nu-latn-ca-gregory" : "en-GB", wk ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" });
  const tripAvg = (t) => (t.km > 1 && t.fuel ? (t.fuel / t.km * 100).toFixed(1) : "–");
  const tripKmh = (t) => (t.moveSec > 30 ? Math.round(t.km / (t.moveSec / 3600)) : "–");
  const helperOld = () => obdSupport() < 4;
  const oldNote = () => `<div class="od-empty">${SEV_ICON.wait}<p>${escapeHtml(X("needNew"))}</p>${obBtn("updates", T("obUpdates"), true)}</div>`;
  const hm = (ms) => { const d = new Date(ms); return lang === "ar" ? `${D.hm(d)} ${ampm(d)}` : `${D.hm(d)} ${D.ampm(d)}`; };

  /* ---------------- Car status: service log, mechanic report, 0-100 timer, trip summary ---------------- */
  // Everything counts kilometres (odoNow). The intervals are only starting points: the driver sets the manual's.
  const SV_ITEMS = [
    ["main", "Full service", "الصيانة الدورية", 10000], ["oil", "Oil and filter", "الزيت والفلتر", 10000], ["rotate", "Tyre rotation", "تدوير الإطارات", 10000],
    ["cabin", "AC (cabin) filter", "فلتر المكيف", 15000], ["air", "Engine air filter", "فلتر هواء المحرك", 20000], ["brakes", "Brake pads", "فحمات الفرامل", 40000],
    ["tyres", "New tyres", "تغيير الإطارات", 50000], ["battery", "Battery", "البطارية", 50000], ["plugs", "Spark plugs", "البواجي", 60000],
    ["gear", "Gearbox oil", "زيت القير", 60000], ["coolant", "Coolant", "ماء الرديتر", 80000],
  ];
  const svStore = () => { const s = store.get("car.service", null) || {}; return { items: s.items || {}, log: s.log || [] }; };
  const svRow = (k) => SV_ITEMS.find((r) => r[0] === k);
  const svName = (k) => { const r = svRow(k); return r ? r[lang === "ar" ? 2 : 1] : k; };
  // {every, due, left, last}: "main" is the "Next service" the launcher has always reminded about.
  function svState(k, s = svStore()) {
    const it = s.items[k] || {}, every = it.every || svRow(k)[3], o = odoNow();
    const due = k === "main" ? store.get("car.serviceKm", 0) : it.last != null ? it.last + every : 0;
    return { every, due, last: it.last, left: due && o ? due - o.km : null, tier: it.tier || 0 };
  }
  const svLv = (x) => (x.left == null ? "" : x.left <= 0 ? "bad" : x.left <= 1000 ? "warn" : "good");
  const svText = (x) => (!x.due ? X("svSet1") : x.left == null ? T("svNeedOdo") : x.left <= 0 ? T("svOver", kmFmt(-x.left)) : T("svLeft", kmFmt(x.left)));
  const svDueN = () => { const s = svStore(); return SV_ITEMS.filter((r) => { const x = svState(r[0], s); return x.left != null && x.left <= 1000; }).length; };
  const svPut = (k, v) => { const s = svStore(); s.items[k] = { ...s.items[k], ...v }; store.set("car.service", s); };
  const numIn = (t) => { const n = parseFloat(String(t || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(",", ".").replace(/[^\d.]/g, "")); return n > 0 ? n : 0; };
  const kmIn = (t) => Math.round(numIn(String(t || "").replace(/[,.\s٬]/g, "")));
  function svAskOdo(then) { askText(T("svOdoPrompt"), String((odoNow() || {}).km || ""), (t) => { const n = kmIn(t); if (n) { setOdo(n, false); if (then) return setTimeout(then, 300); } renderObd(); }); }
  function svDone(k) {
    if (!odoNow()) return svAskOdo(() => svDone(k));
    const km = odoNow().km, x = svState(k), at = Date.now(), s = svStore();
    s.items[k] = { ...s.items[k], last: km, tier: 0 };
    s.log = [{ k, km, at, cost: 0 }].concat(s.log).slice(0, 300);
    store.set("car.service", s);
    if (k === "main") { store.set("car.serviceKm", km + x.every); store.set("car.serviceTier", 0); }
    renderObd();
    askText(X("svCost", ccy()), "", (t) => { const n = numIn(t); if (n) { const s2 = svStore(), e = s2.log.find((l) => l.at === at); if (e) e.cost = Math.round(n * 100) / 100; store.set("car.service", s2); } renderObd(); });
  }
  function svUndo(at) {
    const s = svStore(), e = s.log.find((l) => l.at === at);
    if (!e) return;
    s.log = s.log.filter((l) => l !== e);
    const prev = s.log.find((l) => l.k === e.k), it = s.items[e.k] || {};
    if (it.last === e.km) {
      if (prev) it.last = prev.km; else delete it.last;
      it.tier = 0; s.items[e.k] = it;
      if (e.k === "main") store.set("car.serviceKm", prev ? prev.km + (it.every || svRow("main")[3]) : 0);
    }
    store.set("car.service", s);
  }
  // One note for everything that has just come within 1,000 or 200 km, or is due (again every week).
  function checkServiceItems() {
    const s = svStore(), now = Date.now(), out = [];
    for (const [k] of SV_ITEMS) {
      if (k === "main") continue; // checkService does that one
      const x = svState(k, s), tier = x.left == null ? 0 : [1000, 200, 0].filter((t) => x.left <= t).length, it = s.items[k];
      if (!tier || (tier <= x.tier && !(tier === 3 && now - (it.told || 0) > 7 * 86400000))) continue;
      it.tier = tier; it.told = now;
      out.push(`${svName(k)}: ${svText(x)}`);
    }
    if (!out.length) return;
    store.set("car.service", s);
    const text = out.slice(0, 3).join(lang === "ar" ? "، " : ", ");
    toast(text, 9000);
    try { TV.notifyTravelDua(X("service"), text); } catch (e) {}
  }
  setTimeout(checkServiceItems, 14000);
  setInterval(checkServiceItems, 10 * 60000);
  function svPane() {
    const esc = escapeHtml, s = svStore(), o = odoNow(), sel = svRow(obSv) ? obSv : "main", x = svState(sel, s), log = s.log.filter((l) => l.k === sel);
    const y = new Date().getFullYear(), year = s.log.filter((l) => new Date(l.at).getFullYear() === y).reduce((a, l) => a + l.cost, 0);
    const stat = (l, v) => `<div><span>${esc(l)}</span><b>${v}</b></div>`, km = (n) => `${kmFmt(n)}<small>km</small>`;
    return `<div class="od-issues"><div class="od-side"><button class="od-week od-odo" data-ob="svodo"><div><span>${esc(T("svOdo"))}</span><b>${o ? km(o.km) : "–"}</b><em>${esc(!o ? T("svNeedOdo") : o.obd ? T("svFromCar") : T("svFromGps"))}</em></div>${o && o.obd ? "" : `<i>${esc(T("svSet"))}</i>`}</button>
        <div class="od-list">${SV_ITEMS.map(([k]) => { const z = svState(k, s), lv = svLv(z), f = z.due && z.left != null ? Math.max(0, Math.min(1, z.left / z.every)) : 0;
          return `<button class="od-sv ${lv}${k === sel ? " on" : ""}" data-ob="sv" data-v="${k}"><div><b>${esc(svName(k))}</b><span>${esc(svText(z))}</span></div>${z.left == null ? "" : `<u><s style="width:${(f * 100).toFixed(0)}%"></s></u>`}</button>`; }).join("")}</div></div>
      <div class="od-det od-svd"><div class="od-th"><h3>${esc(svName(sel))}</h3><b class="od-svt ${svLv(x)}">${esc(svText(x))}</b></div>
        <div class="od-frz three">${stat(X("svLast"), x.last != null ? km(x.last) : "–")}${stat(X("svDueAt"), x.due ? km(x.due) : "–")}${stat(X("svYear", y), money(year))}</div>
        <div class="od-opt"><span>${esc(X("svEvery"))}</span><div class="od-step"><button data-ob="svevery" data-v="-1000">−</button><b>${kmFmt(x.every)}<small>km</small></b><button data-ob="svevery" data-v="1000">+</button></div></div>
        <div class="xf-btns">${obBtn("svdone", X("svDone"), true)}${obBtn("svlast", X(sel === "main" ? "svDueSet" : "svLastSet"))}${x.due ? obBtn("svoff", X("svStop")) : ""}</div>
        <h4>${esc(X("svHist"))}</h4><div class="od-svl">${log.length ? log.map((l) => `<div class="od-kv"><span>${esc(dayFmt(l.at))}</span><b><bdi>${kmFmt(l.km)} km</bdi>${l.cost ? ` · <bdi>${money(l.cost)}</bdi>` : ""}</b><button class="nx" data-ob="svdel" data-v="${l.at}" aria-label="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join("") : `<div class="ob-none">${esc(X("svNone"))}</div>`}</div>
        <p class="od-note">${esc(X("svNote"))}</p></div></div>`;
  }

  // GPS trips and the car's own trips in one list: a GPS trip the car also counted is left out.
  function mergedTrips() {
    const cur = obd.trip && obd.trip.km > 0.05 ? obd.trip : null, d = fuelData();
    if (cur) d.car = carTrips().filter((t) => t.start !== cur.start).concat(cur);
    const all = FT.merge(d), mine = cur && all.find((t) => t.start === cur.start && !t.gps);
    const live = mine && Date.now() - mine.last < 10 * 60000 ? mine : all.find((t) => t.now) || null;
    return { live, all, data: d, past: all.filter((t) => t !== live) };
  }
  const tripCost = (t) => FT.cost(fuelData(), t);

  // Fuel use corrected from fill-ups: the litres paid for against what the engine readings added up to
  // between the same two fill-ups (the helper's running totals, noted with each one).
  function fuelCal() {
    const fd = { fuel: fuels(), prices: store.get("car.fuelPrices", {}) }, l = fd.fuel.slice().sort((a, b) => a.at - b.at), ok = [];
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i];
      if (a.fc == null || b.fc == null || !(FT.litres(fd, b) > 0) || !(a.km > 0) || !(b.km > a.km)) continue;
      const est = b.fc - a.fc, seen = (b.kc - a.kc) / (b.km - a.km), put = FT.litres(fd, b), k = put / est;
      if (est >= 5 && seen > 0.9 && seen < 1.1 && k > 0.6 && k < 1.6) ok.push([put, est]); // the adapter saw the whole tank
    }
    const last = ok.slice(-3);
    return last.length ? { k: last.reduce((s, x) => s + x[0], 0) / last.reduce((s, x) => s + x[1], 0), n: last.length } : null;
  }
  /* A trip's way as one picture (routemap.js); the map pictures come through the app (TV.mapTile). */
  const tileWait = {};
  window.onTile = (k, data) => {
    const w = tileWait[k]; if (!w) return;
    delete tileWait[k];
    if (!data) return w.forEach((f) => f(null));
    const i = new Image(); i.onload = () => w.forEach((f) => f(i)); i.onerror = () => w.forEach((f) => f(null)); i.src = data;
  };
  const tile = (z, x, y) => new Promise((ok) => { const k = `${z}/${x}/${y}`; (tileWait[k] = tileWait[k] || []).push(ok); setTimeout(() => ok(null), 15000); try { TV.mapTile(k); } catch (e) { ok(null); } });
  function drawRoute(t) {
    obRoute = t.start; obRouteImg = "";
    const ways = [];
    for (const m of new Set(t.routes.map(FT.monthKey))) { let r = {}; try { r = JSON.parse(TV.routes(m)); } catch (e) {} for (const s of t.routes) if (r[s]) { const w = RouteMap.decode(r[s]); if (w.length > 1) ways.push([s, w]); } }
    if (!ways.length) { obRouteImg = X("routeNone"); return; }
    const c = document.createElement("canvas"), box = document.querySelector(".od-trip"), w = Math.round(Math.max(500, box ? box.clientWidth : 1200)), h = Math.round(Math.max(300, box ? box.clientHeight - 60 : 540));
    RouteMap.draw(c, ways.sort((a, b) => a[0] - b[0]).map((x) => x[1]), { w, h, dark: true, tile }).then(() => { if (obRoute !== t.start) return; obRouteImg = c.toDataURL("image/jpeg", 0.88); if (has("obd-open")) renderObd(); });
  }
  function applyFuelCal() {
    if (helperOld() || !obd.cfg || obd.cfg.fuelFactor == null) return;
    const c = store.get("car.fuelCal", true) !== false && fuelCal(), k = c ? Math.round(c.k * 1000) / 1000 : 1;
    if (Math.abs(obd.cfg.fuelFactor - k) > 0.004) { obd.cfg.fuelFactor = k; obdCmd("set", `fuelFactor=${k}`); }
  }

  // The report for a mechanic: a link whose part after # holds everything, so nothing is uploaded.
  function reportUrl() {
    const day = (t) => Math.floor(t / 86400000), v = (obd.status === "connected" && obd.values) || {}, r1 = (n) => Math.round(n * 10) / 10, fz = obd.freeze, s = svStore();
    const now = new Set((obd.codes || []).map((c) => c.code)), r = {}, bt = obMore.batt || [], o = odoNow();
    for (const k of ["coolant", "oil", "battery", "rpm", "load", "stft", "ltft", "maf", "map", "intake", "fuel", "sinceCleared", "milDistance"]) if (v[k] != null) r[k] = r1(v[k]);
    const lastOf = (k) => { for (let i = bt.length - 1; i >= 0; i--) if (bt[i][k] != null) return bt[i][k]; return 0; };
    const d = { v: 1, t: Math.round(Date.now() / 60000), l: lang, m: obd.mil ? 1 : 0, o: o ? o.km : 0, c: (obd.codes || []).slice(0, 12).map((c) => [c.code, c.kind[0] === "p" ? (c.kind === "permanent" ? "m" : "p") : "s"]),
      h: (obMore.seen || []).filter((x) => !now.has(x.code) && x.first > 1.7e12).sort((a, b) => b.last - a.last).slice(0, 6).map((x) => [x.code, day(x.first), day(x.last)]),
      f: fz ? [fz.code, fz.speed, fz.rpm, fz.coolant, fz.load, fz.throttle].map((x) => (x == null ? "" : x)) : 0, r, b: [r1(lastOf("rest")), r1(lastOf("charge"))],
      n: (obd.monitors || []).filter((m) => !m.done).map((m) => m.k), d: (obd.monitors || []).length,
      s: SV_ITEMS.map(([k]) => s.log.find((l) => l.k === k)).filter(Boolean).slice(0, 8).map((l) => [l.k, l.km, day(l.at)]) };
    return "https://mklnchr.pages.dev/report#" + btoa(JSON.stringify(d)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function reportPane() {
    const q = (() => { try { const c = qrcode(0, "L"); c.addData(obReport); c.make(); return `<img src="${c.createDataURL(6, 12)}" alt="">`; } catch (e) { return ""; } })();
    return `<div class="od-rep"><div class="od-qr">${q}</div><div><h3>${escapeHtml(X("report"))}</h3><p>${escapeHtml(X("repScan"))}</p><ul>${X("repHas").map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul><p class="od-note">${escapeHtml(X("repPriv"))}</p><div class="xf-btns">${obBtn("unreport", X("back"), true)}</div></div></div>`;
  }

  /* 0-100 km/h: the helper times it (it reads only the speed meanwhile), this shows it. */
  let raceTimer = null;
  const races = () => store.get("car.races", []);
  const raceSec = (n) => (n ? n.toFixed(1) : "–");
  function raceTick() {
    const r = obd.race || {}, el = $("raceT");
    if (el && r.state === "go") el.textContent = Math.max(0, (Date.now() - r.at) / 1000).toFixed(1);
  }
  function noteRace() {
    const r = obd.race || {};
    if (r.state !== "done" || !r.t100 || races().some((x) => x.at === r.at) || r.at <= store.get("car.raceSeen", 0)) return;
    store.set("car.raceSeen", r.at);
    store.set("car.races", [{ at: r.at, t60: r.t60, t100: r.t100 }].concat(races()).slice(0, 20));
  }
  function racePane(live) {
    const esc = escapeHtml, r = obd.race || {}, on = live && ["stop", "ready", "go"].includes(r.state), l = races(), best = l.length ? Math.min(...l.map((x) => x.t100)) : 0;
    const v = (obd.values || {}).speed, big = r.state === "go" ? Math.max(0, (Date.now() - r.at) / 1000).toFixed(1) : r.state === "done" ? raceSec(r.t100) : "0.0";
    const say = !live ? T("obPaused") : r.state === "stop" ? X("rStop") : r.state === "ready" ? X("rReady") : r.state === "go" ? X("rGo") : r.state === "done" ? (r.t100 <= best ? X("rBest") : X("rDone")) : r.state === "cancelled" ? X("rCancel") : X("rIdle");
    const stat = (lb, x) => `<div><span>${esc(lb)}</span><b>${x}<small>s</small></b></div>`;
    return `<div class="od-race"><div class="od-th"><h3>${esc(X("race"))}</h3>${obBtn("unrace", X("back"))}</div>
      <div class="od-rg"><div class="od-rb ${on ? r.state : ""}"><b><span id="raceT">${big}</span><small>s</small></b><p>${esc(say)}</p><em>${live && v != null ? `${Math.round(v)} km/h` : ""}</em></div>
      <div class="od-rs"><div class="od-frz three">${stat("\u20660–60\u2069", raceSec(r.state === "go" || r.state === "done" ? r.t60 : 0))}${stat("\u20660–100\u2069", raceSec(r.state === "done" ? r.t100 : 0))}${stat(X("rTop"), raceSec(best))}</div>
        <div class="od-svl">${l.length ? l.slice(0, 5).map((x) => `<div class="od-kv"><span>${esc(dayFmt(x.at) + " · " + timeFmt(x.at))}</span><b><bdi>${raceSec(x.t60)} / ${raceSec(x.t100)} s</bdi></b></div>`).join("") : `<div class="ob-none">${esc(X("rNone"))}</div>`}</div>
        <p class="od-note">${esc(X("rSafe"))}</p><div class="xf-btns">${live ? (on ? obBtn("racestop", X("rEnd")) : obBtn("race", X("rStart"), true)) : ""}</div></div></div></div>`;
  }

  // The engine went off after a drive: what it came to, once, as a card (or over the app in front).
  function parkedCard() {
    const t = obd.trip, at = obd.parkedAt || 0;
    if (!at || !t || at <= store.get("car.parkSeen", 0)) return;
    store.set("car.parkSeen", at);
    if (store.get("car.parkCard", true) === false || Date.now() - at > 10 * 60000) return;
    const c = tripCost(t), sc = tripScore(t), av = tripAvg(t);
    const parts = [[X("tKm"), `${t.km.toFixed(1)} km`], [X("time"), durFmt(t.sec * 1000)], ...(av !== "–" ? [[X("tUse"), `${av} L/100`]] : []), ...(c ? [[X("tCost"), money(c)]] : []), ...(sc != null ? [[X("score"), String(sc)]] : [])];
    if (paused) { try { TV.notifyTravelDua(X("parked"), parts.map((p, i) => (i < 2 ? p[1] : `${p[0]} ${p[1]}`)).join(" · ")); } catch (e) {} return; }
    let el = $("parked");
    if (!el) { el = document.createElement("div"); el.id = "parked"; el.className = "glass solid"; document.body.appendChild(el);
      el.addEventListener("click", (e) => { el.hidden = true; if (!e.target.closest(".nx")) openObd("trip"); }); }
    el.innerHTML = `<div class="pk-t"><b>${escapeHtml(X("parked"))}</b>${CLOSE_X}</div><div class="pk-s">${parts.map(([l, v], i) => `<div class="${i === 4 || (sc != null && i === parts.length - 1) ? scoreLv(sc) : ""}"><span>${escapeHtml(l)}</span><b><bdi>${escapeHtml(v)}</bdi></b></div>`).join("")}</div>`;
    el.hidden = false;
    clearTimeout(parkedCard.t);
    parkedCard.t = setTimeout(() => { el.hidden = true; }, 45000);
  }
  const OB_ERR_AR = [
    [/refused the connection/, "القطعة رفضت الاتصال: هل هي تعمل (كهرباء السيارة مشغّلة) وغير متصلة بهاتف أو تطبيق آخر؟"],
    [/didn't answer: is it plugged/, "القطعة لا تستجيب: هل هي مركّبة وكهرباء السيارة مشغّلة؟"],
    [/out of reach/, "القطعة بعيدة أو مطفأة"],
    [/connected but doesn't answer/, "القطعة متصلة لكنها لا تستجيب"],
  ];
  const obErr = (e) => { if (lang !== "ar" || !e) return e || ""; const m = OB_ERR_AR.find(([r]) => r.test(e)); return m ? m[1] : e; };
  const obStageText = () => ({ link: T("stLink"), adapter: T("stAdapter"), car: T("stCar") })[obd.stage] || "";
  function obTips(st) {
    const k = st === "noecu" ? "tipsCar" : obd.stage === "adapter" ? "tipsAdapter" : obd.stage === "car" ? "tipsCar" : "tipsLink";
    return T(k);
  }
  function obDash(st, sub, dev) {
    const live = st === "connected", vals = (live && obd.values) || {}, // never show old readings as live
      issues = live ? obIssues() : [], esc = escapeHtml;
    const worst = issues.length ? issues[0].sev : "ok", cfg = obd.cfg || {};
    if (vals.battery == null && vals.ecuVolt != null) vals.battery = vals.ecuVolt;
    const tabs = ["home", "drive", "issues", "live", "trip", "service", "checks", "adapter"];
    const nav = `<nav class="od-nav">${tabs.map((k) => `<button class="od-tab${obTab === k ? " on" : ""}" data-ob="tab" data-v="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${TAB_ICONS[k]}</svg><span>${esc(X(k))}</span>${k === "issues" && issues.length ? `<i class="sev-${worst}">${issues.length}</i>` : k === "service" && svDueN() ? `<i class="sev-soon">${svDueN()}</i>` : ""}</button>`).join("")}
      <div class="od-live${live ? " on" : ""}"><i></i><span>${esc(live ? dev : sub)}</span></div></nav>`;
    const noFuel = vals.fuel == null && (obd.pids || []).length > 0 && !obd.pids.includes("2F");
    const use = vals.lp100 != null ? [vals.lp100, "L/100"] : vals.lph != null ? [vals.lph, "L/h"] : [null, "L/100"];
    const useNote = use[0] == null ? (obd.fuelFrom === "size" ? X("needSize") : "") : obd.fuelFrom === "car" ? X("fromCar") : obd.fuelFrom === "map" ? X("fromMap") : X("estimated");
    const trip = obd.trip, engineOn = (vals.rpm || 0) > 400, cold = live && engineOn && vals.coolant != null && vals.coolant < 60;
    const stat = (label, v, u, cls) => `<div class="${cls || ""}"><span>${esc(label)}</span><b>${v}${u ? `<small>${u}</small>` : ""}</b></div>`;
    let main = "", key = "";
    if (obTab === "service") { main = svPane(); key = obSv; }
    else if (obReport) { main = reportPane(); key = obReport; }
    else if (obTab === "drive" && obRace) { main = racePane(live); key = "race"; }
    else if (obTab === "home" && obDialPick >= 0) {
      const cur = obDials()[obDialPick];
      const list = [["auto", X("auto")], ...OB_READ.filter((r) => r[0] !== "lp100" && r[0] !== "lph" && (obSupports(r) || vals[r[0]] != null)).map((r) => [r[0], obLabel(r)]), ["use", X("fuelUse")]];
      key = "pick";
      main = `<div class="od-choose"><div class="od-th"><h3>${esc(X("choose"))}</h3>${obBtn("undial", X("back"))}</div><div class="od-cgrid">${list.map(([k, l]) => {
        const r = dialRow(k, vals), v = vals[r[0]];
        return `<button class="${k === cur ? "on" : ""}" data-ob="setdial" data-v="${k}"><span>${esc(l)}</span><b>${obNum(r[0], v, r[5])}<small>${esc(obUnit(r[4]))}</small></b></button>`; }).join("")}</div></div>`;
    } else if (obTab === "home") {
      const n = issues.length, top = issues[0];
      const head = !live ? sub : !n ? T("odOk") : worst === "stop" ? T("odStop") : worst === "soon" ? T("odSoon", issues.filter((x) => x.sev !== "later").length) : T("odLater", n);
      const line = !live ? (st === "connecting" ? obStageText() : st === "error" && obd.error ? obErr(obd.error) : "") : !n ? T("odOkSub") : top.title + (n > 1 ? " · " + T("odAlso", n - 1) : "");
      const mins = obd.scannedAt ? Math.floor((Date.now() - obd.scannedAt) / 60000) : -1, shown = obDials().map((k) => dialRow(k, vals)[0]);
      const strip = ["speed", "load", "intake", "oil", "throttle", "ambient", "lph", "map", "odometer", "runtime"].filter((k) => vals[k] != null && !shown.includes(k)).slice(0, 6);
      main = `<div class="od-home">
        <div class="od-health sev-${live ? worst : "wait"}"><div class="od-hi">${live ? SEV_ICON[worst] : SEV_ICON.wait}</div><h2>${esc(head)}</h2>${line ? `<p>${esc(line)}</p>` : ""}
          ${top ? `<p class="od-hd">${esc(top.drive)}</p>` : cold ? `<p class="od-hd od-cold">${esc(X("cold"))}</p>` : ""}
          ${!live && st !== "off" ? `<ul class="od-tips">${obTips(st).slice(0, 2).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
          ${live && trip && trip.km > 0.05 ? `<div class="od-hstat">${stat(X("tKm"), trip.km.toFixed(1), "km")}${stat(X("tFuel"), trip.fuel ? trip.fuel.toFixed(2) : "–", "L")}${stat(X("time"), durFmt(trip.sec * 1000))}</div>` : ""}
          <div class="od-hb">${n ? obBtn("tab", T("odSee"), true, 'data-v="issues"') : ""}${live ? `<span class="ob-mil${obd.mil ? " on" : ""}">${esc(T(obd.mil ? "obMilOn" : "obMilOff"))}</span>` : st === "off" ? obBtn("connect", T("obConnect"), true) : ""}</div>
          ${live ? `<small>${esc(mins < 0 ? T("obNotChecked") : T("obChecked", mins))}</small>` : ""}</div>
        <div class="od-gauges">${[0, 1, 2, 3].map((i) => gauge(i, vals)).join("")}</div>
        <div class="od-strip">${strip.map((k) => { const r = obRead(k); return stat(obLabel(r), obNum(k, vals[k], r[5]), esc(obUnit(r[4])), obLevel(k, vals[k], vals)); }).join("")}</div></div>`;
    } else if (obTab === "drive") {
      const gps = kmhNow(), sp = vals.speed != null ? vals.speed : gps > 0 ? gps : null, lim = store.get("car.speedLimit", 0);
      const over = lim && sp != null && sp >= lim + 3;
      const ticks = [], rt = [];
      for (let t = 0; t <= 220; t += 20) ticks.push([t, t % 40 === 0 ? t : null]);
      for (let t = 0; t <= 8; t++) rt.push([t * 1000, t]);
      const bar = (label, v) => `<div class="od-bar"><div><span>${esc(label)}</span><b>${v == null ? "–" : Math.round(v)}<small>%</small></b></div><u><s style="width:${v == null ? 0 : Math.max(0, Math.min(100, v))}%"></s></u></div>`;
      const avg = trip && trip.km > 1 && trip.fuel ? trip.fuel / trip.km * 100 : 0;
      const eco = use[0] == null ? "" : use[1] !== "L/100" ? "" : use[0] <= Math.max(avg * 1.15, 6) ? "good" : use[0] <= Math.max(avg * 2, 12) ? "warn" : "bad", sc = tripScore(trip);
      main = `<div class="od-drive">
        <div class="od-rpm">${dial("d-rpm", vals.rpm, 0, 8000, (vals.rpm || 0) > 6000 ? "bad" : "", { r: 140, ticks: rt, red: 6000 })}
          <div class="od-dv"><b>${obNum("rpm", vals.rpm)}</b><small>rpm</small><span class="od-sub od-cold">${cold ? esc(two(["Cold engine", "المحرك بارد"])) : ""}</span></div></div>
        <div class="od-speed">${dial("d-speed", sp, 0, 220, over ? "bad" : "", { r: 232, ticks, red: lim || null })}
          <div class="od-dv big"><b>${sp == null ? "–" : Math.round(sp)}</b><small>${esc(X("kmh"))}</small>
          <span class="od-sub${over ? " over" : ""}">${lim ? esc(X("limit", lim)) : vals.speed == null && sp != null ? "GPS" : sp === 0 && engineOn ? esc(X("idle")) : ""}</span></div></div>
        <div class="od-side2">${helperOld() ? "" : `<button class="od-rbtn" data-ob="openrace">${esc(X("race"))}</button>`}
          <div class="od-use ${eco}"><span>${esc(X("fuelUse"))}</span><b>${use[0] == null ? "–" : use[0].toFixed(1)}<small>${use[1]}</small></b><em>${esc(useNote)}</em></div>
          ${bar(T("obThrottle"), vals.throttle)}${bar(T("obLoad"), vals.load)}
          <div class="od-mini">${stat(T("obCoolant"), obNum("coolant", vals.coolant), "°C", obLevel("coolant", vals.coolant, vals))}${stat(T("obBattery"), obNum("battery", vals.battery, 1), "V", obLevel("battery", vals.battery, vals))}</div>
        </div>
        <div class="od-dstrip">${trip ? stat(X("tKm"), trip.km.toFixed(1), "km") + stat(X("time"), durFmt(trip.sec * 1000)) + stat(X("tAvg"), tripKmh(trip), "km/h") + stat(X("tMax"), Math.round(trip.max), "km/h")
          + stat(X("tUse"), tripAvg(trip), "L/100") + stat(X("score"), sc == null ? "–" : sc, "", scoreLv(sc)) : `<p>${esc(X("tNone"))}</p>`}</div></div>`;
    } else if (obTab === "issues") {
      const have = new Set(issues.map((x) => x.code)), names = (c) => ((window.dtcText ? window.dtcText(c, lang) : {}).text || c);
      const old = (obMore.seen || []).filter((x) => !have.has(x.code)).sort((a, b) => b.last - a.last).slice(0, 12)
        .map((x) => ({ id: "seen:" + x.code, code: x.code, past: true, title: names(x.code), ...window.OBD_INFO.code(x.code, lang) }));
      const sel = issues.concat(old).find((x) => x.id === obSel) || issues[0];
      const moving = (vals.speed || 0) > 0, armed = Date.now() - obClearArmed < 4000, hasCodes = (obd.codes || []).length > 0;
      const kind = (x) => (x.pending ? T("obPending") : x.permanent ? X("permanent") : "");
      const row = (x) => `<button class="od-it sev-${x.past ? "wait" : x.sev}${sel && x.id === sel.id ? " on" : ""}" data-ob="sel" data-v="${esc(x.id)}"><i></i><div><b>${esc(x.title)}</b>
        <span>${x.code ? `<em>${esc(x.code)}</em> · ` : ""}${esc(x.past ? X("gone") : sevName(x.sev))}${kind(x) ? " · " + esc(kind(x)) : ""}</span></div></button>`;
      const li = (a) => a.map((t) => `<li>${esc(t)}</li>`).join("");
      const hist = sel && sel.code && (obMore.seen || []).find((x) => x.code === sel.code), fz = sel && sel.code && obd.freeze && obd.freeze.code === sel.code && obd.freeze;
      const frz = fz ? [["speed", "km/h"], ["rpm", "rpm"], ["coolant", "°C"], ["load", "%"], ["throttle", "%"]].filter(([k]) => fz[k] != null).map(([k, u]) => stat(obLabel(obRead(k)), obNum(k, fz[k]), u)).join("") : "";
      key = sel ? sel.id : "";
      const det = !sel ? `<div class="od-empty">${live ? SEV_ICON.ok : SEV_ICON.wait}<p>${esc(live ? T("odNone") : sub)}</p></div>` : `<div class="od-det">
          <div class="od-dh">${sel.code ? `<b class="od-code">${esc(sel.code)}</b>` : `<span class="od-tag">${esc(T("odLiveTag"))}</span>`}<span class="od-sev sev-${sel.sev}">${esc(sevName(sel.sev))}</span>${sel.past ? `<span class="od-tag">${esc(X("gone"))}</span>` : kind(sel) ? `<span class="od-tag">${esc(kind(sel))}</span>` : ""}
            ${hist && hist.first > 1.7e12 ? `<span class="od-when">${esc(X("first", dayFmt(hist.first)) + (dayFmt(hist.last) !== dayFmt(hist.first) ? lang === "ar" ? "، " + X("last", dayFmt(hist.last)) : ", " + X("last", dayFmt(hist.last)) : ""))}</span>` : ""}</div>
          <h3>${esc(sel.title)}</h3>
          ${sel.past ? "" : `<div class="od-q sev-${sel.sev}"><span>${esc(T("odDrive"))}</span><p>${esc(sel.drive)}</p></div>`}
          <h4>${esc(T("odMeans"))}</h4><p>${esc(sel.means)}</p>
          ${frz ? `<h4>${esc(X("freeze"))}</h4><div class="od-frz">${frz}</div>` : ""}
          <div class="od-cols">${sel.causes.length ? `<div><h4>${esc(T("odCauses"))}</h4><ul>${li(sel.causes)}</ul></div>` : ""}<div><h4>${esc(T("odTodo"))}</h4><ul>${li(sel.todo)}</ul></div></div>
          ${sel.pending ? `<p class="od-note">${esc(T("odPendingNote"))}</p>` : sel.permanent ? `<p class="od-note">${esc(X("permNote"))}</p>` : ""}${sel.code ? `<p class="od-note">${esc(T("odMech", sel.code))}</p>` : ""}</div>`;
      main = `<div class="od-issues"><div class="od-side"><div class="od-list">${issues.map(row).join("") || `<div class="ob-none">${esc(live ? T("obNoCodes") : sub)}</div>`}
          ${old.length ? `<h5>${esc(X("seen"))}</h5>${old.map(row).join("")}` : ""}</div>
          <div class="xf-btns">${live ? obBtn("scan", T("obScan")) : ""}${live && hasCodes ? obBtn("clear", moving ? T("obClearStop") : armed ? T("obClearAgain") : T("obClear"), armed) : ""}${live ? obBtn("report", X("repBtn")) : ""}</div>
          ${armed ? `<p class="ob-hint">${esc(T("obClearNote"))}</p>` : ""}</div>${det}</div>`;
    } else if (obTab === "live" && obReading) {
      const r = obRead(obReading), k = r[0], v = vals[k], g = sparkPts(k, 1000, 260, 160), f = (x) => obNum(k, x, r[5]), u = esc(obUnit(r[4]));
      key = k;
      main = `<div class="od-one"><div class="od-th"><h3>${esc(obLabel(r))}</h3>${obBtn("unread", X("back"))}</div>
        <div class="od-onow"><div class="od-big ${v == null ? "" : obLevel(k, v, vals)}"><b>${f(v)}<small>${u}</small></b><span>${esc(v == null && !obSupports(r) ? X("notReported") : X("now"))}</span></div>
          ${g ? stat(X("min"), f(g.lo), u) + stat(X("avg"), f(g.avg), u) + stat(X("max"), f(g.hi), u) : ""}</div>
        <div class="od-plot">${g ? `<svg viewBox="0 0 1000 260" preserveAspectRatio="none"><path class="ax" d="M0 3H1000M0 130H1000M0 257H1000"/><polyline points="${g.pts}"/></svg><i>${esc(g.from < Date.now() - 90000 ? (lang === "ar" ? `قبل ${Math.round((Date.now() - g.from) / 60000)} د` : `${Math.round((Date.now() - g.from) / 60000)} min ago`) : X("last10"))}</i><i>${esc(X("now"))}</i>` : `<p>${esc(X("waitGraph"))}</p>`}</div>
        <p class="od-about">${esc(two(OB_ABOUT[k]))}</p></div>`;
    } else if (obTab === "live") {
      main = `<div class="od-readings">${OB_GROUPS.map(([g, en, ar]) => {
        const rows = OB_READ.filter((r) => r[6] === g).map((r) => {
          const val = vals[r[0]], ok = val != null, sup = obSupports(r);
          if (!ok && !sup && r[0] !== "fuel") return "";
          return `<button class="od-rd ${ok ? obLevel(r[0], val, vals) : "na"}" data-ob="read" data-v="${r[0]}"><div class="od-rt"><span>${esc(obLabel(r))}</span>${ok ? `<b>${obNum(r[0], val, r[5])}<small>${esc(obUnit(r[4]))}</small></b>` : `<em>${esc(sup ? "…" : X("notReported"))}</em>`}</div>${ok ? spark(r[0]) : ""}</button>`;
        }).join("");
        return rows ? `<section><h4>${esc(lang === "ar" ? ar : en)}</h4><div class="od-rgrid">${rows}</div></section>` : "";
      }).join("")}${noFuel ? `<p class="od-note">${esc(X("fuelNone"))}</p>` : ""}</div>`;
    } else if (obTab === "trip") {
      const mt = mergedTrips(), past = mt.past, cur = mt.live, t = past.find((x) => String(x.start) === obTripSel) || cur || past[0], isNow = !!t && t === cur, u = FT.usage(mt.data), cost = t ? FT.cost(mt.data, t, u) : 0;
      const all = mt.all, mNow = FT.months(mt.data, all).find((x) => x.key === FT.monthKey(Date.now()));
      const day0 = new Date(); day0.setHours(0, 0, 0, 0);
      const days = [6, 5, 4, 3, 2, 1, 0].map((n) => { const a = +new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() - n), b = +new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() - n + 1);
        return { a, km: all.filter((x) => x.start >= a && x.start < b).reduce((s2, x) => s2 + x.km, 0) }; });
      const wk = all.filter((x) => x.start >= days[0].a), sum = (k) => wk.reduce((s2, x) => s2 + (x[k] || 0), 0), top = Math.max(1, ...days.map((d) => d.km));
      const row = (x, now) => { const sc = tripScore(x); return `<button class="od-tr${t === x ? " on" : ""}" data-ob="trip" data-v="${now ? "" : x.start}"><div><b>${esc(now ? X("current") : dayFmt(x.start, true))}</b><span><bdi>${esc(hm(x.start))}</bdi> · <bdi dir="ltr">${x.km.toFixed(1)} km</bdi> · <bdi>${durFmt(x.sec * 1000)}</bdi></span></div>${sc == null ? (x.gps ? `<i>${X("gps")}</i>` : "") : `<i class="${scoreLv(sc)}">${sc}</i>`}</button>`; };
      const arm = Date.now() - obTripArmed < 4000;
      key = t ? String(isNow ? "now" : t.start) : "";
      let det = `<div class="od-empty">${SEV_ICON.wait}<p>${esc(X("tNone"))}</p></div>`;
      if (t) {
        const sc = tripScore(t), tile = (k, v, u, big, cls) => stat(X(k), v, u || "", `od-tt${big ? " big" : ""} ${cls || ""}`);
        det = `<div class="od-trip"><div class="od-th"><h3>${esc(isNow ? X("tripTitle") : dayFmt(t.start, true))}</h3><span>${esc(isNow ? X("tripSub", hm(t.start)) : `${hm(t.start)} – ${hm(t.last)}`)}</span></div>
          <div class="od-tgrid">${tile("tKm", t.km.toFixed(1), "km", 1)}${tile("tFuel", t.fuel ? t.fuel.toFixed(2) : "–", "L", 1)}${tile("tUse", tripAvg(t), "L/100", 1)}${tile("tCost", cost ? money(cost) : "–", "", 1)}
            ${tile("tEngine", durFmt(t.sec * 1000))}${tile("tMoving", durFmt(t.moveSec * 1000))}${tile("tAvg", tripKmh(t), "km/h")}${tile("tMax", Math.round(t.max), "km/h")}</div>
          ${t.accel == null ? "" : `<div class="od-score"><div class="od-sd">${dial("score", sc, 0, 100, scoreLv(sc))}<div class="od-gv"><b>${sc == null ? "–" : sc}</b></div></div><div class="od-sn"><h4>${esc(X("score"))}</h4><b class="${scoreLv(sc)}">${esc(sc == null ? X("short") : scoreName(sc))}</b></div>
            <div class="od-sf">${stat(X("accel"), t.accel)}${stat(X("brake"), t.brake)}${stat(X("high"), durFmt(t.highSec * 1000))}${stat(X("idling"), durFmt(t.idleSec * 1000))}${stat(X("wasted"), t.idleFuel ? t.idleFuel.toFixed(2) : "–", "L")}${stat(X("hot"), t.hot ? Math.round(t.hot) : "–", "°C")}</div></div>`}
          <div class="xf-btns">${cost ? "" : `<p class="od-note">${esc(X("tCostHint"))}</p>`}${(t.routes || []).length ? obBtn("route", X("route"), true, `data-v="${t.start}"`) : ""}${obBtn("fuellog", X("openFuel"))}${isNow ? (live && !t.gps && !helperOld() ? obBtn("newtrip", arm ? X("again") : X("newTrip"), arm) : "") : t === trip ? "" : obBtn("deltrip", arm ? X("again") : X("del"), arm, `data-v="${t.start}"`)}</div></div>`;
      }
      if (t && obRoute === t.start) {
        key = "route" + key;
        det = `<div class="od-trip"><div class="od-th"><h3>${esc(isNow ? X("tripTitle") : dayFmt(t.start, true))}</h3><span><bdi>${esc(hm(t.start))} – ${esc(hm(t.last))}</bdi> · <bdi>${t.km.toFixed(1)} km</bdi></span>${obBtn("unroute", X("back"))}</div>
          <div class="od-route">${obRouteImg.startsWith("data:") ? `<img src="${obRouteImg}" alt="">` : `<p>${esc(obRouteImg || X("routeWait"))}</p>`}</div></div>`;
      }
      main = `<div class="od-issues"><div class="od-side"><div class="od-week"><div><span>${esc(X("week"))}</span><b>${sum("km").toFixed(0)}<small>km</small></b><em>${esc(X("trips", wk.length))}${sum("fuel") ? ` · <bdi dir="ltr">${sum("fuel").toFixed(1)} L</bdi>` : ""}</em><em>${esc(X("today"))} <bdi>${days[6].km.toFixed(0)} km</bdi></em><em>${esc(X("month"))} <bdi>${kmFmt(mNow ? mNow.km : 0)} km</bdi>${mNow && mNow.cost != null ? ` · <bdi>${esc(money(mNow.cost))}</bdi>` : ""}</em></div>
          <div class="od-days">${days.map((d) => `<i><s style="height:${Math.max(3, d.km / top * 100)}%"></s><u>${esc(new Date(d.a).toLocaleDateString(lang === "ar" ? "ar" : "en-GB", { weekday: "narrow" }))}</u></i>`).join("")}</div></div>
          <div class="od-list">${cur ? row(cur, true) : ""}${past.slice(0, obShown).map((x) => row(x)).join("")}${past.length > obShown ? obBtn("older", X("older", past.length - obShown)) : ""}${past.length ? obBtn("cleartrips", Date.now() - obClearTrips < 4000 ? X("again") : X("clearAll")) : `<div class="ob-none">${esc(X("noTrips"))}</div>`}</div></div>${det}</div>`;
    } else if (obTab === "checks" && helperOld()) main = oldNote();
    else if (obTab === "checks") {
      const row = (label, lv, v) => `<div class="od-ck ${lv}"><i></i><span>${esc(label)}</span><em>${v || ""}</em><b>${esc(X({ good: "pass", warn: "watch", bad: "fail" }[lv] || "na"))}</b></div>`;
      const n1 = (v, d) => (v == null ? "" : `<bdi>${v.toFixed(d || 0)}</bdi>`), warmBy = (vals.runtime || 0) > 900;
      const trim = vals.ltft == null ? null : vals.ltft + (vals.stft || 0), codes = (obd.codes || []).length;
      const cfgMax = cfg.coolantMax || 110, c = vals.coolant;
      const quick = !live ? "" : [
        [two(["Fault codes", "رموز الأعطال"]), codes || obd.mil ? (worst === "later" ? "warn" : "bad") : obd.scannedAt ? "good" : "", codes ? `<bdi>${codes}</bdi>` : ""],
        [two(["Cooling", "التبريد"]), c == null ? "" : c >= cfgMax ? "bad" : c >= Math.min(103, cfgMax) ? "warn" : "good", n1(c) && n1(c) + " °C"],
        [two(["Thermostat", "الثرموستات"]), c == null || !engineOn || !warmBy ? "" : c < 70 ? "warn" : "good", ""],
        [two(["Charging", "الشحن"]), vals.battery == null || !engineOn ? "" : { bad: "bad", warn: "warn" }[obLevel("battery", vals.battery, vals)] || "good", n1(vals.battery, 1) && n1(vals.battery, 1) + " V"],
        [two(["Fuel mix", "خليط الوقود"]), trim == null || !engineOn ? "" : Math.abs(trim) > 20 ? "bad" : Math.abs(trim) > 12 ? "warn" : "good", trim == null ? "" : `<bdi>${trim > 0 ? "+" : ""}${trim.toFixed(1)}%</bdi>`],
        [two(["Oil temperature", "حرارة الزيت"]), vals.oil == null ? "" : { bad: "bad", warn: "warn" }[obLevel("oil", vals.oil, vals)] || "good", n1(vals.oil) && n1(vals.oil) + " °C"],
      ].map((x) => row(...x)).join("");
      const mon = obd.monitors || [], open = mon.filter((m) => !m.done).length;
      const bt = obMore.batt || [], lastOf = (k) => { for (let i = bt.length - 1; i >= 0; i--) if (bt[i][k] != null) return bt[i][k]; return null; };
      const rest = lastOf("rest"), chg = lastOf("charge");
      const bl = rest != null && rest < 11.9 ? ["bad", "b3"] : chg != null && chg < 12.8 ? ["bad", "b4"] : rest != null && rest < 12.1 ? ["warn", "b2"] : rest == null && chg == null ? ["", "b0"] : ["good", "b1"];
      const bars = bt.slice(-14).map((d) => `<i><s class="${d.rest == null ? "none" : d.rest < 11.9 ? "bad" : d.rest < 12.1 ? "warn" : "good"}" style="height:${d.rest == null ? 4 : Math.max(8, Math.min(100, (d.rest - 11) / 2 * 100))}%"></s><u>${+d.day.slice(8)}</u></i>`).join("");
      main = `<div class="od-checks">
        <section><h3>${esc(X("quick"))}</h3><p>${esc(X("quickSub"))}</p><div class="od-cl">${quick || `<div class="ob-none">${esc(sub)}</div>`}</div>${live ? `<div class="xf-btns">${obBtn("report", X("repBtn"))}</div>` : ""}</section>
        <section><h3>${esc(X("insp"))}</h3><p class="${mon.length ? (open ? "warn" : "good") : ""}">${esc(!mon.length ? X("inspNone") : open ? X("inspNo", open) : X("inspOk"))}</p>
          <div class="od-cl">${mon.map((m) => `<div class="od-ck ${m.done ? "good" : "warn"}"><i></i><span>${esc(two(MONITORS[m.k]) || m.k)}</span><b>${esc(m.done ? two(["Done", "مكتمل"]) : two(["Not yet", "ليس بعد"]))}</b></div>`).join("")}</div><small>${esc(X("inspHint"))}</small></section>
        <section><h3>${esc(X("batt"))}</h3><p class="${bl[0]}">${esc(X(bl[1]))}</p><div class="od-hstat two">${stat(X("rest"), rest == null ? "–" : rest.toFixed(1), "V")}${stat(X("charge"), chg == null ? "–" : chg.toFixed(1), "V")}</div>
          <h4>${esc(X("battDays"))} · ${esc(X("rest"))}</h4>${bars ? `<div class="od-days tall">${bars}</div>` : `<small>${esc(X("battNone"))}</small>`}</section></div>`;
    } else {
      const row = (k, v) => `<div class="od-kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
      const seg = (k, opts, cur) => `<div class="od-seg">${opts.map(([v, l]) => `<button class="${String(v) === String(cur) ? "on" : ""}" data-ob="cfg" data-k="${k}" data-v="${v}">${esc(l)}</button>`).join("")}</div>`;
      const item = (l, c2) => `<div class="od-opt"><span>${esc(l)}</span>${c2}</div>`, eng = cfg.engineL || 0;
      const settings = helperOld() ? `<p class="od-note">${esc(X("needNew"))}</p><div class="xf-btns">${obBtn("updates", T("obUpdates"), true)}</div>` : `
        ${item(X("coolMax"), seg("coolantMax", [[105, "105°"], [110, "110°"], [115, "115°"]], cfg.coolantMax || 110))}
        ${noFuel ? "" : item(X("fuelMin"), seg("fuelMin", [[0, X("off")], [10, "10%"], [15, "15%"], [20, "20%"]], cfg.fuelMin == null ? 10 : cfg.fuelMin))}
        ${item(X("parkCard"), seg("parkCard", [["on", X("on")], ["off", X("off")]], store.get("car.parkCard", true) === false ? "off" : "on"))}
        ${item(X("battAlert"), seg("batteryAlert", [["on", X("on")], ["off", X("off")]], cfg.batteryAlert === false ? "off" : "on"))}`;
      main = `<div class="od-setup"><section><h3>${esc(X("alerts"))}</h3>
          ${item(X("voice"), `<div class="od-seg"><button class="${obd.voice === false ? "" : "on"}" data-ob="voice" data-v="on">${esc(X("on"))}</button><button class="${obd.voice === false ? "on" : ""}" data-ob="voice" data-v="off">${esc(X("off"))}</button></div>`)}${settings}
          ${helperOld() ? "" : `<h3>${esc(X("car"))}</h3>${item(X("kind"), seg("fuelKind", [["", X("auto")], ["petrol", X("petrol")], ["diesel", X("diesel")]], cfg.fuelKind || ""))}
          ${item(X("engine"), `<div class="od-step"><button data-ob="engine" data-v="-0.1">−</button><b>${eng ? eng.toFixed(1) + "<small>L</small>" : "–"}</b><button data-ob="engine" data-v="0.1">+</button></div>`)}<p class="od-note">${esc(X("engineHint"))}</p>
          ${(() => { const c = fuelCal(), pc = c ? Math.round((c.k - 1) * 100) : 0; return item(X("cal"), seg("fuelCal", [["on", X("on")], ["off", X("off")]], store.get("car.fuelCal", true) === false ? "off" : "on")) + `<p class="od-note">${esc(c ? X("calOn", (pc > 0 ? "+" : "") + pc + "%", c.n) : X("calNone"))}</p>`; })()}`}</section>
        <section><h3>${esc(T("obAdapter"))}</h3>${row(T("obAdapter"), dev)}${row(T("odType"), obd.type === "ble" ? T("odBleType") : T("odClassic"))}
          ${row(T("odStatus"), (st === "connecting" && obStageText()) || (st === "error" && obErr(obd.error)) || sub || "–")}${obd.elm ? row(T("odElm"), obd.elm) : ""}${obd.protocol ? row(X("protocol"), obd.protocol) : ""}
          ${(obd.pids || []).length ? row(X("pidsN"), String(obd.pids.length)) : ""}${obd.vin ? row(T("odVin"), obd.vin) : ""}
          <div class="xf-btns">${obBtn("change", T("obChange"))}${st === "off" ? obBtn("connect", T("obConnect"), true) : obBtn("disconnect", T("obDisconnect"))}</div>
          ${!live && st !== "off" ? `<div class="od-help"><h4>${esc(T("odTips"))}</h4><ul>${obTips(st).map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
          ${!live && (obd.log || []).length ? `<div class="od-log"><h4>${esc(T("odLog"))}</h4><pre>${esc(obd.log.slice(-10).join("\n"))}</pre></div>` : ""}
          <p class="od-note">${esc(T("obReadOnly"))}</p></section></div>`;
    }
    return `<div class="od" data-sig="${esc(`${obTab}|${key}|${lang}`)}">${nav}<div class="od-main">${main}</div></div>`;
  }
  // Changes only what differs, so dials glide, lists keep their scroll position and taps aren't lost.
  function morph(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.replaceWith(b); return; }
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
    for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
    const x = [...a.childNodes], y = [...b.childNodes];
    y.forEach((n, i) => { if (x[i]) morph(x[i], n); else a.appendChild(n); });
    x.slice(y.length).forEach((n) => n.remove());
  }
  function renderObd() {
    const sup = obdSupport(), st = obd.status, dev = obd.device || obd.address || "OBDII";
    let sub = "", body = "", foot = "";
    // The service log and the trips need no adapter (kilometres and trips come from the GPS then).
    const solo = obTab === "service" || obTab === "trip", more = obBtn("tab", X("svLog"), false, 'data-v="service"') + obBtn("tab", X("trip"), false, 'data-v="trip"');
    if (solo && (sup < 2 || !st || ["nobt", "btoff", "permission", "nodevice"].includes(st)) && !obShowDevices) body = obDash(st || "off", T("obPaused"), dev);
    else if (sup === 0) body = obMessage(T("obNoHelper"), obBtn("updates", T("obUpdates"), true) + more);
    else if (sup === 1) body = obMessage(T("obOldHelper"), obBtn("updates", T("obUpdates"), true) + more);
    else if (!st) body = obMessage(T("obWaiting"), more);
    else if (st === "nobt") body = obMessage(T("obNoBt"), more);
    else if (st === "btoff") body = obMessage(T("obBtOff"), obBtn("bton", T("obBtOn"), true) + more);
    else if (st === "permission") body = obMessage(T("obPerm"), obBtn("allow", T("obAllow"), true) + more);
    else if (st === "nodevice" || obShowDevices) {
      const list = (obd.devices || []).map((d) => `<button class="ob-dev${d.address === obd.address ? " on" : ""}" data-ob="pick" data-a="${escapeHtml(d.address)}"><b>${escapeHtml(d.name)}</b><span>${escapeHtml(d.address)}</span></button>`).join("");
      const bs = obd.bleScan || "", le = (obd.ble || []).map((d) => `<button class="ob-dev${d.address === obd.address ? " on" : ""}" data-ob="pick" data-a="ble:${escapeHtml(d.address)}"><b>${escapeHtml(d.name)}</b><span>${escapeHtml(d.address)} · BLE</span></button>`).join("");
      const bleNote = sup < 3 ? T("obBleOld") : bs === "scanning" ? T("obBleScanning") : bs === "location" ? T("obBleLocation") : bs === "permission" ? T("obBlePerm")
        : bs === "unsupported" ? T("obBleNo") : bs === "done" && !le ? T("obBleNone") : "";
      body = `<div class="ob-pick"><div class="ob-h">${escapeHtml(T("obPick"))}</div><p class="ob-hint">${escapeHtml(T("obPickHint"))}</p>
        <div class="ob-devs">${list || `<div class="ob-none">${escapeHtml(T("obNoPaired"))}</div>`}</div>
        <div class="ob-h">${escapeHtml(T("obBle"))}</div><p class="ob-hint">${escapeHtml(T("obBleHint"))}</p>
        ${le ? `<div class="ob-devs">${le}</div>` : ""}${bleNote ? `<p class="ob-hint">${escapeHtml(bleNote)}</p>` : ""}
        <div class="xf-btns">${sup < 3 ? obBtn("updates", T("obUpdates")) : bs === "scanning" ? "" : obBtn("scanble", T(bs ? "obBleAgain" : "obBleFind"), !list && !le)}${obBtn("btsettings", T("obBtSettings"))}${obShowDevices && st !== "nodevice" ? obBtn("back", "✕") : more}</div></div>`;
    } else {
      sub = st === "connected" ? T("obLive", dev) : st === "connecting" ? T("obConnecting", dev) : st === "noecu" ? T("obNoEcu")
        : st === "error" ? T("obError") : st === "off" ? T("obPaused") : "";
      body = obDash(st, sub, dev);
    }
    $("obd").classList.toggle("dash", !!body && body.startsWith('<div class="od"'));
    $("obSub").textContent = sub;
    // Same screen as before with new numbers: change only those, so the dials glide.
    const old = $("obBody").firstElementChild, sig = (body.match(/^<div class="od" data-sig="([^"]*)"/) || [])[1];
    if (old && sig && old.dataset.sig === sig) {
      const tmp = document.createElement("div");
      tmp.innerHTML = body;
      morph(old, tmp.firstElementChild);
      return;
    }
    $("obBody").innerHTML = body;
    $("obFoot").innerHTML = foot;
    $("obFoot").hidden = !foot;
  }
  $("obd").addEventListener("click", (e) => {
    if (e.target === $("obd")) return closeObd();
    const b = e.target.closest("[data-ob]");
    if (!b) return;
    const a = b.dataset.ob;
    if (a === "updates") { closeObd(); window.MKUpdate && window.MKUpdate.check(true); }
    else if (a === "fuellog") { closeObd(); openSettings("fuel"); }
    else if (a === "bton") { try { TV.setBluetooth(true); } catch (e2) {} setTimeout(() => obdCmd("connect"), 2500); }
    else if (a === "allow") { try { TV.obdSetup(); } catch (e2) {} }
    else if (a === "btsettings") { try { TV.bluetoothSettings(); } catch (e2) {} }
    else if (a === "scanble") { obd.bleScan = "scanning"; obBleAsked = true; obdCmd("scanBle"); }
    else if (a === "pick") { obShowDevices = false; obd.status = "connecting"; obd.address = b.dataset.a; obd.device = b.querySelector("b").textContent; obdCmd("pick", b.dataset.a); }
    else if (a === "change") { obShowDevices = true; }
    else if (a === "tab") { obTab = b.dataset.v; obDialPick = -1; obReading = ""; obReport = ""; endRace(); }
    else if (a === "openrace") { obRace = true; clearInterval(raceTimer); raceTimer = setInterval(raceTick, 100); }
    else if (a === "unrace") endRace();
    else if (a === "race") { if (lockedNow()) return; obd.race = { state: "stop" }; obdCmd("race"); }
    else if (a === "racestop") { obd.race = { state: "cancelled" }; obdCmd("racestop"); }
    else if (a === "report") { if (lockedNow()) return; obReport = reportUrl(); }
    else if (a === "unreport") obReport = "";
    else if (a === "sv") obSv = b.dataset.v;
    else if (a.startsWith("sv")) {
      if (lockedNow()) return;
      if (a === "svodo") { const o = odoNow(); if (!o || !o.obd) svAskOdo(); return; }
      if (a === "svdone") return svDone(obSv);
      if (a === "svevery") {
        const x = svState(obSv), every = Math.max(1000, Math.min(200000, x.every + +b.dataset.v)), lastMain = svStore().items.main || {};
        svPut(obSv, { every, tier: 0 });
        if (obSv === "main" && lastMain.last != null) store.set("car.serviceKm", lastMain.last + every);
      } else if (a === "svlast") {
        const mainItem = obSv === "main", k = obSv;
        askText(mainItem ? T("svAtPrompt") : X("svLastPrompt"), String((mainItem ? svState(k).due : svState(k).last) || ""), (t) => {
          const n = kmIn(t);
          if (n && mainItem) { store.set("car.serviceKm", n); store.set("car.serviceTier", 0); } else if (n) svPut(k, { last: n, tier: 0 });
          if (n && !odoNow()) return setTimeout(() => svAskOdo(), 300);
          renderObd();
        });
        return;
      } else if (a === "svoff") { const s = svStore(); if (s.items[obSv]) delete s.items[obSv].last; store.set("car.service", s); if (obSv === "main") store.set("car.serviceKm", 0); }
      else if (a === "svdel") svUndo(+b.dataset.v);
    }
    else if (a === "cleartrips") {
      if (Date.now() - obClearTrips < 4000) { obClearTrips = 0; obTripSel = ""; obdCmd("deltrip", "all"); dropTrip(null); }
      else { obClearTrips = Date.now(); setTimeout(() => has("obd-open") && renderObd(), 4100); }
    }
    else if (a === "dial") { if (lockedNow()) return; obDialPick = +b.dataset.v; }
    else if (a === "undial") obDialPick = -1;
    else if (a === "setdial") { const g = obDials().slice(); g[obDialPick] = b.dataset.v; store.set("car.obGauges", g); obDialPick = -1; }
    else if (a === "read") obReading = b.dataset.v;
    else if (a === "unread") obReading = "";
    else if (a === "trip") { obTripSel = b.dataset.v; obTripArmed = 0; obRoute = 0; }
    else if (a === "older") obShown += 100;
    else if (a === "unroute") obRoute = 0;
    else if (a === "route") { const t = mergedTrips().all.find((x) => String(x.start) === b.dataset.v); if (t) drawRoute(t); }
    else if (a === "newtrip" || a === "deltrip") {
      if (Date.now() - obTripArmed < 4000) { obTripArmed = 0; const t = a === "deltrip" && mergedTrips().all.find((x) => String(x.start) === b.dataset.v); obdCmd(a, b.dataset.v); if (t) { dropTrip(t); obTripSel = ""; } }
      else { obTripArmed = Date.now(); setTimeout(() => has("obd-open") && renderObd(), 4100); }
    }
    else if (a === "cfg") { if (lockedNow()) return; const k = b.dataset.k, v = b.dataset.v;
      if (k === "parkCard" || k === "fuelCal") { store.set("car." + k, v === "on"); if (k === "fuelCal") applyFuelCal(); return renderObd(); }
      obd.cfg = { ...obd.cfg, [k]: k === "batteryAlert" ? v === "on" : k === "fuelKind" ? v : +v }; obdCmd("set", `${k}=${v}`); }
    else if (a === "engine") { if (lockedNow()) return; const now = (obd.cfg || {}).engineL || 0, v = now ? Math.max(0.6, Math.min(8, Math.round((now + +b.dataset.v) * 10) / 10)) : 1.6; obd.cfg = { ...obd.cfg, engineL: v }; obdCmd("set", `engineL=${v}`); }
    else if (a === "sel") { obSel = b.dataset.v; }
    else if (a === "back") { obShowDevices = false; }
    else if (a === "connect") { obd.status = "connecting"; obdCmd("connect"); }
    else if (a === "disconnect") { obd.status = "off"; obdCmd("disconnect"); }
    else if (a === "voice") { obd.voice = b.dataset.v !== "off"; obdCmd("voice", obd.voice ? "on" : "off"); }
    else if (a === "scan") obdCmd("scan");
    else if (a === "clear") {
      if (((obd.values || {}).speed || 0) > 0) return;
      if (Date.now() - obClearArmed < 4000) { obClearArmed = 0; obdCmd("clear"); obClearPending = true; }
      else { obClearArmed = Date.now(); setTimeout(() => has("obd-open") && renderObd(), 4100); }
    }
    renderObd();
  });
  let obClearPending = false;
  $("obClose").addEventListener("click", closeObd);
  $("ccCar").addEventListener("click", openObd);
  $("dvCar").addEventListener("click", openObd);
  // The Drive map's chip: engine temperature, battery and fuel, red when something's wrong.
  function renderCarChip() {
    const v = obd.values || {}, on = obd.status === "connected" && obdSupport() >= 2;
    $("dvCar").hidden = !on;
    if (!on) return;
    const parts = [];
    const add = (k, txt) => parts.push(`<span class="${obLevel(k, v[k], v)}">${txt}</span>`);
    if (v.coolant != null) add("coolant", `${Math.round(v.coolant)}°`);
    const batt = v.battery != null ? v.battery : v.ecuVolt;
    if (batt != null) parts.push(`<span class="${obLevel("battery", batt, v)}">${batt.toFixed(1)}V</span>`);
    if (v.fuel != null) add("fuel", `${Math.round(v.fuel)}%`);
    const bad = obd.mil || (obd.codes || []).length || /bad/.test(parts.join(""));
    $("dvCar").classList.toggle("bad", !!bad);
    $("dvCar").innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 13l1.8-5a2 2 0 0 1 1.9-1.4h9.6a2 2 0 0 1 1.9 1.4l1.8 5v4h-17z"/></svg>${parts.join("")}`;
  }
  // "Find Bluetooth LE adapter" without the scan permission yet: the helper asks for it, then searches.
  let obBleAsked = false;
  window.onObd = () => {
    if (SAFE && !has("obd-open")) return;
    const before = obd.cleared;
    readObd();
    obRecord();
    if (obClearPending && obd.cleared) { toast(T(obd.cleared === "ok" ? "obCleared" : "obClearFail")); obClearPending = false; }
    if (obBleAsked && obd.bleScan === "permission") { obBleAsked = false; try { TV.obdSetup(); } catch (e) {} }
    if (obd.bleScan && obd.bleScan !== "scanning" && obd.bleScan !== "permission") obBleAsked = false;
    if (!helperOld()) noteRace();
    if (has("obd-open")) renderObd();
    renderCarChip();
    if (!helperOld()) { applyFuelCal(); parkedCard(); }
  };
  window.onObdAlert = (text) => { if (text) toast(text); };
  // Keep the chip fresh while Drive is on screen.
  setInterval(() => { if (!SAFE && !paused && screen === 1 && obdSupport() >= 2) obdCmd("state"); }, 9000);
  setTimeout(() => { if (SAFE) return toast(T("safeMode"), 9000); readObd(); renderCarChip(); if (obdSupport() >= 2) obdCmd("state", "all"); }, 1500);

  /* ---------------- toast: a short note at the bottom ---------------- */
  let toastTimer = null;
  // X on the prayer banner and on short notes.
  $("alert").addEventListener("click", (e) => {
    if (!e.target.closest(".nx")) return;
    alertShut = $("alert").dataset.p || "";
    $("alert").hidden = true;
  });
  $("toast").addEventListener("click", (e) => {
    if (!e.target.closest(".nx")) return;
    clearTimeout(toastTimer);
    $("toast").hidden = true;
  });
  function toast(text, ms = 3200) {
    const el = $("toast");
    el.innerHTML = `<span>${escapeHtml(text)}</span>${CLOSE_X}`;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  /* ---------------- language switch ---------------- */
  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.body.classList.toggle("rtl", lang === "ar");
    document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = T(el.dataset.t); });
    $("langBtn").textContent = T("lang");
    $("langBtn").classList.toggle("arabic", lang === "en"); // the button shows the other language
    ["day", "comfort", "night"].forEach((k, i) => $("modeSeg").children[i].setAttribute("aria-label", T(k)));
    dateFmt = new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en-GB", DATE_OPTS);
    lastDay = -1; // re-render the dates, prayer list and banner texts
    alertKey = "";
    if (azPeriod && travelUntil <= Date.now()) restoreAzkarTitle();
    fit();
  }
  $("langBtn").addEventListener("click", () => {
    lang = lang === "ar" ? "en" : "ar";
    store.set("car.lang", lang); try { TV.speedLimitChanged(); } catch (e) {}
    installed.forEach((x) => { if (x.mk) x.label = T(x.pkg === MK_MAP ? "mpMk" : "obdTitle"); });
    renderGrid(); renderDock();
    applyLang();
    tick();
  });

  // Called from MainActivity.
  let paused = false;
  window.onTvPause = () => {
    paused = true;
    clearTimeout(azTimer); // nothing changes on screen while another app is in front
  };
  // A moment awake behind other apps (every 700 m): the map and the route move on with the car.
  window.onTvLive = () => { if (ownReady()) { showMap(); own.map.unseen(3500); } };
  window.onTvBack = () => {
    if (has("cset-open")) return closeSettings();
    if (has("obd-open")) { if (obReading || obDialPick >= 0 || obReport || obRace) { obReading = ""; obDialPick = -1; obReport = ""; endRace(); return renderObd(); } return closeObd(); }
    if (has("xfer-open")) return closeXfer();
    if (has("cc-open")) return closeCC();
    if (has("picker-open")) return closePicker();
    if (has("qibla-open")) return closeQibla();
    if (has("mapfull") && zone !== "prompt" && zone !== "pop") return $("mkPanel").hidden ? mapFull(false) : ownClose();
    if (zone === "prompt" || (!has("drawer-open") && zone !== "pop")) return; // Back on the home page does nothing
    handle("back");
  };
  window.onTvHome = () => {
    if (zone === "prompt") return;
    closeDrawer(true);
    closeCC();
    setScreen(0);
    document.body.classList.remove("cast-open");
    zone = "grid";
    view.main.idx = 0;
    goPage(0, false);
    renderFocus();
  };
  window.onTvResume = () => {
    if (!paused) return;
    paused = false;
    if (zone === "prompt") return;
    // Read the apps again only if one was installed, removed or updated meanwhile.
    let stamp = appsStamp;
    try { stamp = TV.appsStamp(); } catch (e) {}
    if (stamp !== appsStamp) commit(true);
    lastMinute = -1;
    checkCarLocation();
    tick();
    showDhikr(false);
    if (screen !== 1 && ownReady()) showMap();
    if (screen === 1) { showMap(); try { TV.mediaCommand("state", 0); } catch (e) {} }
  };

  /* ---------------- start ---------------- */
  const logo = (C.logoText || "").trim();
  $("logo").hidden = !logo;
  $("logo").innerHTML = D.logoHtml(logo);
  renderPlace();
  setInterval(() => { if (!paused) checkCarLocation(); }, 60000);
  $("dkDrawer").innerHTML = ICON.apps;
  setComfort(store.get("car.comfort", 0), false);
  renderFavs();
  loadApps();
  applyLang();
  renderDock();
  setScreen(0);
  window.onMedia();
  tick();
  setInterval(() => { if (!paused) tick(); }, 1000);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); renderGrid(); fitAzkarText(); placeAlert(); fitDock(); });
  setTimeout(fitDock, 1200); // once the clock and icons are in
})();
