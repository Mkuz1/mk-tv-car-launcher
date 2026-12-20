// Pieces shared by the screensaver and the car home screen's Dashboard:
// time formatting, prayer names, weather icons and the day reminders.
window.DASH = (function () {
  // 12 h by default; CONFIG.hour24 (TV: MK settings → Clock) shows 24 h without AM/PM.
  const h24 = () => !!(window.CONFIG && window.CONFIG.hour24);
  function hm(d) {
    if (h24()) return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    const h = d.getHours() % 12 || 12;
    return h + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  const ampm = (d) => (h24() ? "" : d.getHours() < 12 ? "AM" : "PM");
  // The date the Hijri calendar is read from: CONFIG.hijriOffset (−1, 0, +1 days) follows the local moon sighting.
  const hijriDate = (d) => new Date(d.getTime() + ((window.CONFIG && window.CONFIG.hijriOffset) || 0) * 86400000);
  const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);

  const PRAYERS = [
    ["fajr", "Fajr", "الفجر"], ["sunrise", "Sunrise", "الشروق"], ["dhuhr", "Dhuhr", "الظهر"],
    ["asr", "Asr", "العصر"], ["maghrib", "Maghrib", "المغرب"], ["isha", "Isha", "العشاء"],
  ];

  // The next prayer after now (sunrise doesn't count): {key, name, time, minutes}.
  function nextPrayer(now, today, tomorrow) {
    let key = null, time = null;
    for (const [k] of PRAYERS) {
      if (k === "sunrise") continue;
      if (today[k] > now) { key = k; time = today[k]; break; }
    }
    if (!key) { key = "fajr"; time = tomorrow.fajr; }
    const minutes = Math.max(0, Math.ceil((time - now) / 60000));
    return { key, time, minutes, name: PRAYERS.find((p) => p[0] === key)[1] };
  }
  const inMinutes = (mins) => {
    const h = Math.floor(mins / 60), m = mins % 60;
    return `${h ? h + "h " : ""}${m}m`;
  };

  const WMO = {
    0: "Clear", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle",
    61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain",
    71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow", 80: "Showers", 81: "Showers", 82: "Heavy showers",
    85: "Snow showers", 86: "Snow showers", 95: "Thunderstorm", 96: "Thunderstorm", 99: "Thunderstorm",
  };
  function weatherIcon(code, day = true) {
    const sun = '<circle cx="32" cy="32" r="11" fill="#F5C66B"/><g stroke="#F5C66B" stroke-width="3.5" stroke-linecap="round"><path d="M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4.2 4.2M44.8 44.8 49 49M15 49l4.2-4.2M44.8 19.2 49 15"/></g>';
    const moon = '<path d="M40 12a20 20 0 1 0 12 30A17 17 0 0 1 40 12z" fill="#E9E4D6"/>';
    const cloud = (x = 0, y = 0, c = "#E6EBEE") => `<path transform="translate(${x} ${y})" d="M20 48h26a10 10 0 0 0 0-20 14 14 0 0 0-27-3A11 11 0 0 0 20 48z" fill="${c}"/>`;
    const drops = '<g stroke="#7EC3F2" stroke-width="3.5" stroke-linecap="round"><path d="M24 52l-3 7M34 52l-3 7M44 52l-3 7"/></g>';
    let g;
    if (code === 0 || code === 1) g = day ? sun : moon;
    else if (code === 2) g = `<g transform="translate(-8 -8) scale(.8)">${day ? sun : moon}</g>` + cloud(4, 4);
    else if (code === 3) g = cloud(-6, -6, "#AEB8BE") + cloud(4, 2);
    else if (code === 45 || code === 48) g = '<g stroke="#C9D1D6" stroke-width="4" stroke-linecap="round"><path d="M12 24h40M8 34h48M14 44h36"/></g>';
    else if (code >= 95) g = cloud(0, -6, "#9AA6AD") + '<path d="M34 40l-8 12h7l-4 10 12-15h-7l4-7z" fill="#F5C66B"/>';
    else if ((code >= 71 && code <= 77) || code === 85 || code === 86) g = cloud(0, -6) + '<g fill="#FFFFFF"><circle cx="24" cy="54" r="3"/><circle cx="34" cy="58" r="3"/><circle cx="44" cy="54" r="3"/></g>';
    else g = cloud(0, -6) + drops;
    return `<svg viewBox="0 0 64 64">${g}</svg>`;
  }
  const weatherUrl = (C) => "https://api.open-meteo.com/v1/forecast" +
    `?latitude=${C.latitude}&longitude=${C.longitude}&timezone=${encodeURIComponent(C.timezone)}` +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5";
  const dayName = (isoDate, i) => {
    const [y, m, day] = isoDate.split("-").map(Number);
    return i === 0 ? "Today" : new Date(y, m - 1, day).toLocaleDateString("en-GB", { weekday: "short" });
  };

  // Day reminders: Friday (Al-Kahf, Thursday Maghrib to Friday Maghrib) and the white days.
  const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="#FFE0A6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-8-1.5v14C7 18 10 18.5 12 20c2-1.5 5-2 8-1.5v-14C17 4 14 4.5 12 6zM12 6v14"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" fill="#FFE0A6"><path d="M14.5 3a9 9 0 1 0 6.5 15.2A7.5 7.5 0 0 1 14.5 3z"/></svg>';
  let hijriDayFmt, hijriMonthFmt;
  try {
    hijriDayFmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric" });
    hijriMonthFmt = new Intl.DateTimeFormat("ar-u-ca-islamic-umalqura", { month: "long" });
  } catch (e) {}
  function dayReminders(now, today, C) {
    const chips = [];
    const dow = now.getDay();
    if (C.reminders.kahf && ((dow === 4 && now >= today.maghrib) || (dow === 5 && now < today.maghrib))) {
      chips.push(`${BOOK}<span class="ar">الجمعة · سورة الكهف</span><span class="dot"></span><span class="en">Read Surat Al-Kahf</span>`);
    }
    if (C.reminders.whiteDays && hijriDayFmt && !inRamadan(now)) {
      const d = parseInt(hijriDayFmt.format(hijriDate(now)), 10);
      const month = hijriMonthFmt.format(hijriDate(now));
      if (d >= 13 && d <= 15) {
        chips.push(`${MOON}<span class="ar">الأيام البيض · ${toArabicDigits(d)} ${month}</span><span class="dot"></span><span class="en">White Day fast (${d}th)</span>`);
      } else if (d === 12) {
        chips.push(`${MOON}<span class="ar">الأيام البيض تبدأ غداً</span><span class="dot"></span><span class="en">White Days fast starts tomorrow</span>`);
      }
    }
    const r = ramadan(now, today, C);
    if (r) chips.unshift(r.chip);
    if (C.occasions !== false) { const o = occasion(now, C); if (o) chips.push(o); }
    return chips;
  }

  // Ramadan mode (TV: MK settings): the countdown to Iftar (Maghrib) during the fast, and after
  // Maghrib to the end of suhoor (Imsak, a few minutes before Fajr). "auto" only in Ramadan,
  // "on" every day (voluntary fasts), "off" never. Car and phone: off unless set.
  const inRamadan = (d) => { try { return hijriMD(d)[0] === 9; } catch (e) { return false; } };
  function ramadan(now, today, C) {
    const mode = C.ramadanMode || (C.flavor === "tv" ? "auto" : "off");
    if (mode === "off" || !today || !today.fajr || !today.maghrib || typeof window.prayerTimes !== "function") return null;
    const fasting = (d) => mode === "on" || inRamadan(d);
    const imsakMin = C.imsakMinutes == null ? 10 : C.imsakMinutes;
    const when = (t) => `${hm(t)} ${ampm(t)}`;
    const arWhen = (t) => toArabicDigits(hm(t)) + (C.hour24 ? "" : t.getHours() < 12 ? " ص" : " م");
    const mins = (t) => Math.max(1, Math.ceil((t - now) / 60000));
    const arIn = (t) => { const m = mins(t), h = Math.floor(m / 60); return toArabicDigits(h ? `${h} س ${m % 60} د` : `${m} ${m >= 3 && m <= 10 ? "دقائق" : "دقيقة"}`); };
    const chip = (ar, en) => `${MOON}<span class="ar">${ar}</span><span class="dot"></span><span class="en">${en}</span>`;
    const imsak = (fajr) => new Date(+fajr - imsakMin * 60000);
    if (now < today.fajr && fasting(now)) {
      const im = imsak(today.fajr);
      if (now < im) return { kind: "suhoor", at: im, chip: chip(`الإمساك ${arWhen(im)} · بعد ${arIn(im)}`, `Suhoor ends in ${inMinutes(mins(im))} · Imsak ${when(im)}`) };
      return { kind: "imsak", at: today.fajr, chip: chip(`حان الإمساك · الفجر ${arWhen(today.fajr)}`, `Imsak: stop eating · Fajr ${when(today.fajr)}`) };
    }
    if (now < today.maghrib && fasting(now)) {
      return { kind: "iftar", at: today.maghrib, chip: chip(`الإفطار ${arWhen(today.maghrib)} · بعد ${arIn(today.maghrib)}`, `Iftar in ${inMinutes(mins(today.maghrib))} · ${when(today.maghrib)}`) };
    }
    const tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12);
    if (now >= today.maghrib && fasting(tom)) {
      const t = window.prayerTimes(tom, C), im = t && t.fajr ? imsak(t.fajr) : null;
      if (!im) return null;
      const first = now - today.maghrib < 45 * 60000 && fasting(now);
      return { kind: "suhoor", at: im, chip: chip(first ? `تقبّل الله صيامكم · الإمساك ${arWhen(im)}` : `الإمساك ${arWhen(im)} · بعد ${arIn(im)}`,
        first ? `Iftar time · Imsak tomorrow ${when(im)}` : `Suhoor ends in ${inMinutes(mins(im))} · Imsak ${when(im)}`) };
    }
    return null;
  }

  // Occasions: Ramadan, the two Eids, the Day of Arafah, the Hijri new year (and UAE National Day
  // in the UAE). The next one within 60 days, counted down; on the day itself, a greeting.
  let hijriPartsFmt = null;
  try { hijriPartsFmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric" }); } catch (e) {}
  const OCCASIONS = [
    { h: [9, 1], en: "Ramadan", ar: "رمضان", today: ["Ramadan Mubarak", "رمضان مبارك"] },
    { h: [10, 1], en: "Eid al-Fitr", ar: "عيد الفطر", today: ["Eid Mubarak", "عيدكم مبارك"] },
    { h: [12, 9], en: "Day of Arafah", ar: "يوم عرفة", today: ["Day of Arafah · fast if you can", "يوم عرفة · صيامه يكفّر سنتين"] },
    { h: [12, 10], en: "Eid al-Adha", ar: "عيد الأضحى", today: ["Eid Mubarak", "عيدكم مبارك"] },
    { h: [1, 1], en: "Islamic New Year", ar: "رأس السنة الهجرية", today: ["Happy Hijri New Year", "كل عام وأنتم بخير"] },
    { g: [12, 2], country: "AE", en: "UAE National Day", ar: "اليوم الوطني", today: ["Happy National Day", "عيد الاتحاد سعيد"] },
  ];
  const STAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L3 9.4l6.2-.9z"/></svg>';
  let occKey = "", occVal = null;
  function hijriMD(d) {
    const p = hijriPartsFmt.formatToParts(hijriDate(d));
    return [+p.find((x) => x.type === "month").value, +p.find((x) => x.type === "day").value];
  }
  function occasion(now, C) {
    if (!hijriPartsFmt) return null;
    const key = now.toDateString() + (C.hijriOffset || 0) + C.country;
    if (key === occKey) return occVal;
    occKey = key;
    occVal = null;
    const [hm0, hd0] = hijriMD(now);
    if (hm0 === 9 && hd0 > 1) {
      occVal = `${MOON}<span class="ar">رمضان · اليوم ${toArabicDigits(hd0)}</span><span class="dot"></span><span class="en">Ramadan, day ${hd0}</span>`;
      return occVal;
    }
    for (let i = 0; i <= 60; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
      const [m, day] = hijriMD(d);
      const o = OCCASIONS.find((x) => (x.h ? x.h[0] === m && x.h[1] === day : x.g[0] === d.getMonth() + 1 && x.g[1] === d.getDate())
        && (!x.country || x.country === C.country));
      if (!o) continue;
      if (i === 0) occVal = `${STAR}<span class="ar">${o.today[1]}</span><span class="dot"></span><span class="en">${o.today[0]}</span>`;
      else if (i === 1) occVal = `${STAR}<span class="ar">${o.ar} غداً</span><span class="dot"></span><span class="en">${o.en} tomorrow</span>`;
      else occVal = `${STAR}<span class="ar">${o.ar} بعد ${toArabicDigits(i)} ${i <= 10 ? "أيام" : "يومًا"}</span><span class="dot"></span><span class="en">${o.en} in ${i} days</span>`;
      break;
    }
    return occVal;
  }

  // The logo text with "&" drawn in gold.
  function logoHtml(text) {
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const mono = text.split("&").map(esc).join("<em>&amp;</em>");
    return `<span class="rule"></span><span class="mono">${mono}</span><span class="rule"></span>`;
  }

  // Look the TV's city up once a day (location "auto"); on the very first lookup, reload to use it.
  function checkLocation(C, TV) {
    if (C.location !== "auto") return;
    if (C.located && Date.now() - C.locationAt < 24 * 3600000) return;
    try { TV.locate(); } catch (e) { return; }
    if (C.located) return;
    let tries = 0;
    const poll = setInterval(() => {
      let loc = null;
      try { loc = JSON.parse(TV.location()); } catch (e) {}
      if (loc) { clearInterval(poll); location.reload(); }
      else if (++tries > 12) clearInterval(poll);
    }, 5000);
  }

  return { hm, ampm, hijriDate, occasion, ramadan, inRamadan, toArabicDigits, PRAYERS, nextPrayer, inMinutes, WMO, weatherIcon, weatherUrl, dayName, dayReminders, logoHtml, checkLocation };
})();
