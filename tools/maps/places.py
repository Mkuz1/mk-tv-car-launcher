#!/usr/bin/env python3
"""Adds the offline search index to a map pack: places.py <extract.osm.pbf> <west,south,east,north> <pack.mbtiles>

Table mk_places: named places, streets and points of interest, plus every mosque, petrol station and
charger (also without a name). `key` holds the names as the launcher searches them (OfflineMap.norm)."""
import math, re, sqlite3, sys
import osmium

src, box, out = sys.argv[1], [float(x) for x in sys.argv[2].split(",")], sys.argv[3]
CITY = {"city": 0, "town": 1, "suburb": 2, "village": 2, "island": 3, "neighbourhood": 3, "quarter": 3, "hamlet": 4, "locality": 5}
ALWAYS = {"mosque", "fuel", "charging"}
SKIP = {"bench", "waste_basket", "parking_space", "vending_machine", "street_lamp", "parking_entrance", "grit_bin", "recycling", "shelter"}


def norm(s):
    s = re.sub(r"[\u064b-\u065f\u0670\u0640]", "", s.lower())
    for a, b in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ة", "ه"), ("ى", "ي")):
        s = s.replace(a, b)
    return re.sub(r"[^\w]+", " ", s).strip()


def kind(t):
    """(kind, rank): the lower the rank, the earlier among equal matches."""
    a, p = t.get("amenity"), t.get("place")
    if p in CITY: return p, CITY[p]
    if a == "place_of_worship": return ("mosque" if t.get("religion") == "muslim" else "worship"), 5
    if a == "fuel": return "fuel", 5
    if a == "charging_station": return "charging", 5
    if t.get("aeroway") == "aerodrome": return "airport", 1
    if t.get("shop") == "mall": return "mall", 2
    if a and a not in SKIP: return a, 4 if a in ("hospital", "university", "clinic", "police") else 6
    for k in ("tourism", "shop", "leisure", "healthcare", "office", "historic", "railway", "man_made"):
        v = t.get(k)
        if v and v not in ("yes", "rail", "abandoned", "pitch", "swimming_pool", "crossing", "switch", "track"): return v if k != "railway" else "station", 6
    if t.get("natural") in ("beach", "peak", "bay"): return t["natural"], 6
    if t.get("building") and t.get("name"): return "building", 7
    return None, 9


class H(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.rows, self.roads = [], {}

    def add(self, t, lat, lon):
        if not (box[1] <= lat <= box[3] and box[0] <= lon <= box[2]): return
        k, rank = kind(t)
        if not k: return
        name = t.get("name:en") or t.get("int_name") or t.get("name") or t.get("brand:en") or t.get("brand") or ""
        ar = t.get("name:ar") or (t.get("name") if re.search(r"[\u0600-\u06ff]", t.get("name", "")) else "") or ""
        if not name and not ar and k not in ALWAYS: return
        extra = " ".join(filter(None, (t.get(x) for x in ("name", "alt_name", "brand", "operator") )))
        self.rows.append((name, ar, k, rank, round(lat, 6), round(lon, 6), " " + norm(f"{name} {ar} {extra}")))

    def node(self, n):
        if len(n.tags) and n.location.valid(): self.add(dict(n.tags), n.location.lat, n.location.lon)

    def way(self, w):
        t = dict(w.tags)
        if not t: return
        pts = [(n.lat, n.lon) for n in w.nodes if n.location.valid()]
        if not pts: return
        if "highway" in t:
            if not (t.get("name") or t.get("name:en")): return
            lat, lon = pts[len(pts) // 2]
            if not (box[1] <= lat <= box[3] and box[0] <= lon <= box[2]): return
            # One entry per street name and neighbourhood (about 3 km), not one per piece.
            en, ar = t.get("name:en") or t["name"], t.get("name:ar", "")
            self.roads.setdefault((en, round(lat * 33), round(lon * 33)), (en, ar, "road", 5 if t["highway"] in ("motorway", "trunk", "primary") else 7,
                                  round(lat, 6), round(lon, 6), " " + norm(f"{en} {ar} {t.get('name', '')} {t.get('ref', '')}")))
            return
        self.add(t, sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


h = H()
h.apply_file(src, locations=True)
rows = h.rows + list(h.roads.values())
# The same place drawn both as a point and as a building: once.
seen, keep = set(), []
for r in rows:
    k = (r[0], r[2], round(r[4], 3), round(r[5], 3))
    if r[0] and k in seen: continue
    seen.add(k); keep.append(r)
db = sqlite3.connect(out)
db.execute("DROP TABLE IF EXISTS mk_places")
db.execute("CREATE TABLE mk_places(name TEXT, ar TEXT, kind TEXT, rank INTEGER, lat REAL, lon REAL, key TEXT)")
db.executemany("INSERT INTO mk_places VALUES(?,?,?,?,?,?,?)", keep)
db.execute("CREATE INDEX mk_places_kind ON mk_places(kind)")
db.commit()
db.execute("PRAGMA journal_mode=DELETE")
n = dict(db.execute("SELECT kind, count(*) c FROM mk_places GROUP BY kind ORDER BY c DESC LIMIT 25"))
print(len(keep), "places", n)
assert len(keep) > 5000 and n.get("mosque", 0) > 200 and n.get("fuel", 0) > 100, "too few places: is the extract complete?"
