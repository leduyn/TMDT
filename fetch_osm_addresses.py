import json
import time
import sys
import os
import argparse
import re
import requests

sys.stdout.reconfigure(encoding="utf-8")

OVERPASS_MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]
_OVERPASS_INDEX = 0
_OVERPASS_OVERRIDE = None

DEFAULT_DB_URL = "postgresql://postgres:123456@localhost:5432/vinago_db"
DEFAULT_OUTPUT_DIR = "osm_addresses"
DEFAULT_DELAY = 4
REQUEST_TIMEOUT = 300
DEFAULT_BOUNDARY_FILE = "vietnam_boundaries.geojson"
_boundaries_cache = {}


def load_boundaries(path):
    if path not in _boundaries_cache:
        with open(path, "r", encoding="utf-8") as f:
            _boundaries_cache[path] = json.load(f)
    return _boundaries_cache[path]


def find_district_feature(boundaries, province_code, district_code):
    pcode = f"{int(province_code):02d}"
    dcode = f"{int(district_code):03d}"
    for feat in boundaries.get("features", []):
        p = feat.get("properties", {})
        if (
            p.get("admin_level") == 2
            and str(p.get("province_code")) == pcode
            and str(p.get("district_id")) == dcode
        ):
            return feat
    return None


def find_province_feature(boundaries, province_code):
    pcode = f"{int(province_code):02d}"
    for feat in boundaries.get("features", []):
        p = feat.get("properties", {})
        if p.get("admin_level") == 1 and str(p.get("province_code")) == pcode:
            return feat
    return None


def feature_bbox(feature):
    """Return (south, west, north, east) from a Polygon/MultiPolygon feature."""
    geom = feature.get("geometry", {})
    gtype = geom.get("type")
    coords = geom.get("coordinates", [])
    if gtype == "Polygon":
        polys = [coords]
    elif gtype == "MultiPolygon":
        polys = coords
    else:
        return None
    lats, lons = [], []
    for poly in polys:
        for ring in poly:
            for lon, lat in ring:
                lons.append(lon)
                lats.append(lat)
    if not lats:
        return None
    return min(lats), min(lons), max(lats), max(lons)


def build_bbox_query(bbox):
    south, west, north, east = bbox
    return f"""[out:json][timeout:180];
(
  node["addr:housenumber"]({south},{west},{north},{east});
  way["addr:housenumber"]({south},{west},{north},{east});
  relation["addr:housenumber"]({south},{west},{north},{east});
  node["addr:place"]({south},{west},{north},{east});
  way["addr:place"]({south},{west},{north},{east});
  relation["addr:place"]({south},{west},{north},{east});
);
out center;
"""


def slugify(s):
    s = s.lower().strip()
    s = re.sub(r"[^\w\s-]", "", s)
    s = re.sub(r"[\s_]+", "-", s)
    return s


def load_provinces(db_url):
    import psycopg2

    conn = psycopg2.connect(db_url)
    cur = conn.cursor()
    cur.execute("SELECT code, name, codename FROM legacy_provinces ORDER BY code")
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return rows


class RateLimitError(RuntimeError):
    pass


def fetch_overpass(query):
    last_err = None
    total = len(OVERPASS_MIRRORS)
    for _ in range(total):
        url = _OVERPASS_OVERRIDE or OVERPASS_MIRRORS[_OVERPASS_INDEX % total]
        try:
            resp = requests.post(
                url,
                data={"data": query},
                headers={"User-Agent": "tmdt-fetcher/1.0"},
                timeout=REQUEST_TIMEOUT,
            )
            if resp.status_code == 429:
                last_err = RateLimitError(f"HTTP 429 from {url}: {resp.text[:200]}")
                _rotate_mirror()
                continue
            if resp.status_code != 200:
                raise RuntimeError(
                    f"HTTP {resp.status_code} from {url}: {resp.text[:500]}"
                )
            return resp.json()
        except requests.exceptions.Timeout:
            last_err = RuntimeError(
                f"Timeout on {url}: Overpass did not respond within {REQUEST_TIMEOUT}s"
            )
            _rotate_mirror()
        except requests.exceptions.ConnectionError as e:
            last_err = RuntimeError(f"Network error on {url}: {e}")
            _rotate_mirror()
    raise last_err


def _rotate_mirror():
    global _OVERPASS_INDEX
    _OVERPASS_INDEX += 1


def fetch_with_retry(province_code, province_name, boundary_file, retries=2):
    last_err = None
    bbox = None
    if boundary_file and os.path.isfile(boundary_file):
        feat = find_province_feature(load_boundaries(boundary_file), province_code)
        if feat is not None:
            bbox = feature_bbox(feat)
    if bbox is None:
        return None, f"No boundary feature for province {province_name}"
    query = build_bbox_query(bbox)
    for attempt in range(1 + retries):
        try:
            data = fetch_overpass(query)
            return data, None
        except RuntimeError as e:
            last_err = str(e)
            print(f"  [RETRY {attempt}/{retries}] {e}", file=sys.stderr)
            if attempt < retries:
                time.sleep(2**attempt)
    return None, last_err


