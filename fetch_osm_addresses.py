import json
import time
import sys
import os
import argparse
import re
import requests

sys.stdout.reconfigure(encoding="utf-8")

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
DEFAULT_DB_URL = "postgresql://postgres:123456@localhost:5432/vinago_db"
DEFAULT_OUTPUT_DIR = "osm_addresses"
DEFAULT_DELAY = 4
REQUEST_TIMEOUT = 300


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


def build_area_query(province_name):
    stripped = re.sub(r"^(Tỉnh|Thành phố)\s+", "", province_name).strip()
    names_to_try = (
        [province_name, stripped] if stripped != province_name else [province_name]
    )
    for n in names_to_try:
        escaped = n.replace("\\", "\\\\").replace('"', '\\"')
        query = f"""[out:json][timeout:180];
area["name"="{escaped}"][admin_level=4]->.a;
(
  node["addr:housenumber"](area.a);
  way["addr:housenumber"](area.a);
  relation["addr:housenumber"](area.a);
);
out body;
"""
        yield query


def fetch_overpass(query):
    try:
        resp = requests.post(
            OVERPASS_URL,
            data={"data": query},
            headers={"User-Agent": "tmdt-fetcher/1.0"},
            timeout=REQUEST_TIMEOUT,
        )
        if resp.status_code != 200:
            raise RuntimeError(f"HTTP {resp.status_code}: {resp.text[:500]}")
        return resp.json()
    except requests.exceptions.Timeout:
        raise RuntimeError("Timeout: Overpass did not respond within 300s")
    except requests.exceptions.ConnectionError as e:
        raise RuntimeError(f"Network error: {e}")


def fetch_with_retry(province_name, retries=2):
    last_err = None
    for query in build_area_query(province_name):
        for attempt in range(1 + retries):
            try:
                data = fetch_overpass(query)
                elements = data.get("elements", [])
                if len(elements) > 0:
                    return data, None
                last_err = f"0 elements for this name variant"
                break
            except RuntimeError as e:
                last_err = str(e)
                print(f"  [RETRY {attempt}/{retries}] {e}", file=sys.stderr)
                if attempt < retries:
                    time.sleep(2**attempt)
    return None, last_err


def fetch_province_by_districts(province_code, province_name, db_url):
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

    all_elements = []
    seen_ids = set()
    total = len(districts)
    for i, (dcode, dname) in enumerate(districts, 1):
        stripped = re.sub(r"^(Quận|Huyện|Thị xã|Thành phố)\s+", "", dname).strip()
        names_to_try = [dname, stripped] if stripped != dname else [dname]
        print(f"    [{i}/{total}] District: {dname}")
        district_elements = []
        for n in names_to_try:
            escaped = n.replace("\\", "\\\\").replace('"', '\\"')
            for level in (8, 9):
                query = f"""[out:json][timeout:120];
area["name"="{escaped}"][admin_level={level}]->.a;
(
  node["addr:housenumber"](area.a);
  way["addr:housenumber"](area.a);
  relation["addr:housenumber"](area.a);
);
out body;
"""
                data, err = None, None
                for attempt in range(3):
                    try:
                        data = fetch_overpass(query)
                        break
                    except RuntimeError as e:
                        err = str(e)
                        if attempt < 2:
                            time.sleep(2**attempt)
                if data is not None:
                    district_elements.extend(data.get("elements", []))
                    if len(data.get("elements", [])) > 0:
                        break
            if district_elements:
                break
        if not district_elements:
            if err:
                print(f"      [SKIP] {err}")
            continue
        for el in district_elements:
            key = (el["type"], el["id"])
            if key not in seen_ids:
                seen_ids.add(key)
                all_elements.append(el)
        time.sleep(2)
    return {
        "version": 0.6,
        "generator": "overpass-api-district-fallback",
        "elements": all_elements,
        "remark": f"District-fallback for {province_name}",
    }


def save_json(province_code, raw_name, data, output_dir):
    filename = f"{province_code}_{slugify(raw_name)}.json"
    path = os.path.join(output_dir, filename)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    return path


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


def process_province(province_code, raw_name, output_dir, delay, db_url):
    print(f"\n[{province_code}] {raw_name}")
    data, err = fetch_with_retry(raw_name)
    if data is None:
        print(f"  [FALLBACK] Province-level query failed, trying district fallback...")
        data = fetch_province_by_districts(province_code, raw_name, db_url)
        if data is None:
            print(f"  [FAIL] All attempts failed for {raw_name}: {err}")
            return None

    data = deduplicate_elements(data)
    count = len(data.get("elements", []))
    path = save_json(province_code, raw_name, data, output_dir)
    print(f"  OK: {count} elements -> {path}")
    time.sleep(delay)
    return data


def process_all(db_url, output_dir, delay, single_province=None, dry_run=False):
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
        result = process_province(code, name, output_dir, delay, db_url)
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
        "--dry-run", action="store_true", help="List provinces without fetching"
    )
    args = parser.parse_args()

    process_all(
        db_url=args.db_url,
        output_dir=args.output_dir,
        delay=args.delay,
        single_province=args.province,
        dry_run=args.dry_run,
    )


if __name__ == "__main__":
    main()