def fetch_district_elements(dcode, dname, bbox, seen_ids=None, delay=4):
    """Fetch OSM elements for a single district by bounding box."""
    query = build_bbox_query(bbox)
    local_seen = set()
    district_elements = []
    last_err = None
    data = None
    for attempt in range(5):
        try:
            data = fetch_overpass(query)
            break
        except RateLimitError as e:
            last_err = str(e)
            wait = min(5 * (2**attempt), 30)
            print(f"  [RATE-LIMITED attempt {attempt + 1}/5] retry in {wait}s")
            time.sleep(wait)
        except RuntimeError as e:
            last_err = str(e)
            if attempt < 4:
                time.sleep(2**attempt)
    if data is None:
        return [], last_err
    for el in data.get("elements", []):
        key = (el["type"], el["id"])
        if seen_ids is not None and key in seen_ids:
            continue
        if key not in local_seen:
            local_seen.add(key)
            if seen_ids is not None:
                seen_ids.add(key)
            if "tags" not in el or el["tags"] is None:
                el["tags"] = {}
            el["tags"]["district_code"] = str(dcode)
            el["tags"]["district_name"] = dname
            district_elements.append(el)
    return district_elements, last_err


def fetch_single_district(
    province_code, district_code, db_url, delay=4, boundary_file=None
):
    """Fetch OSM addresses for a single district."""
    import psycopg2

    conn = psycopg2.connect(db_url)
    cur = conn.cursor()
    cur.execute(
        """SELECT ld.name, lp.name
           FROM legacy_districts ld
           JOIN legacy_provinces lp ON ld.province_id = lp.id
           WHERE ld.code = %s AND lp.code = %s""",
        (district_code, province_code),
    )
    row = cur.fetchone()
    cur.close()
    conn.close()

    if not row:
        print(
            f"  [FAIL] District {district_code} not found in province {province_code}"
        )
        return None, None

    dname, pname = row

    bbox = None
    if boundary_file and os.path.isfile(boundary_file):
        feat = find_district_feature(
            load_boundaries(boundary_file), province_code, district_code
        )
        if feat is None:
            print(
                f"  [WARN] No boundary feature for district {dname} ({district_code})"
            )
        else:
            bbox = feature_bbox(feat)

    if bbox is None:
        print(f"  [FAIL] No boundary available for district {dname}")
        return None, None

    print(f"  Fetching district: {dname} (bbox={bbox})")
    elements, err = fetch_district_elements(district_code, dname, bbox, delay=delay)
    if not elements:
        print(f"  [SKIP] No elements for district {dname}: {err}")
        return None, None

    return {
        "version": 0.6,
        "generator": "overpass-api-district",
        "elements": elements,
        "remark": f"District {dname} of {pname}",
    }, pname


def fetch_province_by_districts(
    province_code, province_name, db_url, boundary_file=None
):
    import psycopg2

    conn = psycopg2.connect(db_url)
    cur = conn.cursor()
    cur.execute(
        "SELECT ld.code, ld.name FROM legacy_districts ld JOIN legacy_provinces lp ON ld.province_id = lp.id WHERE lp.code = %s ORDER BY ld.code",
        (province_code,),
    )
    districts = cur.fetchall()
    cur.close()
    conn.close()

    if not districts:
        print(
            f"  [WARN] No districts found for province {province_code}, skipping district fallback"
        )
        return None

    boundaries = None
    if boundary_file and os.path.isfile(boundary_file):
        boundaries = load_boundaries(boundary_file)

    all_elements = []
    seen_ids = set()
    total = len(districts)
    for i, (dcode, dname) in enumerate(districts, 1):
        print(f"    [{i}/{total}] District: {dname}")
        bbox = None
        if boundaries is not None:
            feat = find_district_feature(boundaries, province_code, dcode)
            if feat is not None:
                bbox = feature_bbox(feat)
        if bbox is None:
            print(f"      [SKIP] No boundary for district {dname}")
            continue
        elements, err = fetch_district_elements(dcode, dname, bbox, seen_ids)
        if elements:
            all_elements.extend(elements)
        elif err:
            print(f"      [SKIP] {err}")
        time.sleep(2)
    return {
        "version": 0.6,
        "generator": "overpass-api-district-fallback",
        "elements": all_elements,
        "remark": f"District-fallback for {province_name}",
    }


def save_json_file(data, output_dir, filename):
    path = os.path.join(output_dir, filename)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    return path


def save_json(province_code, raw_name, data, output_dir):
    filename = f"{province_code}_{slugify(raw_name)}.json"
    return save_json_file(data, output_dir, filename)


def deduplicate_elements(data):
    if "elements" not in data:
        return data
    seen = set()
    deduped = []
    for el in data["elements"]:
        key = (el["type"], el["id"])
        if key not in seen:
            seen.add(key)
            deduped.append(el)
    data["elements"] = deduped
    return data


def process_province(
    province_code, raw_name, output_dir, delay, db_url, boundary_file=None
):
    print(f"\n[{province_code}] {raw_name}")
    data, err = fetch_with_retry(province_code, raw_name, boundary_file)
    if data is None:
        print(f"  [FALLBACK] Province-level query failed, trying district fallback...")
        data = fetch_province_by_districts(
            province_code, raw_name, db_url, boundary_file
        )
        if data is None:
            print(f"  [FAIL] All attempts failed for {raw_name}: {err}")
            return None

    data = deduplicate_elements(data)
    count = len(data.get("elements", []))
    path = save_json(province_code, raw_name, data, output_dir)
    print(f"  OK: {count} elements -> {path}")
    time.sleep(delay)
    return data


def process_district(
    province_code, district_code, db_url, output_dir, delay=4, boundary_file=None
):
    """Fetch OSM addresses for a single district and save to JSON."""
    data, province_name = fetch_single_district(
        province_code, district_code, db_url, delay, boundary_file
    )
    if data is None:
        data = {"version": 0.6, "generator": "overpass-api-district", "elements": []}
    data = deduplicate_elements(data)
    count = len(data.get("elements", []))
    filename = f"{province_code}_{district_code}_{slugify(str(district_code))}.json"
    path = save_json_file(data, output_dir, filename)
    print(f"  OK: {count} elements -> {path}")
    time.sleep(delay)
    return data


def process_all(
    db_url, output_dir, delay, single_province=None, dry_run=False, boundary_file=None
):
    os.makedirs(output_dir, exist_ok=True)

    provinces = load_provinces(db_url)
    print(f"Loaded {len(provinces)} provinces from database\n")

    if single_province:
        provinces = [p for p in provinces if p[0] == single_province]
        if not provinces:
            print(f"Province code {single_province} not found")
            sys.exit(1)

    results = []
    for code, name, _ in provinces:
        if dry_run:
            print(f"[{code}] {name} (dry-run)")
            continue
        result = process_province(code, name, output_dir, delay, db_url, boundary_file)
        results.append((code, name, result is not None))

    if dry_run:
        print(f"\nDry-run complete. {len(provinces)} provinces would be processed.")
        return

    ok = sum(1 for _, _, success in results if success)
    fail = sum(1 for _, _, success in results if not success)
    print(f"\n{'=' * 50}")
    print(f"Total: {len(results)} | Success: {ok} | Failed: {fail}")
    if fail:
        print("Failed provinces:")
        for code, name, success in results:
            if not success:
                print(f"  [{code}] {name}")


def main():
    parser = argparse.ArgumentParser(
        description="Fetch OSM addresses for all Vietnamese provinces"
    )
    parser.add_argument(
        "--db-url", default=DEFAULT_DB_URL, help="PostgreSQL connection URL"
    )
    parser.add_argument(
        "--output-dir",
        default=DEFAULT_OUTPUT_DIR,
        help="Output directory for JSON files",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=DEFAULT_DELAY,
        help="Delay between province requests (seconds)",
    )
    parser.add_argument("--province", type=int, help="Single province code to process")
    parser.add_argument(
        "--district",
        type=int,
        help="Single district code to process (requires --province)",
    )
    parser.add_argument(
        "--dry-run", action="store_true", help="List provinces without fetching"
    )
    parser.add_argument(
        "--overpass-url",
        default=None,
        help="Override Overpass endpoint URL (default: auto-rotate among mirrors)",
    )
    parser.add_argument(
        "--boundary",
        default=None,
        help=f"Admin boundaries GeoJSON for bounding-box queries (default: {DEFAULT_BOUNDARY_FILE})",
    )
    args = parser.parse_args()

    if args.overpass_url:
        global _OVERPASS_OVERRIDE
        _OVERPASS_OVERRIDE = args.overpass_url

    boundary = args.boundary
    if boundary is None and os.path.isfile(DEFAULT_BOUNDARY_FILE):
        boundary = DEFAULT_BOUNDARY_FILE

    if args.district is not None and args.province is None:
        print("--district requires --province")
        sys.exit(1)

    if args.district is not None:
        os.makedirs(args.output_dir, exist_ok=True)
        process_district(
            province_code=args.province,
            district_code=args.district,
            db_url=args.db_url,
            output_dir=args.output_dir,
            delay=args.delay,
            boundary_file=boundary,
        )
        return

    process_all(
        db_url=args.db_url,
        output_dir=args.output_dir,
        delay=args.delay,
        single_province=args.province,
        dry_run=args.dry_run,
        boundary_file=boundary,
    )


if __name__ == "__main__":
    main()
